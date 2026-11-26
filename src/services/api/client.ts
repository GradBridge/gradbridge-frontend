import { USE_MOCK } from '@/utils/constants';
import '../mock/seed'; // registers the seeded in-memory db
import { simulate } from '../mock/latency';

export { http, req, toAppError, TOKEN_KEY } from './http';

/** Mock mode runs the in-memory function (with latency and `?fail=1`); otherwise the REST call. */
export function call<T>(mock: () => T, rest: () => Promise<T>): Promise<T> {
  return USE_MOCK ? simulate(mock) : rest();
}
