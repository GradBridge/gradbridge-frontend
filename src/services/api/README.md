# API contract (mock ⇄ REST)

> The authoritative contract is [`docs/API_CONTRACT.md`](../../../docs/API_CONTRACT.md) (copied from the backend). This table is the older frontend-side summary.

Every function in `src/services/api/*.ts` calls the in-memory mock when `VITE_USE_MOCK=true` and the REST endpoint below otherwise.
This file is the hand-off document for the NestJS backend.

## Conventions

- Base URL: `VITE_API_URL` (default `http://localhost:3000/api`). JSON bodies, ISO-8601 dates.
- Auth: `Authorization: Bearer <token>` returned by `POST /auth/otp/verify` (mock: session user id). The **role is always taken from the account**, never from the request.
- Errors: HTTP status + body `{ "code": ErrorCode, "message": string, "details"?: object }`. `ErrorCode` values are in `src/types/errors.ts`.
- Lists use `Page<T> = { items, total, page, pageSize }` only where noted; other lists return plain arrays.
- Privacy: student e-mail/phone are never returned by public, company or QR endpoints (`PublicProject.team` has names only).
- Lifecycle: `in_progress → submitted → defended → pending_approval → published | rejected`; `withdrawn` from `defended` onward. Violations return `409 INVALID_STATE`.
- Types referenced below live in `src/types/` (`domain.ts`, `views.ts`, `enums.ts`).

## Endpoints

### Authentication (`api/auth.ts`)

| Function     | Endpoint                 | Request                 | Response                                                                   | Rules / errors                                                                                                           |
| ------------ | ------------------------ | ----------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `requestOtp` | `POST /auth/otp/request` | body: `{ email }`       | `{ sentTo: string; expiresInSeconds: number; resendAfterSeconds: number }` | 404 NOT_FOUND unknown email · 403 suspended · 429 OTP_LOCKED                                                             |
| `verifyOtp`  | `POST /auth/otp/verify`  | body: `{ email, code }` | `SessionUser`                                                              | 401 OTP_INVALID (details.attemptsLeft) · 429 OTP_LOCKED. Role comes from the account.                                    |
| `register`   | `POST /auth/register`    | body: `input`           | `{ email: string }`                                                        | 409 CONFLICT existing email · 422 VALIDATION (details.field). Students need @fci.kfs.edu.eg; companies start unverified. |
| `logout`     | `POST /auth/logout`      | (none)                  | `void`                                                                     |                                                                                                                          |
| `getSession` | `GET /auth/me`           | (none)                  | `SessionUser`                                                              | 401 when the token is missing or expired                                                                                 |

### Projects and publishing (`api/projects.ts`)

| Function                | Endpoint                                          | Request                                            | Response                | Rules / errors                                                                                                                                |
| ----------------------- | ------------------------------------------------- | -------------------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `listProjects`          | `GET /projects`                                   | query: `q: T.ProjectQuery`                         | `Page<PublicProject>`   | Only published projects at a privacy level the caller may see. Never contains student contact details.                                        |
| `getPublicProject`      | `GET /projects/:id`                               | path: `id`                                         | `PublicProject`         | 404 NOT_FOUND · 403 FORBIDDEN when privacy hides it from the caller                                                                           |
| `getProjectRecord`      | `GET /projects/:id/record`                        | path: `id`                                         | `Project`               | Team, supervisor, admin only                                                                                                                  |
| `getDraft`              | `GET /projects/:projectId/wizard-draft`           | path: `projectId`                                  | `WizardDraft \| null`   |                                                                                                                                               |
| `saveDraft`             | `PUT /projects/:projectId/wizard-draft`           | path: `projectId`; body: `draft`                   | `WizardDraft`           | Leader only                                                                                                                                   |
| `submitWizard`          | `POST /projects/:projectId/publish-request`       | path: `projectId`; body: `input`                   | `Project`               | Leader only · project must be defended (or rejected) · consent required · 409 INVALID_STATE · 422 VALIDATION. Result status: pending_approval |
| `submitFinal`           | `POST /projects/:projectId/final-submission`      | path: `projectId`; body: `input`                   | `Project`               | Leader only · status in_progress → submitted · 409 INVALID_STATE when there are no tasks                                                      |
| `getDefenseResult`      | `GET /projects/:projectId/defense`                | path: `projectId`                                  | `DefenseResult \| null` |                                                                                                                                               |
| `withdrawProject`       | `POST /projects/:projectId/withdraw`              | path: `projectId`                                  | `Project`               | Leader or admin · only from defended onward                                                                                                   |
| `setPrivacy`            | `PATCH /projects/:projectId/privacy`              | path: `projectId`; body: `{ privacy }`             | `Project`               | Leader only · applies immediately                                                                                                             |
| `setEvidenceVisibility` | `PATCH /projects/:projectId/evidence/:evidenceId` | path: `projectId, evidenceId`; body: `{ allowed }` | `Project`               | Leader only                                                                                                                                   |

