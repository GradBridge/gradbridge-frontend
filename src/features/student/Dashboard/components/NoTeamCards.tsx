import { Link } from 'react-router-dom';
import { KeyRound, Rocket } from 'lucide-react';
import { Card, buttonStyles } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { paths } from '@/routes/paths';
import styles from '../Dashboard.module.css';

/** A student with no team sees exactly two cards: start a project or join one. */
export function NoTeamCards({ firstName }: { firstName: string }) {
  return (
    <div className="page">
      <PageHeader
        title={`Welcome, ${firstName}`}
        description="You are not in a project yet. Start your own, or join a team with the code from its leader."
      />
      <div className={styles.startGrid}>
        <Card
          as="section"
          aria-labelledby="start-create"
          header={
            <h2 id="start-create" className={styles.cardTitle}>
              <Rocket size={20} aria-hidden="true" /> Create project
            </h2>
          }
        >
          <p className={styles.cardText}>
            Start a graduation project, pick your supervising doctor and get a code to invite your
            team. You become the team leader.
          </p>
          <Link to={paths.student.createProject} className={buttonStyles('primary', 'lg')}>
            Create project
          </Link>
        </Card>
        <Card
          as="section"
          aria-labelledby="start-join"
          header={
            <h2 id="start-join" className={styles.cardTitle}>
              <KeyRound size={20} aria-hidden="true" /> Join with code
            </h2>
          }
        >
          <p className={styles.cardText}>
            Already have a team? Enter the 6-character code from your team leader. The leader must
            approve your request.
          </p>
          <Link to={paths.student.joinTeam} className={buttonStyles('secondary', 'lg')}>
            Join with code
          </Link>
        </Card>
      </div>
    </div>
  );
}
