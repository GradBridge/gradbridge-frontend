// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as events from '../mock/events';
import type { EventInput } from '../mock/events';
export type { EventInput };

/** GET /events */
export function listEvents(): Promise<T.AppEvent[]> {
  return call(
    () => events.listEvents(),
    () => req<T.AppEvent[]>('GET', `/events`),
  );
}

/** GET /events/${id} */
export function getEvent(id: T.ID): Promise<T.AppEvent> {
  return call(
    () => events.getEvent(id),
    () => req<T.AppEvent>('GET', `/events/${id}`),
  );
}

/** POST /events */
export function createEvent(input: EventInput): Promise<T.AppEvent> {
  return call(
    () => events.createEvent(input),
    () => req<T.AppEvent>('POST', `/events`, input),
  );
}

/** PATCH /events/${id} */
export function updateEvent(
  id: T.ID,
  patch: Partial<Pick<T.AppEvent, 'title' | 'date' | 'location' | 'openToCompanies' | 'active'>>,
): Promise<T.AppEvent> {
  return call(
    () => events.updateEvent(id, patch),
    () => req<T.AppEvent>('PATCH', `/events/${id}`, patch),
  );
}

/** POST /events/${eventId}/projects */
export function addProjectToEvent(eventId: T.ID, projectId: T.ID): Promise<T.AppEvent> {
  return call(
    () => events.addProjectToEvent(eventId, projectId),
    () => req<T.AppEvent>('POST', `/events/${eventId}/projects`, { projectId }),
  );
}

/** PUT /events/${eventId}/projects/${projectId}/attendance */
export function markAttendance(
  eventId: T.ID,
  projectId: T.ID,
  attended: boolean,
): Promise<T.AppEvent> {
  return call(
    () => events.markAttendance(eventId, projectId, attended),
    () =>
      req<T.AppEvent>('PUT', `/events/${eventId}/projects/${projectId}/attendance`, { attended }),
  );
}

/** POST /events/${eventId}/slots/${slotId}/reservation */
export function reserveSlot(eventId: T.ID, slotId: T.ID): Promise<T.AppEvent> {
  return call(
    () => events.reserveSlot(eventId, slotId),
    () => req<T.AppEvent>('POST', `/events/${eventId}/slots/${slotId}/reservation`),
  );
}

/** DELETE /events/${eventId}/slots/${slotId}/reservation */
export function releaseSlot(eventId: T.ID, slotId: T.ID): Promise<T.AppEvent> {
  return call(
    () => events.releaseSlot(eventId, slotId),
    () => req<T.AppEvent>('DELETE', `/events/${eventId}/slots/${slotId}/reservation`),
  );
}

/** GET /qr/${token} */
export function getQrPreview(token: string): Promise<T.QrPreview> {
  return call(
    () => events.getQrPreview(token),
    () => req<T.QrPreview>('GET', `/qr/${token}`),
  );
}
