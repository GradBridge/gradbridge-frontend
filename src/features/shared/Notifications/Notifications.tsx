import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheck } from 'lucide-react';
import { Button, EmptyState, SegmentedControl, Select } from '@/components/ui';
import { FilterBar, NotificationItem, PageHeader } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { notificationsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type Notification } from '@/types';
import styles from './Notifications.module.css';

const TYPES: Array<{ value: Notification['type'] | 'all'; label: string }> = [
  { value: 'all', label: 'All types' },
  { value: 'project', label: 'Projects' },
  { value: 'team', label: 'Team' },
  { value: 'request', label: 'Requests' },
  { value: 'report', label: 'Reports' },
  { value: 'review', label: 'Reviews' },
  { value: 'event', label: 'Events' },
  { value: 'system', label: 'System' },
];

export default function Notifications() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [show, setShow] = useState<'all' | 'unread'>('all');
  const [type, setType] = useState<Notification['type'] | 'all'>('all');

  const q = useQuery({
    queryKey: [...qk.notifications.all, 'list', user?.id],
    queryFn: () => notificationsApi.listNotifications(),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: qk.notifications.all });
  const onError = (e: unknown) =>
    toast.error('Could not update', isAppError(e) ? e.message : 'Nothing was changed. Try again.');

  const toggle = useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) =>
      notificationsApi.markNotificationRead(id, read),
    onSuccess: refresh,
    onError,
  });
  const readAll = useMutation({
    mutationFn: () => notificationsApi.markAllNotificationsRead(),
    onSuccess: async (r) => {
      await refresh();
      toast.success(
        'All caught up',
        r.updated === 1
          ? '1 notification marked as read.'
          : `${r.updated} notifications marked as read.`,
      );
    },
    onError,
  });

  const all = q.data ?? [];
  const unread = all.filter((n) => !n.read).length;
  const shown = all.filter(
    (n) => (show === 'all' || !n.read) && (type === 'all' || n.type === type),
  );
  const filtered = show !== 'all' || type !== 'all';
  const chips = [
    ...(show === 'unread'
      ? [{ id: 'unread', label: 'Unread only', onRemove: () => setShow('all') }]
      : []),
    ...(type !== 'all'
      ? [
          {
            id: 'type',
            label: `Type: ${TYPES.find((t) => t.value === type)?.label}`,
            onRemove: () => setType('all'),
          },
        ]
      : []),
  ];

  return (
    <div className="page">
      <PageHeader
        title="Notifications"
        description={
          q.isSuccess
            ? unread === 0
              ? 'You have no unread notifications.'
              : `You have ${unread} unread ${unread === 1 ? 'notification' : 'notifications'}.`
            : 'Updates about your projects, teams and requests.'
        }
        action={
          <Button
            leftIcon={<CheckCheck size={18} aria-hidden="true" />}
            onClick={() => readAll.mutate()}
            loading={readAll.isPending}
            disabled={unread === 0}
          >
            Mark all as read
          </Button>
        }
      />

      {q.isPending ? (
        <LoadingState variant="list" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} retrying={q.isRefetching} />
      ) : all.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="When something happens in your projects, teams or requests, it will show up here."
        />
      ) : (
        <>
          <FilterBar
            chips={chips}
            onReset={
              chips.length
                ? () => {
                    setShow('all');
                    setType('all');
                  }
                : undefined
            }
            resultCount={shown.length === 1 ? '1 notification' : `${shown.length} notifications`}
          >
            <SegmentedControl
              label="Show"
              value={show}
              onChange={(v) => setShow(v === 'unread' ? 'unread' : 'all')}
              options={[
                { value: 'all', label: 'All' },
                { value: 'unread', label: `Unread (${unread})` },
              ]}
            />
            <Select
              label="Type"
              value={type}
              onChange={(e) => setType(e.target.value as typeof type)}
              className={styles.type}
            >
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          </FilterBar>
          {shown.length === 0 ? (
            <EmptyState
              title={
                show === 'unread' && type === 'all'
                  ? 'You are all caught up'
                  : 'No notifications match'
              }
              description={
                show === 'unread' && type === 'all'
                  ? 'There is nothing unread right now.'
                  : 'Try another type or show everything.'
              }
              action={
                filtered && (
                  <Button
                    variant="primary"
                    onClick={() => {
                      setShow('all');
                      setType('all');
                    }}
                  >
                    Show all notifications
                  </Button>
                )
              }
            />
          ) : (
            <ul className={styles.list} aria-label="Notifications">
              {shown.map((n) => (
                <NotificationItem
                  key={n.id}
                  notification={n}
                  busy={toggle.isPending && toggle.variables?.id === n.id}
                  onToggleRead={(id, read) => toggle.mutate({ id, read })}
                  onOpen={(item) => {
                    if (!item.read) toggle.mutate({ id: item.id, read: true });
                  }}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
