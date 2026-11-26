import { Construction } from 'lucide-react';
import { EmptyState } from '@/components/ui';
import { S } from '@/utils/strings';

/** Placeholder route element until the real feature task is DONE. */
export function ComingSoon({ title }: { title: string }) {
  return (
    <EmptyState
      headingLevel={1}
      icon={<Construction size={28} />}
      title={title}
      description={`${S.comingSoon}. This screen is not built yet.`}
    />
  );
}
