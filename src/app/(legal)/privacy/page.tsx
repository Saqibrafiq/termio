import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { env } from '@/shared/config/env';
import { operator } from '@/shared/config/operator';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What this demo stores, why, for how long, and which companies run it.',
};

const linkClasses = 'font-medium text-brand-700 underline underline-offset-4';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3">
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  );
}

function List({ children }: { children: ReactNode }) {
  return <ul className="grid list-disc gap-2 pl-5 marker:text-brand-600">{children}</ul>;
}

/** Keep this in step with what the app stores; the facts are listed in docs/privacy.md. */
export default function PrivacyPage() {
  return (
    <>
      <div className="grid gap-3">
        <h1 className="text-3xl sm:text-4xl">Privacy</h1>
        <p className="text-muted-fg">Last updated: 25 December 2026</p>
        <p className="text-lg">
          Termio is a portfolio demo. You need no account, the doctors and patients are fictional,
          and there is no advertising and no tracking across websites.
        </p>
      </div>

      <Section title="Please don’t enter real health information">
        <p>
          The “reason for visit” field is only for trying the demo. The doctor account is shared: if
          you book with Dr. Lena Hoffmann, anyone who tries the demo as a doctor can read what you
          wrote.
        </p>
      </Section>

      <Section title="What is stored when you use the demo">
        <List>
          <li>
            <strong>Your demo patient:</strong> a made-up name and a made-up email address. We never
            ask for yours.
          </li>
          <li>
            <strong>What you do in the demo:</strong> appointments, the optional reason, and the
            demo emails about them. As the doctor, also changes to hours and time off.
          </li>
          <li>
            <strong>A sign-in cookie,</strong> so the site knows which demo account is yours. It
            expires after 24 hours without a visit.
          </li>
          <li>
            <strong>A scrambled form of your IP address,</strong> with the number of recent
            sign-ins, to stop abuse. The address itself is not stored in our database.
          </li>
        </List>
        <p>
          A nightly clean-up deletes demo patients that are older than 24 hours, with everything
          that belongs to them. So this data is gone after about two days.
        </p>
      </Section>

      <Section title="What stays in your browser">
        <p>
          Your choice of light or dark theme, your last search, and whether you closed the demo
          notice. This is never sent to us as a profile, and you can clear it in your browser at any
          time. The site shows no cookie banner because it only stores what it needs to work.
        </p>
      </Section>

      <Section title="Who runs the servers">
        <List>
          <li>
            <strong>Vercel</strong> hosts the website. To deliver a page, it processes your IP
            address and browser details and keeps technical logs for a short time (
            <a href="https://vercel.com/legal/privacy-policy" className={linkClasses}>
              Vercel’s privacy notice
            </a>
            ).
          </li>
          <li>
            <strong>Neon</strong> hosts the database (
            <a href="https://neon.com/privacy-policy" className={linkClasses}>
              Neon’s privacy policy
            </a>
            ).
          </li>
          {env.NEXT_PUBLIC_SENTRY_DSN && (
            <li>
              <strong>Sentry</strong> receives a report when something breaks: the error, the type
              of page and the demo role. We remove names, addresses and anything you typed (
              <a href="https://sentry.io/privacy/" className={linkClasses}>
                Sentry’s privacy policy
              </a>
              ).
            </li>
          )}
        </List>
        <p>
          The website and the database run in Frankfurt, Germany. The companies are based in the
          United States, so access from there cannot be ruled out.
        </p>
      </Section>

      <Section title="Speed measurements">
        <p>
          Vercel Speed Insights may measure how fast pages load. It records the page, the loading
          times, the type of browser, device and connection, and the country. It sets no cookie. It
          groups visits with a scrambled code that changes every day and is not linked to your name
          or demo account.
        </p>
      </Section>

      <Section title="Why this is allowed, and your rights">
        <p>
          The legal basis is a legitimate interest in showing a working and secure demo (Article
          6(1)(f) GDPR). You can ask what is stored about you, have it corrected or deleted, and
          object to its use. You can also complain to a data protection authority.
        </p>
        <p>
          Because the demo doesn’t know who you are, please include the name of your demo patient
          when you ask about your data.
        </p>
      </Section>

      {operator && (
        <Section title="Who is responsible">
          <address className="not-italic">
            <span className="block">{operator.name}</span>
            {operator.addressLines?.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
            <a href={`mailto:${operator.email}`} className={linkClasses}>
              {operator.email}
            </a>
          </address>
        </Section>
      )}
    </>
  );
}
