import type { ErrorEvent } from '@sentry/nextjs';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { describe, expect, it } from 'vitest';
import { scrubEvent, scrubMessage, stripQuery } from './scrub-event';

describe('scrubMessage', () => {
  it('removes the values of a failed query but keeps the query', () => {
    const { message } = new DrizzleQueryError(
      'insert into "appointments" ("reason") values ($1)',
      ['Knee pain,\nsince Monday', 'patient-1'],
      new Error('connection lost'),
    );
    const scrubbed = scrubMessage(message);
    expect(scrubbed).toContain('insert into "appointments"');
    expect(scrubbed).not.toMatch(/Knee|Monday|patient-1/);
  });

  it('removes quoted input, email and IP addresses, and query strings', () => {
    expect(scrubMessage('invalid input syntax for type uuid: "Jonas Weber"')).toBe(
      'invalid input syntax for type uuid: "[redacted]"',
    );
    expect(scrubMessage('No mailbox for jonas.weber@example.com at 203.0.113.7')).toBe(
      'No mailbox for [redacted] at [redacted]',
    );
    expect(scrubMessage('connect ECONNREFUSED ::1:5432')).toBe('connect ECONNREFUSED [redacted]');
    expect(scrubMessage('refused 2001:db8::8a2e:370:7334, Foo::bar at node:net:12')).toBe(
      'refused [redacted], Foo::bar at node:net:12',
    );
    expect(scrubMessage('GET https://termio.example/doctors?query=weber failed')).toBe(
      'GET https://termio.example/doctors failed',
    );
  });

  it('keeps ordinary messages', () => {
    const message = 'relation "appointments" violates constraint "appointments_no_doctor_overlap"';
    expect(scrubMessage(message)).toBe(message);
  });
});

describe('stripQuery', () => {
  it('drops the query string and hash', () => {
    expect(stripQuery('https://termio.example/doctors?query=weber#top')).toBe(
      'https://termio.example/doctors',
    );
  });
});

describe('scrubEvent', () => {
  const event = {
    type: undefined,
    event_id: 'abc',
    environment: 'production',
    server_name: 'SECRET host',
    transaction: 'POST /book/SECRET',
    message: undefined,
    user: { id: 'SECRET', ip_address: 'SECRET', email: 'SECRET' },
    request: { url: 'https://x/?q=SECRET', cookies: { session: 'SECRET' }, data: 'SECRET' },
    breadcrumbs: [{ message: 'SECRET' }],
    extra: { form: 'SECRET' },
    contexts: { nextjs: { request_path: '/book?q=SECRET' } },
    tags: { route: '/book/[slug]', role: 'patient', other: 'SECRET' },
    sdk: { name: 'sentry.javascript.nextjs', settings: { infer_ip: 'auto' } },
    addedByALaterVersion: 'SECRET',
    exception: {
      values: [
        {
          type: 'Error',
          value: 'Failed query: select 1\nparams: SECRET',
          mechanism: { type: 'generic', handled: false, data: { target: 'SECRET' } },
          stacktrace: {
            frames: [
              { filename: 'app.js?q=SECRET', lineno: 7, in_app: true, vars: { a: 'SECRET' } },
            ],
          },
        },
      ],
    },
  } as unknown as ErrorEvent;

  it('sends nothing personal, wherever it sits in the event', () => {
    expect(JSON.stringify(scrubEvent(event))).not.toContain('SECRET');
  });

  it('keeps what is needed to find the bug', () => {
    expect(scrubEvent(event)).toMatchObject({
      event_id: 'abc',
      environment: 'production',
      transaction: '/book/[slug]',
      tags: { route: '/book/[slug]', role: 'patient' },
      sdk: { settings: { infer_ip: 'never' } },
      exception: {
        values: [
          {
            type: 'Error',
            stacktrace: { frames: [{ filename: 'app.js', lineno: 7, in_app: true }] },
          },
        ],
      },
    });
  });
});
