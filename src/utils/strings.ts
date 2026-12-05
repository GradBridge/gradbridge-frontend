/** Repeated user-visible strings (RTL/i18n-ready: one place to translate later). */
export const S = {
  appName: 'GradBridge',
  promise: 'Real graduation projects, verified by doctors.',
  verifiedBySupervisor: 'Verified by supervisor',
  skipToMain: 'Skip to main content',
  tryAgain: 'Try again',
  resetFilters: 'Reset filters',
  logIn: 'Log in',
  logOut: 'Log out',
  contactCollege:
    'The college will contact the team for you; you will never see their contact details.',
  project: 'Project',
  team: 'Team',
  leader: 'Leader',
  comingSoon: 'Coming soon',
} as const;

export const FIELD_LABEL = { AI: 'AI', Web: 'Web', Data: 'Data', IoT: 'IoT' } as const;
export const READINESS_LABEL = {
  idea: 'Idea',
  prototype: 'Prototype',
  ready_to_try: 'Ready to try',
} as const;
export const PRIVACY_LABEL = {
  public: 'Public',
  college_only: 'College only',
  companies_after_approval: 'Companies after approval',
  private: 'Private',
} as const;
export const PROJECT_STATUS_LABEL = {
  in_progress: 'In progress',
  submitted: 'Submitted',
  defended: 'Defended',
  pending_approval: 'Pending approval',
  published: 'Published',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
} as const;