### Teams and membership (`api/teams.ts`)

| Function                   | Endpoint                                      | Request                                  | Response                                                  | Rules / errors                                                                                                                            |
| -------------------------- | --------------------------------------------- | ---------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `getMyWorkspace`           | `GET /me/workspace`                           | (none)                                   | `Workspace`                                               | Student: membership none \| pending \| active, plus team and project                                                                      |
| `getTeam`                  | `GET /teams/:teamId`                          | path: `teamId`                           | `TeamDetail`                                              | Team members, supervisor and admin only                                                                                                   |
| `createProject`            | `POST /projects`                              | body: `input`                            | `{ project: Project; team: TeamDetail }`                  | Caller becomes leader · 409 ALREADY_IN_PROJECT · creates a pending supervision request                                                    |
| `joinTeam`                 | `POST /teams/join`                            | body: `{ code }`                         | `{ teamName: string }`                                    | 404 CODE_NOT_FOUND · 409 CODE_EXPIRED / CODE_DISABLED / TEAM_FULL / ALREADY_IN_PROJECT / ALREADY_REQUESTED. Creates a pending membership. |
| `decideJoinRequest`        | `POST /memberships/:membershipId/decision`    | path: `membershipId`; body: `{ accept }` | `TeamDetail`                                              | Leader only · 409 TEAM_FULL                                                                                                               |
| `removeMember`             | `DELETE /memberships/:membershipId`           | path: `membershipId`                     | `TeamDetail`                                              | Leader only · the member’s open tasks become unassigned                                                                                   |
| `makeLeader`               | `POST /memberships/:membershipId/make-leader` | path: `membershipId`                     | `TeamDetail`                                              | Leader only                                                                                                                               |
| `renewJoinCode`            | `POST /teams/:teamId/join-code/renew`         | path: `teamId`                           | `JoinCode`                                                | Leader only · new code, expires in 7 days                                                                                                 |
| `setJoinCodeDisabled`      | `PATCH /teams/:teamId/join-code`              | path: `teamId`; body: `{ disabled }`     | `JoinCode`                                                | Leader only                                                                                                                               |
| `leaveTeam`                | `POST /teams/leave`                           | (none)                                   | `void`                                                    | A leader must hand over leadership first                                                                                                  |
| `listAvailableSupervisors` | `GET /supervisors`                            | (none)                                   | `Array<{ id: ID; name: string; department: Department }>` |                                                                                                                                           |

### Tasks (`api/tasks.ts`)

| Function     | Endpoint                    | Request                       | Response | Rules / errors                                                                              |
| ------------ | --------------------------- | ----------------------------- | -------- | ------------------------------------------------------------------------------------------- |
| `listTasks`  | `GET /teams/:teamId/tasks`  | path: `teamId`                | `Task[]` |                                                                                             |
| `createTask` | `POST /teams/:teamId/tasks` | path: `teamId`; body: `input` | `Task`   | Leader only · project must be in_progress                                                   |
| `updateTask` | `PATCH /tasks/:taskId`      | path: `taskId`; body: `patch` | `Task`   | Leader or assignee · status done needs completionNote · finishing after dueDate sets isLate |
| `deleteTask` | `DELETE /tasks/:taskId`     | path: `taskId`                | `void`   | Leader only                                                                                 |

