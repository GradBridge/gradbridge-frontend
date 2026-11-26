import { AppError } from '@/types';

let fixed: number | null = null;
/** Tests call `setLatency(0)`; vitest also defaults to 0 via MODE. */
export function setLatency(ms: number | null) {
  fixed = ms;
}

export function failMode(): boolean {
  return (
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('fail') === '1'
  );
}

/** 300-600 ms latency; with `?fail=1` roughly one call in three fails with a network error. */
export async function simulate<T>(fn: () => T): Promise<T> {
  const ms = fixed ?? (import.meta.env.MODE === 'test' ? 0 : 300 + Math.floor(Math.random() * 300));
  if (ms > 0) await new Promise((r) => setTimeout(r, ms));
  if (failMode() && Math.random() < 0.34) {
    throw new AppError('NETWORK', 'We could not reach the server. Nothing was changed.', 503);
  }
  // clone so UI code can never mutate the in-memory db by accident
  return structuredClone(fn());
}
