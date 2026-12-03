import { ShieldCheck } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import { StatusBadge } from '@/components/patterns/StatusBadge';
import { ProjectImage } from './ProjectImage';
import { paths } from '@/routes/paths';
import { FIELD_LABEL, S } from '@/utils/strings';
import type { PublicProject } from '@/types';
import styles from './ProjectCard.module.css';

export interface ProjectCardProps {
  project: PublicProject;
  /** Heading level of the title (default 3: cards sit under a section h2). */
  headingLevel?: 2 | 3;
}

/** Browse card: the whole card is ONE link to the project. Shows no student data. */
export function ProjectCard({ project: p, headingLevel = 3 }: ProjectCardProps) {
  const H = `h${headingLevel}` as 'h2' | 'h3';
  const shown = p.technologies.slice(0, 3);
  const more = p.technologies.length - shown.length;
  return (
    <Card to={paths.project(p.id)} padded={false} className={styles.card}>
      <div className={styles.image}>
        <ProjectImage seed={p.id} />
      </div>
      <div className={styles.body}>
        <div className={styles.badges}>
          <Badge tone="neutral" icon={null}>
            {FIELD_LABEL[p.field]}
          </Badge>
          <StatusBadge kind="readiness" value={p.readiness} />
        </div>
        <H className={styles.title}>{p.name}</H>
        <p className={styles.problem}>{p.problem}</p>
        <ul className={styles.tech} aria-label="Technologies">
          {shown.map((t) => (
            <li key={t}>{t}</li>
          ))}
          {more > 0 && <li aria-label={`${more} more technologies`}>+{more}</li>}
        </ul>
        {p.verifiedBySupervisor && (
          <p className={styles.verified}>
            <ShieldCheck size={16} aria-hidden="true" /> {S.verifiedBySupervisor}
          </p>
        )}
      </div>
    </Card>
  );
}
