import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { EmptyState, buttonStyles } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { roleHome } from '../paths';

export function NotFound() {
  const { user } = useAuth();
  return (
    <EmptyState
      headingLevel={1}
      icon={<SearchX size={28} />}
      title="We could not find that page"
      description="The link may be old or mistyped. Nothing was changed."
      action={
        <Link to={roleHome(user?.role)} className={buttonStyles('primary')}>
          {user ? 'Go to my dashboard' : 'Go to home'}
        </Link>
      }
    />
  );
}