### Weekly reports and participation (`api/reports.ts`)

| Function            | Endpoint                              | Request                       | Response                                                          | Rules / errors                                                                   |
| ------------------- | ------------------------------------- | ----------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `listWeeklyReports` | `GET /teams/:teamId/weekly-reports`   | path: `teamId`                | `WeeklyReport[]`                                                  | Doctor reading marks them read                                                   |
| `sendWeeklyReport`  | `POST /teams/:teamId/weekly-reports`  | path: `teamId`; body: `input` | `WeeklyReport`                                                    | Leader only · at least one completed item and a plan                             |
| `listDoctorReports` | `GET /doctor/weekly-reports`          | (none)                        | `Array<WeeklyReport & { teamName: string; projectName: string }>` |                                                                                  |
| `markReportRead`    | `POST /weekly-reports/:reportId/read` | path: `reportId`              | `void`                                                            | Supervisor only                                                                  |
| `getParticipation`  | `GET /teams/:teamId/participation`    | path: `teamId`                | `ParticipationRow[]`                                              | Percentages sum to 100. score = 4/done task + 2/explained submission + 1/message |

### Chat and Q&A (`api/communication.ts`)

| Function         | Endpoint                              | Request                              | Response        | Rules / errors                                |
| ---------------- | ------------------------------------- | ------------------------------------ | --------------- | --------------------------------------------- |
| `listChat`       | `GET /teams/:teamId/chat`             | path: `teamId`                       | `ChatMessage[]` |                                               |
| `sendChat`       | `POST /teams/:teamId/chat`            | path: `teamId`; body: `{ body }`     | `ChatMessage`   |                                               |
| `listQuestions`  | `GET /teams/:teamId/questions`        | path: `teamId`                       | `Question[]`    |                                               |
| `askQuestion`    | `POST /teams/:teamId/questions`       | path: `teamId`; body: `input`        | `Question`      | Student only                                  |
| `answerQuestion` | `POST /questions/:questionId/answers` | path: `questionId`; body: `{ body }` | `Question`      | A doctor’s answer marks the question answered |

### Doctor: supervision, meetings, reviews, defense (`api/doctor.ts`)

| Function                  | Endpoint                                         | Request                                         | Response                                                                                                                        | Rules / errors                                                                                 |
| ------------------------- | ------------------------------------------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `listSupervisionRequests` | `GET /doctor/supervision-requests`               | (none)                                          | `Array<SupervisionRequest & { projectName: string; teamName: string; leaderName: string; field: Field; description?: string }>` |                                                                                                |
| `decideSupervision`       | `POST /supervision-requests/:requestId/decision` | path: `requestId`; body: `{ accept, reason }`   | `SupervisionRequest`                                                                                                            | Declining needs a reason                                                                       |
| `requestSupervisor`       | `POST /projects/:projectId/supervision-requests` | path: `projectId`; body: `{ doctorId }`         | `SupervisionRequest`                                                                                                            | Leader only · e.g. after a decline                                                             |
| `listTeamSummaries`       | `GET /doctor/teams`                              | (none)                                          | `TeamSummary[]`                                                                                                                 | Doctor: own accepted teams. Admin: all. Includes progress, health, overdue, unread reports     |
| `getTeamSummary`          | `GET /teams/:teamId/summary`                     | path: `teamId`                                  | `TeamSummary`                                                                                                                   |                                                                                                |
| `listMeetings`            | `GET /meetings`                                  | query: `teamId?: T.ID`                          | `Array<Meeting & { teamName: string; projectName: string }>`                                                                    |                                                                                                |
| `saveMeeting`             | `PUT /teams/:teamId/meeting`                     | path: `teamId`; body: `input`                   | `Meeting`                                                                                                                       | Supervisor only                                                                                |
| `listReviews`             | `GET /reviews`                                   | (none)                                          | `ReviewItem[]`                                                                                                                  |                                                                                                |
| `decideReview`            | `POST /projects/:projectId/review`               | path: `projectId`; body: `{ decision, reason }` | `Project`                                                                                                                       | Supervisor only · pending_approval → published \| rejected · rejection needs reason ≥ 10 chars |
| `recordDefense`           | `POST /projects/:projectId/defense`              | path: `projectId`; body: `input`                | `DefenseResult`                                                                                                                 | Supervisor or admin · 409 INVALID_STATE unless submitted · submitted → defended                |
| `listDefenseResults`      | `GET /defense-results`                           | (none)                                          | `Array<DefenseResult & { projectName: string; teamName: string }>`                                                              |                                                                                                |

