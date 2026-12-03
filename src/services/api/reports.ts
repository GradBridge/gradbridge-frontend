// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as workspace from '../mock/workspace';
import type { WeeklyReportInput } from '../mock/workspace';
export type { WeeklyReportInput };

/** GET /teams/${teamId}/weekly-reports */
export function listWeeklyReports(teamId: T.ID): Promise<T.WeeklyReport[]> {
  return call(
    () => workspace.listWeeklyReports(teamId),
    () => req<T.WeeklyReport[]>('GET', `/teams/${teamId}/weekly-reports`),
  );
}

/** POST /teams/${teamId}/weekly-reports */
export function sendWeeklyReport(teamId: T.ID, input: WeeklyReportInput): Promise<T.WeeklyReport> {
  return call(
    () => workspace.sendWeeklyReport(teamId, input),
    () => req<T.WeeklyReport>('POST', `/teams/${teamId}/weekly-reports`, input),
  );
}

/** GET /doctor/weekly-reports */
export function listDoctorReports(): Promise<
  Array<T.WeeklyReport & { teamName: string; projectName: string }>
> {
  return call(
    () => workspace.listDoctorReports(),
    () =>
      req<Array<T.WeeklyReport & { teamName: string; projectName: string }>>(
        'GET',
        `/doctor/weekly-reports`,
      ),
  );
}

/** POST /weekly-reports/${reportId}/read */
export function markReportRead(reportId: T.ID): Promise<void> {
  return call(
    () => {
      workspace.markReportRead(reportId);
    },
    () => req<void>('POST', `/weekly-reports/${reportId}/read`),
  );
}

/** GET /teams/${teamId}/participation */
export function getParticipation(teamId: T.ID): Promise<T.ParticipationRow[]> {
  return call(
    () => workspace.getParticipation(teamId),
    () => req<T.ParticipationRow[]>('GET', `/teams/${teamId}/participation`),
  );
}
