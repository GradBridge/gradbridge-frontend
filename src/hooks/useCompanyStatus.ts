import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { companiesApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { useAuth } from './useAuth';

/**
 * The live verification state of the logged-in company. Always refetches on mount so a decision made by the
 * admin shows up, and keeps the session's `companyStatus` in sync for pages that read it from `useAuth()`.
 */
export function useCompanyStatus() {
  const { role, user, updateUser } = useAuth();
  const query = useQuery({
    queryKey: qk.verification,
    queryFn: companiesApi.getVerification,
    enabled: role === 'company',
    refetchOnMount: 'always',
  });
  const status = query.data?.company.status;
  useEffect(() => {
    if (status && user && user.companyStatus !== status) updateUser({ companyStatus: status });
  }, [status, user, updateUser]);
  return { ...query, company: query.data?.company, isVerified: status === 'verified' };
}
