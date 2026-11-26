import axios, { AxiosError } from 'axios';
import { AppError } from '@/types';
import type { ErrorCode } from '@/types';
import { API_URL, USE_MOCK } from '@/utils/constants';
import '../mock/seed'; // registers the seeded in-memory db
import { simulate } from '../mock/latency';

export const TOKEN_KEY = 'gradshark.token';

export const http = axios.create({ baseURL: API_URL, timeout: 15000 });

http.interceptors.request.use((config) => {
  const token = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(TOKEN_KEY) : null;
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

/** Turns any Axios failure into the same AppError the mock throws. */
export function toAppError(e: unknown): AppError {
  if (e instanceof AppError) return e;
  if (axios.isAxiosError(e)) {
    const err = e as AxiosError<{
      code?: ErrorCode;
      message?: string;
      details?: Record<string, unknown>;
    }>;
    if (!err.response)
      return new AppError('NETWORK', 'We could not reach the server. Nothing was changed.', 0);
    const { status, data } = err.response;
    const fallback: ErrorCode =
      status === 401
        ? 'UNAUTHENTICATED'
        : status === 403
          ? 'FORBIDDEN'
          : status === 404
            ? 'NOT_FOUND'
            : status === 409
              ? 'CONFLICT'
              : status === 422
                ? 'VALIDATION'
                : 'NETWORK';
    return new AppError(
      data?.code ?? fallback,
      data?.message ?? 'Something went wrong. Nothing was changed.',
      status,
      data?.details,
    );
  }
  return new AppError('NETWORK', 'Something went wrong. Nothing was changed.', 0);
}

/** GET/DELETE send `payload` as query params, everything else as the JSON body. */
export async function req<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  payload?: unknown,
): Promise<T> {
  try {
    const res = await http.request<T>({
      method,
      url,
      ...(method === 'GET' || method === 'DELETE' ? { params: payload } : { data: payload }),
    });
    return res.data;
  } catch (e) {
    throw toAppError(e);
  }
}

/** Mock mode runs the in-memory function (with latency and `?fail=1`); otherwise the REST call. */
export function call<T>(mock: () => T, rest: () => Promise<T>): Promise<T> {
  return USE_MOCK ? simulate(mock) : rest();
}
