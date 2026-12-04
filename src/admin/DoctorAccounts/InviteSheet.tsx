import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Alert, Button, Input, Select, Sheet } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { adminApi } from '@/services/api';
import { COLLEGE_DOMAIN } from '@/utils/constants';
import { DEPARTMENTS, isAppError, type Department } from '@/types';
import styles from './DoctorAccounts.module.css';

type Errors = Partial<Record<'name' | 'email' | 'department', string>>;

export interface InviteSheetProps {
  open: boolean;
  onClose: () => void;
  onInvited: () => void;
}

export function InviteSheet({ open, onClose, onInvited }: InviteSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Invite a doctor"
      description="The doctor gets an invitation at their official college email."
    >
      {open && <InviteForm onClose={onClose} onInvited={onInvited} />}
    </Sheet>
  );
}

function InviteForm({ onClose, onInvited }: Omit<InviteSheetProps, 'open'>) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState<Department | ''>('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const invite = useMutation({
    mutationFn: (input: { name: string; email: string; department: Department }) =>
      adminApi.inviteDoctor(input),
    onSuccess: (doctor) => {
      toast.success(`Invitation sent to ${doctor.name}.`);
      onInvited();
      onClose();
    },
    onError: (e) => {
      // The server says which field is wrong (not a college address, already used, name too short).
      const field = isAppError(e) ? (e.details?.field as keyof Errors | undefined) : undefined;
      if (field && ['name', 'email', 'department'].includes(field)) {
        setErrors({ [field]: (e as Error).message });
      } else {
        setFormError(isAppError(e) ? e.message : 'Something went wrong. Nothing was changed.');
      }
    },
  });

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    const next: Errors = {};
    if (name.trim().length < 3) next.name = 'Enter the doctor’s full name.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter a full email address.';
    if (!department) next.department = 'Choose a department.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    invite.mutate({ name: name.trim(), email: email.trim(), department: department as Department });
  };

  return (
    <form onSubmit={submit} noValidate className={styles.form}>
      <Input
        label="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={errors.name}
        autoComplete="off"
        required
      />
      <Input
        label="Official email"
        type="email"
        hint={`Must be a college address ending in ${COLLEGE_DOMAIN}.`}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email}
        autoComplete="off"
        required
      />
      <Select
        label="Department"
        value={department}
        onChange={(e) => setDepartment(e.target.value as Department | '')}
        error={errors.department}
        required
      >
        <option value="">Choose a department</option>
        {DEPARTMENTS.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </Select>
      <p className="caption">
        The account is created as a Doctor. The role is set by the system and cannot be chosen here.
      </p>
      {formError && (
        <Alert tone="error" title="Could not send the invitation">
          {formError}
        </Alert>
      )}
      <div className={styles.actions}>
        <Button type="submit" variant="primary" loading={invite.isPending}>
          Send invitation
        </Button>
        <Button onClick={onClose} disabled={invite.isPending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
