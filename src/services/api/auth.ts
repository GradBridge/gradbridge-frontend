// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import { TOKEN_KEY } from './http';
import * as auth from '../mock/auth';
import * as platform from '../mock/platform';
import type { RegisterInput } from '../mock/auth';
export type { RegisterInput };

/** POST /auth/otp/request */
export function requestOtp(
  email: string,
): Promise<{ sentTo: string; expiresInSeconds: number; resendAfterSeconds: number }> {
  return call(
    () => auth.requestOtp(email),
    () =>
      req<{ sentTo: string; expiresInSeconds: number; resendAfterSeconds: number }>(
        'POST',
        `/auth/otp/request`,
        { email },
      ),
  );
}

/** POST /auth/otp/verify */
export function verifyOtp(email: string, code: string): Promise<T.SessionUser> {
  return call(
    () => auth.verifyOtp(email, code),
    // REST: the server returns the user plus a bearer token. Keep the token, hand back only the user.
    async () => {
      const { token, ...user } = await req<T.SessionUser & { token: string }>(
        'POST',
        `/auth/otp/verify`,
        {
          email,
          code,
        },
      );
      sessionStorage.setItem(TOKEN_KEY, token);
      return user as T.SessionUser;
    },
  );
}

/** POST /auth/register */
export function register(input: RegisterInput): Promise<{ email: string }> {
  return call(
    () => auth.register(input),
    () => req<{ email: string }>('POST', `/auth/register`, input),
  );
}

/** POST /auth/logout */
export function logout(): Promise<void> {
  return call(
    () => {
      auth.logout();
    },
    () => req<void>('POST', `/auth/logout`),
  );
}

/** GET /auth/me */
export function getSession(): Promise<T.SessionUser> {
  return call(
    () => platform.getSession(),
    () => req<T.SessionUser>('GET', `/auth/me`),
  );
}
