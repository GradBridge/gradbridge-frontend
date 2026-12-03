import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Input, Modal, Textarea } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { communicationApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type Question } from '@/types';

const schema = z.object({
  title: z.string().trim().min(5, 'Write a clear question title (at least 5 characters).'),
  body: z.string().trim().max(1000, 'Keep details under 1000 characters.'),
});
type Values = z.infer<typeof schema>;

export function AskDialog({
  open,
  onClose,
  teamId,
  onAsked,
}: {
  open: boolean;
  onClose: () => void;
  teamId: string;
  onAsked: (q: Question) => void;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { title: '', body: '' } });

  const ask = useMutation({
    mutationFn: (v: Values) => communicationApi.askQuestion(teamId, v),
    onSuccess: (q) => {
      void qc.invalidateQueries({ queryKey: qk.questions(teamId) });
      toast.success(
        'Question sent',
        'Your supervisor was notified. Answers are visible to your team.',
      );
      reset();
      onAsked(q);
      onClose();
    },
    onError: (e) => {
      const field = isAppError(e) ? (e.details?.field as keyof Values | undefined) : undefined;
      if (field && (field === 'title' || field === 'body')) setError(field, { message: e.message });
    },
  });

  const generic = ask.isError && !(isAppError(ask.error) && ask.error.details?.field);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ask a question"
      description="Your supervisor and your whole team will see the question and its answers."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" form="ask-form" variant="primary" loading={ask.isPending}>
            Send question
          </Button>
        </>
      }
    >
      <form id="ask-form" onSubmit={handleSubmit((v) => ask.mutate(v))} noValidate>
        <Input label="Question" required error={errors.title?.message} {...register('title')} />
        <Textarea
          label="Details (optional)"
          hint="Add anything that helps your supervisor answer."
          error={errors.body?.message}
          {...register('body')}
        />
        {generic && (
          <Alert tone="error" title="Question not sent">
            {isAppError(ask.error) ? ask.error.message : 'Something went wrong.'} Your text is still
            here.
          </Alert>
        )}
      </form>
    </Modal>
  );
}