### Company: interest, saved projects, verification (`api/companies.ts`)

| Function                | Endpoint                                      | Request                         | Response                                         | Rules / errors                                                    |
| ----------------------- | --------------------------------------------- | ------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------- |
| `listContactRequests`   | `GET /contact-requests`                       | (none)                          | `ContactRequestView[]`                           | Company: own · Student: for their project · Admin: all            |
| `createContactRequest`  | `POST /contact-requests`                      | body: `{ projectId, message }`  | `ContactRequestView`                             | Verified companies only (403) · 409 ALREADY_REQUESTED             |
| `respondContactRequest` | `POST /contact-requests/:id/student-response` | path: `id`; body: `{ accept }`  | `ContactRequestView`                             | Team leader only · pending → student_accepted \| student_declined |
| `decideContactRequest`  | `POST /contact-requests/:id/decision`         | path: `id`; body: `{ approve }` | `ContactRequestView`                             | Admin only · student_accepted → approved \| declined              |
| `listSavedProjectIds`   | `GET /company/saved-projects`                 | (none)                          | `ID[]`                                           |                                                                   |
| `toggleSavedProject`    | `PUT /company/saved-projects/:projectId`      | path: `projectId`               | `{ saved: boolean }`                             |                                                                   |
| `getVerification`       | `GET /company/verification`                   | (none)                          | `{ company: Company; canShowInterest: boolean }` |                                                                   |
| `submitVerification`    | `PUT /company/verification`                   | body: `input`                   | `Company`                                        |                                                                   |

### Challenges and proposals (`api/challenges.ts`)

| Function               | Endpoint                                  | Request                                 | Response                                       | Rules / errors                                     |
| ---------------------- | ----------------------------------------- | --------------------------------------- | ---------------------------------------------- | -------------------------------------------------- |
| `listPublicChallenges` | `GET /challenges`                         | (none)                                  | `ChallengeView[]`                              | Public. Published and open only                    |
| `getPublicChallenge`   | `GET /challenges/:id`                     | path: `id`                              | `ChallengeView`                                | 404 for pending, rejected or closed                |
| `listMyChallenges`     | `GET /company/challenges`                 | (none)                                  | `ChallengeView[]`                              | Company: own, any status · Admin: all              |
| `createChallenge`      | `POST /challenges`                        | body: `input`                           | `ChallengeView`                                | Verified companies only · starts pending_review    |
| `reviewChallenge`      | `POST /challenges/:id/review`             | path: `id`; body: `{ approve, reason }` | `ChallengeView`                                | Admin only                                         |
| `closeChallenge`       | `POST /challenges/:id/close`              | path: `id`                              | `ChallengeView`                                |                                                    |
| `submitProposal`       | `POST /challenges/:challengeId/proposals` | path: `challengeId`; body: `input`      | `Proposal`                                     | Team leader only · 409 when closed or already sent |
| `listProposals`        | `GET /challenges/:challengeId/proposals`  | path: `challengeId`                     | `Proposal[]`                                   | Owner company or admin                             |
| `listMyProposals`      | `GET /student/proposals`                  | (none)                                  | `Array<Proposal & { challengeTitle: string }>` |                                                    |

### Events, job fairs and QR (`api/events.ts`)

