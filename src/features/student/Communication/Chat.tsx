import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format, isToday, isYesterday } from 'date-fns';
import { Paperclip, Send } from 'lucide-react';
import { Button, Textarea } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { communicationApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type ChatMessage } from '@/types';
import { formatTime } from '@/utils/format';
import { CommunicationNav } from './components/CommunicationNav';
import { WorkspaceGate, type ActiveWorkspace } from '@/components/workspace';
import { markSeen, readSeen } from '@/utils/chatUnread';
import styles from './Communication.module.css';

const PAGE = 20;

interface Outgoing {
  key: string;
  body: string;
  status: 'sending' | 'failed';
  error?: string;
  at: string;
}

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  return isToday(d) ? 'Today' : isYesterday(d) ? 'Yesterday' : format(d, 'EEE d MMM yyyy');
};

export default function Chat() {
  return <WorkspaceGate title="Team chat">{(ws) => <ChatRoom ws={ws} />}</WorkspaceGate>;
}

function ChatRoom({ ws }: { ws: ActiveWorkspace }) {
  const { team, project } = ws;
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const me = user!.id;

  const q = useQuery({
    queryKey: qk.chat(team.id),
    queryFn: () => communicationApi.listChat(team.id),
    refetchInterval: 10_000,
  });

  const [visible, setVisible] = useState(PAGE);
  const [outgoing, setOutgoing] = useState<Outgoing[]>([]);
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const listRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const anchor = useRef<{ h: number; t: number } | null>(null);
  // the last-seen time at the moment this page opened, so the "new" divider stays put while reading
  const seenAtOpen = useRef<string | null>(readSeen(me, team.id));

  const messages = q.data ?? [];
  const shown = messages.slice(Math.max(0, messages.length - visible));
  const hidden = messages.length - shown.length;
  const latest = messages[messages.length - 1]?.sentAt;
  const firstNewId = seenAtOpen.current
    ? shown.find((m) => m.authorId !== me && m.sentAt > seenAtOpen.current!)?.id
    : undefined;
  const newCount = seenAtOpen.current
    ? messages.filter((m) => m.authorId !== me && m.sentAt > seenAtOpen.current!).length
    : 0;

  // mark everything as seen once it is on screen
  useEffect(() => {
    if (latest) markSeen(me, team.id, new Date().toISOString());
  }, [latest, me, team.id]);

  // keep the reader's place when older messages are prepended, otherwise stick to the bottom
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (anchor.current) {
      el.scrollTop = el.scrollHeight - anchor.current.h + anchor.current.t;
      anchor.current = null;
    } else if (stick.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [visible, messages.length, outgoing.length, q.isSuccess]);

  const loadOlder = () => {
    const el = listRef.current;
    if (el) anchor.current = { h: el.scrollHeight, t: el.scrollTop };
    setVisible((v) => v + PAGE);
  };

  const attempt = useCallback(
    async (key: string, body: string) => {
      setOutgoing((l) =>
        l.map((o) => (o.key === key ? { ...o, status: 'sending', error: undefined } : o)),
      );
      try {
        await communicationApi.sendChat(team.id, body);
        await qc.invalidateQueries({ queryKey: qk.chat(team.id) });
        setOutgoing((l) => l.filter((o) => o.key !== key));
      } catch (e) {
        const msg = isAppError(e) ? e.message : 'Not sent.';
        setOutgoing((l) =>
          l.map((o) => (o.key === key ? { ...o, status: 'failed', error: msg } : o)),
        );
      }
    },
    [qc, team.id],
  );

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body) {
      setError('Write a message first.');
      return;
    }
    setError(undefined);
    const key = `out-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    stick.current = true;
    setOutgoing((l) => [...l, { key, body, status: 'sending', at: new Date().toISOString() }]);
    setText('');
    void attempt(key, body);
  };

  const members = team.members.filter((m) => m.state === 'active').map((m) => m.name);

  return (
    <div className="page">
      <PageHeader
        title="Team chat"
        description={`${team.name} · ${project.name}`}
        meta={
          <span>
            Members: {members.join(', ')} · Supervisor: <strong>{team.supervisorName}</strong>
          </span>
        }
      />
      <CommunicationNav teamId={team.id} showUnread={false} />

      {q.isPending ? (
        <LoadingState variant="list" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} retrying={q.isRefetching} />
      ) : (
        <section className={styles.panel} aria-label="Team conversation">
          {newCount > 0 && (
            <p className={styles.newBanner} role="status">
              {newCount} new {newCount === 1 ? 'message' : 'messages'} since you last looked.
            </p>
          )}
          <div
            ref={listRef}
            className={styles.log}
            role="log"
            aria-label="Messages"
            // the log scrolls, so it must be reachable by keyboard
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            onScroll={(e) => {
              const el = e.currentTarget;
              stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
            }}
          >
            {hidden > 0 && (
              <div className={styles.older}>
                <Button variant="tertiary" onClick={loadOlder}>
                  Load older messages ({hidden} earlier)
                </Button>
              </div>
            )}
            {messages.length === 0 && outgoing.length === 0 && (
              <p className={styles.quiet}>No messages yet. Say hello to your team.</p>
            )}
            <ol className={styles.messages}>
              {shown.map((m, i) => (
                <Message
                  key={m.id}
                  m={m}
                  mine={m.authorId === me}
                  prev={shown[i - 1]}
                  isFirstNew={m.id === firstNewId}
                />
              ))}
              {outgoing.map((o) => (
                <li key={o.key} className={`${styles.msg} ${styles.mine}`}>
                  <div className={styles.meta}>
                    <strong>You</strong>
                    <span className="caption">
                      {o.status === 'sending' ? 'Sending…' : formatTime(o.at)}
                    </span>
                  </div>
                  <p className={styles.body}>{o.body}</p>
                  {o.status === 'failed' && (
                    <div className={styles.failed} role="alert">
                      <span>Not sent. {o.error ?? ''} Nothing was lost.</span>
                      <Button variant="secondary" onClick={() => void attempt(o.key, o.body)}>
                        Retry
                      </Button>
                      <Button
                        variant="tertiary"
                        onClick={() => setOutgoing((l) => l.filter((x) => x.key !== o.key))}
                      >
                        Discard
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>

          <form className={styles.composer} onSubmit={submit} noValidate>
            <Textarea
              label="Message"
              hideLabel
              rows={2}
              placeholder="Write a message to your team"
              value={text}
              error={error}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError(undefined);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              className={styles.input}
            />
            <Button
              iconOnly
              aria-label="Attach a file"
              onClick={() =>
                toast.show({
                  tone: 'info',
                  title: 'Attachments are not available yet',
                  message: 'Paste a link to the file in your message instead.',
                })
              }
            >
              <Paperclip size={20} aria-hidden="true" />
            </Button>
            <Button
              type="submit"
              variant="primary"
              leftIcon={<Send size={18} aria-hidden="true" />}
            >
              Send
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}

function Message({
  m,
  mine,
  prev,
  isFirstNew,
}: {
  m: ChatMessage;
  mine: boolean;
  prev?: ChatMessage;
  isFirstNew: boolean;
}) {
  const newDay = !prev || dayLabel(prev.sentAt) !== dayLabel(m.sentAt);
  return (
    <>
      {newDay && (
        <li className={styles.day}>
          <span>{dayLabel(m.sentAt)}</span>
        </li>
      )}
      {isFirstNew && (
        <li className={styles.day}>
          <span>New messages</span>
        </li>
      )}
      <li className={`${styles.msg} ${mine ? styles.mine : ''}`}>
        <div className={styles.meta}>
          <strong>{mine ? 'You' : m.authorName}</strong>
          <time dateTime={m.sentAt} className="caption">
            {formatTime(m.sentAt)}
          </time>
        </div>
        <p className={styles.body}>{m.body}</p>
      </li>
    </>
  );
}
