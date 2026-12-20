import { ChevronDown, Mail } from 'lucide-react';
import { Temporal } from 'temporal-polyfill';
import { formatShortDate, formatTime } from '@/shared/lib/format-date-time';
import { Badge } from '@/shared/ui/badge';
import {
  OUTBOX_KIND_LABELS,
  prepareEmailPreview,
  type OutboxMessage,
  type OutboxMessageKind,
} from '../lib/outbox-message';

const KIND_TONES: Record<OutboxMessageKind, 'brand' | 'neutral' | 'warning' | 'danger'> = {
  confirmation: 'brand',
  reschedule: 'neutral',
  cancellation: 'danger',
  reminder: 'warning',
};

function formatSentAt(sentAt: string, timeZone: string): string {
  const instant = Temporal.Instant.from(sentAt);
  const date = instant.toZonedDateTimeISO(timeZone).toPlainDate().toString();
  return `${formatShortDate(date)}, ${formatTime(instant, timeZone)}`;
}

/**
 * The demo outbox, newest first. Each email opens in place (native disclosure, so it works
 * with keyboard and without JavaScript) and shows the real HTML in a sandboxed frame: no
 * scripts, links open in a new tab.
 */
export function OutboxList({
  messages,
  timeZone,
}: {
  messages: OutboxMessage[];
  timeZone: string;
}) {
  return (
    <ol className="grid gap-4" aria-label="Emails, newest first">
      {messages.map((message, index) => (
        <li key={message.id}>
          <details
            open={index === 0}
            className="group rounded-lg border border-border bg-surface-raised shadow-soft"
          >
            <summary className="flex cursor-pointer list-none items-start gap-3 rounded-lg p-4 sm:gap-4 sm:p-5 [&::-webkit-details-marker]:hidden">
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-md bg-brand-50 text-brand-700"
              >
                <Mail strokeWidth={1.75} className="size-5" />
              </span>
              <span className="grid min-w-0 flex-1 gap-1">
                <span className="flex flex-wrap items-center gap-2 text-sm text-muted-fg">
                  <Badge tone={KIND_TONES[message.kind]}>{OUTBOX_KIND_LABELS[message.kind]}</Badge>
                  <time dateTime={message.sentAt}>{formatSentAt(message.sentAt, timeZone)}</time>
                </span>
                <span className="font-medium text-pretty">{message.subject}</span>
                <span className="truncate text-sm text-muted-fg">To: {message.toAddress}</span>
              </span>
              <ChevronDown
                aria-hidden
                strokeWidth={1.75}
                className="mt-2 size-5 shrink-0 text-muted-fg transition-transform duration-(--duration-base) ease-(--ease-out) group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <div className="border-t border-border p-2 sm:p-4">
              <iframe
                title={`Email: ${message.subject}`}
                srcDoc={prepareEmailPreview(message.html)}
                sandbox="allow-popups allow-popups-to-escape-sandbox"
                loading="lazy"
                className="h-288 w-full rounded-md bg-surface-raised sm:h-244"
              />
            </div>
          </details>
        </li>
      ))}
    </ol>
  );
}
