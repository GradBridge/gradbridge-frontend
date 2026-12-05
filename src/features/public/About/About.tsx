import { Link } from 'react-router-dom';
import { GraduationCap, Mail, ShieldCheck, ThumbsUp, Building2 } from 'lucide-react';
import { Card, buttonStyles } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { useHashScroll } from '@/hooks/useHashScroll';
import { paths } from '@/routes/paths';
import { ACADEMIC_YEAR, COLLEGE_EMAIL } from '@/utils/constants';
import { S } from '@/utils/strings';
import styles from './About.module.css';

const STEPS = [
  {
    icon: GraduationCap,
    title: 'Students build and defend',
    text: 'Graduating teams build a real project with a supervisor, report their progress every week and defend the result.',
  },
  {
    icon: ThumbsUp,
    title: 'Doctor approves',
    text: 'The supervising doctor reviews the finished project and approves it before anything is published.',
  },
  {
    icon: Building2,
    title: 'Companies show interest',
    text: 'Verified companies browse approved projects and ask to connect. The college contacts the team for them.',
  },
] as const;

export default function About() {
  useHashScroll();
  return (
    <div className="page">
      <PageHeader title="About GradBridge" description={S.promise} />

      <section aria-labelledby="what" className={styles.section}>
        <h2 id="what">What is GradBridge?</h2>
        <p>
          GradBridge is the graduation-project platform of the Faculty of Computers &amp; Information
          at Kafrelsheikh University. It helps teams run their project during the year, and it gives
          companies a trusted place to find work that a doctor has already verified. This page
          describes the {ACADEMIC_YEAR} cohort.
        </p>
      </section>

      <section aria-labelledby="how" className={styles.section}>
        <h2 id="how">How it works</h2>
        <ol className={styles.steps}>
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <Card className={styles.step}>
                <span className={styles.num} aria-hidden="true">
                  {i + 1}
                </span>
                <s.icon size={28} aria-hidden="true" className={styles.icon} />
                <h3>
                  <span className="sr-only">Step {i + 1}: </span>
                  {s.title}
                </h3>
                <p>{s.text}</p>
              </Card>
            </li>
          ))}
        </ol>
        <div>
          <Link to={paths.home} className={buttonStyles('primary')}>
            Browse projects
          </Link>
        </div>
      </section>

      <section id="contact" aria-labelledby="contact-title" className={styles.section}>
        <h2 id="contact-title">Contact the college</h2>
        <p>
          Questions about a project, a team or your account? Write to the project office. We answer
          within two working days.
        </p>
        <p className={styles.mail}>
          <Mail size={20} aria-hidden="true" />
          <a href={`mailto:${COLLEGE_EMAIL}`}>{COLLEGE_EMAIL}</a>
        </p>
      </section>

      <section id="privacy" aria-labelledby="privacy-title" className={styles.section}>
        <h2 id="privacy-title">Privacy</h2>
        <ul className={styles.list}>
          <li>
            Only projects that a doctor approved and the team chose to publish are shown here.
          </li>
          <li>
            Each team decides who can see its project: everyone, the college only, companies after
            approval, or nobody.
          </li>
          <li>
            <ShieldCheck size={16} aria-hidden="true" /> Student email addresses and phone numbers
            are never shown to visitors or companies. Companies reach a team only through the
            college.
          </li>
        </ul>
      </section>

      <section id="accessibility" aria-labelledby="a11y-title" className={styles.section}>
        <h2 id="a11y-title">Accessibility</h2>
        <p>
          GradBridge works with a keyboard and a screen reader, and you can make text larger or
          switch on high contrast from the accessibility button at the top of every page. If
          something is hard to use, tell us and we will fix it.
        </p>
        <p className={styles.mail}>
          <Mail size={20} aria-hidden="true" />
          <a href={`mailto:${COLLEGE_EMAIL}`}>{COLLEGE_EMAIL}</a>
        </p>
      </section>
    </div>
  );
}
