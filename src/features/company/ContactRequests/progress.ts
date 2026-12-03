import type { ContactRequestStatus } from '@/types';

export const REQUEST_STEPS = [
  { id: 'sent', label: 'Request sent' },
  { id: 'student', label: 'Student response' },
  { id: 'college', label: 'College review' },
  { id: 'contact', label: 'Contact arranged' },
];

export interface RequestProgress {
  /** 0-based index for the Stepper; 4 = every step done. */
  current: number;
  /** Who must act next, in words. */
  next: string;
  /** Polite explanation shown to the company. Never contains a reason for a decline. */
  message: string;
  closed: boolean;
}

export function requestProgress(status: ContactRequestStatus): RequestProgress {
  switch (status) {
    case 'pending':
      return {
        current: 1,
        next: 'The student team',
        message: 'The team has been asked. Waiting for their answer.',
        closed: false,
      };
    case 'student_accepted':
      return {
        current: 2,
        next: 'The college',
        message: 'The team agreed. The college is reviewing your request.',
        closed: false,
      };
    case 'approved':
      return {
        current: 4,
        next: 'The college contacts you',
        message:
          'Approved. The college will contact you to arrange the conversation. Student contact details are never shared.',
        closed: false,
      };
    case 'student_declined':
      return {
        current: 1,
        next: 'No action needed',
        message:
          'Thank you for your interest. This request was not taken forward. You can explore other projects.',
        closed: true,
      };
    case 'declined':
      return {
        current: 2,
        next: 'No action needed',
        message:
          'Thank you for your interest. This request was not taken forward. You can explore other projects.',
        closed: true,
      };
  }
}
