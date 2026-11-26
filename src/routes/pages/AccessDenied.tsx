import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { EmptyState, buttonStyles } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { roleHome } from '../paths';

export function AccessDenied() {
  const { user } = useAuth();
  return (
    <EmptyState
      headingLevel={1}
      icon={<ShieldAlert size={28} />}
      title="You do not have access to this page"
      description={
        user
          ? 'This page is for a different type of account. Nothing was changed.'
          : 'Log in with an account that can open this page.'
      }
      action={
        <Link to={roleHome(user?.role)} className={buttonStyles('primary')}>
          {user ? 'Go to my dashboard' : 'Go to home'}
        </Link>
      }
    />
  );
}
