import { Link } from 'react-router-dom';
import { buttonStyles } from '@/components/ui';
import { AccessDeniedState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { roleHome } from '../paths';

export function AccessDenied() {
  const { user } = useAuth();
  return (
    <AccessDeniedState
      message={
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
