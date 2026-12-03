// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as platform from '../mock/platform';
import type { Profile } from '../mock/platform';
export type { Profile };

/** GET /me/profile */
export function getProfile(): Promise<Profile> {
  return call(
    () => platform.getProfile(),
    () => req<Profile>('GET', `/me/profile`),
  );
}

/** PATCH /me/profile */
export function updateProfile(patch: {
  name?: string;
  department?: T.Department;
}): Promise<Profile> {
  return call(
    () => platform.updateProfile(patch),
    () => req<Profile>('PATCH', `/me/profile`, patch),
  );
}

/** GET /me/preferences */
export function getPreferences(): Promise<T.Preferences> {
  return call(
    () => platform.getPreferences(),
    () => req<T.Preferences>('GET', `/me/preferences`),
  );
}

/** PATCH /me/preferences */
export function updatePreferences(patch: Partial<T.Preferences>): Promise<T.Preferences> {
  return call(
    () => platform.updatePreferences(patch),
    () => req<T.Preferences>('PATCH', `/me/preferences`, patch),
  );
}
