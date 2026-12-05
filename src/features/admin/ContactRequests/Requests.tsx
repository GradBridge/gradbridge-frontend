import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/patterns';
import { Tabs } from '@/components/ui';
import { ChallengeReviewsPanel } from '@/features/admin/ChallengeReviews';
import { ContactRequestsPanel } from './ContactRequestsPanel';

type Tab = 'contact' | 'challenges';

/** One page, two tabs: contact requests (UC-21) and challenge reviews (UC-24). `?tab=challenges` opens the second. */
export default function Requests() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'challenges' ? 'challenges' : 'contact';

  return (
    <div className="page">
      <PageHeader
        title="Requests"
        description="Decisions the college has to make before companies and teams can go further."
      />
      <Tabs
        label="Kinds of request"
        value={tab}
        onChange={(id) => setParams(id === 'contact' ? {} : { tab: id }, { replace: true })}
        tabs={[
          { id: 'contact', label: 'Contact requests', content: <ContactRequestsPanel /> },
          { id: 'challenges', label: 'Challenges', content: <ChallengeReviewsPanel /> },
        ]}
      />
    </div>
  );
}
