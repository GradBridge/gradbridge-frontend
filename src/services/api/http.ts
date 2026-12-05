import axios, { AxiosError } from 'axios';
import { AppError, KNOWN_ERROR_CODES } from '@/types';
import type { ErrorCode } from '@/types';
import { API_URL } from '@/utils/constants';

export const TOKEN_KEY = 'gradbridge.token';

export const http = axios.create({ baseURL: API_URL, timeout: 15000 });

/** Fired when the server says the token is missing or expired; AuthProvider logs the user out. */
export const UNAUTHENTICATED_EVENT = 'gradbridge:unauthenticated';

http.interceptors.response.use(
  (res) => res,
  (error) => {
    const url: string = error?.config?.url ?? '';
    // a failed login code is a 401 too, but it is not an expired session
    if (
      error?.response?.status === 401 &&
      !url.startsWith('/auth/otp') &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(new Event(UNAUTHENTICATED_EVENT));
    }
    return Promise.reject(error);
  },
);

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
                : status >= 500
                  ? 'INTERNAL_ERROR'
                  : 'NETWORK';
    // an unknown code (newer server) is treated by status, never shown raw
    const code = data?.code && KNOWN_ERROR_CODES.includes(data.code) ? data.code : fallback;
    return new AppError(
      code,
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
