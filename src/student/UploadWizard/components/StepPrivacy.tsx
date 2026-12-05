import { useFormContext } from 'react-hook-form';
import { Accordion, Radio, RadioGroup } from '@/components/ui';
import { PRIVACY_LEVELS } from '@/types';
import { PRIVACY_COPY, type Values } from './schema';

export function StepPrivacy() {
  const {
    register,
    formState: { errors },
  } = useFormContext<Values>();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
      <RadioGroup
        legend="Who can see your project?"
        required
        hint="Your supervisor still has to approve it before anyone outside your team can see it."
        error={errors.privacy?.message}
      >
        {PRIVACY_LEVELS.map((p) => (
          <Radio
            key={p}
            variant="card"
            value={p}
            label={PRIVACY_COPY[p].title}
            description={PRIVACY_COPY[p].text}
            {...register('privacy')}
          />
        ))}
      </RadioGroup>
      <Accordion
        headingLevel={2}
        items={[
          {
            id: 'unsure',
            title: 'Not sure which to choose?',
            content: (
              <p>
                “Companies after approval” is a good start: verified companies can find your project
                and ask the college to contact you, while visitors cannot see it. You can change
                this later in Privacy settings.
              </p>
            ),
          },
        ]}
      />
    </div>
  );
}