| Function            | Endpoint                                              | Request                                          | Response     | Rules / errors                                                              |
| ------------------- | ----------------------------------------------------- | ------------------------------------------------ | ------------ | --------------------------------------------------------------------------- |
| `listEvents`        | `GET /events`                                         | (none)                                           | `AppEvent[]` | Companies only see events open to companies                                 |
| `getEvent`          | `GET /events/:id`                                     | path: `id`                                       | `AppEvent`   |                                                                             |
| `createEvent`       | `POST /events`                                        | body: `input`                                    | `AppEvent`   | Admin only                                                                  |
| `updateEvent`       | `PATCH /events/:id`                                   | path: `id`; body: `patch`                        | `AppEvent`   | Admin only                                                                  |
| `addProjectToEvent` | `POST /events/:eventId/projects`                      | path: `eventId`; body: `{ projectId }`           | `AppEvent`   | Admin only · generates the QR token                                         |
| `markAttendance`    | `PUT /events/:eventId/projects/:projectId/attendance` | path: `eventId, projectId`; body: `{ attended }` | `AppEvent`   | Supervisor of that project                                                  |
| `reserveSlot`       | `POST /events/:eventId/slots/:slotId/reservation`     | path: `eventId, slotId`                          | `AppEvent`   | Verified companies · 409 CONFLICT when taken                                |
| `releaseSlot`       | `DELETE /events/:eventId/slots/:slotId/reservation`   | path: `eventId, slotId`                          | `AppEvent`   |                                                                             |
| `getQrPreview`      | `GET /qr/:token`                                      | path: `token`                                    | `QrPreview`  | Companies. Limited info only: never code, report or student contact details |

### Notifications (`api/notifications.ts`)

| Function                   | Endpoint                          | Request                      | Response              | Rules / errors |
| -------------------------- | --------------------------------- | ---------------------------- | --------------------- | -------------- |
| `listNotifications`        | `GET /notifications`              | (none)                       | `Notification[]`      |                |
| `getUnreadCount`           | `GET /notifications/unread-count` | (none)                       | `number`              |                |
| `markNotificationRead`     | `PATCH /notifications/:id`        | path: `id`; body: `{ read }` | `Notification`        |                |
| `markAllNotificationsRead` | `POST /notifications/read-all`    | (none)                       | `{ updated: number }` |                |

### Profile and preferences (`api/users.ts`)

| Function            | Endpoint                | Request       | Response      | Rules / errors |
| ------------------- | ----------------------- | ------------- | ------------- | -------------- |
| `getProfile`        | `GET /me/profile`       | (none)        | `Profile`     |                |
| `updateProfile`     | `PATCH /me/profile`     | body: `patch` | `Profile`     |                |
| `getPreferences`    | `GET /me/preferences`   | (none)        | `Preferences` |                |
| `updatePreferences` | `PATCH /me/preferences` | body: `patch` | `Preferences` |                |

### Admin (`api/admin.ts`)

| Function               | Endpoint                             | Request                                                    | Response            | Rules / errors           |
| ---------------------- | ------------------------------------ | ---------------------------------------------------------- | ------------------- | ------------------------ |
| `listUsers`            | `GET /admin/users`                   | query: `q: { role?: string; status?: string; q?: string }` | `UserRow[]`         |                          |
| `setUserStatus`        | `PATCH /admin/users/:id/status`      | path: `id`; body: `{ status }`                             | `UserRow`           | Cannot suspend yourself  |
| `inviteDoctor`         | `POST /admin/doctors`                | body: `input`                                              | `UserRow`           | College email only       |
| `listCompanies`        | `GET /admin/companies`               | query: `status?: T.CompanyStatus`                          | `CompanyRow[]`      |                          |
| `decideCompany`        | `POST /admin/companies/:id/decision` | path: `id`; body: `{ verify, reason }`                     | `CompanyRow`        | Rejecting needs a reason |
| `listAllProjects`      | `GET /admin/projects`                | (none)                                                     | `AdminProjectRow[]` |                          |
| `adminWithdrawProject` | `POST /admin/projects/:id/withdraw`  | path: `id`                                                 | `Project`           |                          |
| `listAudit`            | `GET /admin/audit`                   | (none)                                                     | `AuditEntry[]`      |                          |
| `getStats`             | `GET /stats`                         | (none)                                                     | `StatsSummary`      | Admin and doctor         |
