import type { ProgressHealth } from '@/types';
import type { ProgressTone } from '@/components/ui';

export const HEALTH_TONE: Record<ProgressHealth, ProgressTone> = {
  on_track: 'success',
  at_risk: 'warning',
  late: 'danger',
};
