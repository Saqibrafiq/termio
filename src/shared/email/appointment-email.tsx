import type { CSSProperties, ReactNode } from 'react';
import type { AppointmentEmailContent, AppointmentEmailDetails } from './appointment-email-content';
import { EMAIL_COLORS as color } from './email-colors';

// Email clients ignore stylesheets and web fonts, so styles are inline and the fonts are the
// fallbacks of the app's own font tokens (no new families).
const SANS = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
const SERIF = "ui-serif, Georgia, 'Times New Roman', serif";

const text: CSSProperties = {
  margin: '0 0 16px',
  fontFamily: SANS,
  fontSize: '16px',
  lineHeight: '1.55',
  color: color.fg,
};
const label: CSSProperties = {
  ...text,
  margin: '0 0 4px',
  fontSize: '12px',
  fontWeight: 600,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: color['muted-fg'],
};

/** A table used for layout only; screen readers skip its structure. */
function LayoutTable({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      border={0}
      style={{ borderCollapse: 'collapse', ...style }}
    >
      <tbody>{children}</tbody>
    </table>
  );
}

function ActionLink({
  href,
  children,
  isPrimary,
}: {
  href: string;
  children: ReactNode;
  isPrimary: boolean;
}) {
  return (
    <a
      href={href}
      style={{
        display: 'inline-block',
        padding: '12px 20px',
        borderRadius: '9999px',
        border: `1px solid ${isPrimary ? color['brand-600'] : color.border}`,
        backgroundColor: isPrimary ? color['brand-600'] : color['surface-raised'],
        color: isPrimary ? color['on-brand'] : color['brand-700'],
        fontFamily: SANS,
        fontSize: '16px',
        fontWeight: 600,
        lineHeight: '1.25',
        textDecoration: 'none',
      }}
    >
      {children}
    </a>
  );
}

function DetailRow({ name, children }: { name: string; children: ReactNode }) {
  return (
    <tr>
      <td style={{ padding: '12px 0', borderTop: `1px solid ${color.border}` }}>
        <p style={label}>{name}</p>
        {children}
      </td>
    </tr>
  );
}

/**
 * One appointment email (booked, moved, cancelled, reminder). Table layout with inline
 * styles, which every mail client renders; colours are the light theme tokens.
 */
export function AppointmentEmail({
  content,
  doctor,
}: {
  content: AppointmentEmailContent;
  doctor: AppointmentEmailDetails['doctor'];
}) {
  const value: CSSProperties = {
    ...text,
    margin: 0,
    textDecoration: content.isCancelled ? 'line-through' : undefined,
  };
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light" />
        <title>{content.subject}</title>
      </head>
      <body style={{ margin: 0, padding: 0, backgroundColor: color.surface }}>
        {/* Inbox preview line, hidden in the email itself. */}
        <div style={{ display: 'none', maxHeight: 0, overflow: 'hidden' }}>{content.preview}</div>
        <LayoutTable style={{ backgroundColor: color.surface }}>
          <tr>
            <td align="center" style={{ padding: '32px 16px' }}>
              <LayoutTable style={{ maxWidth: '560px' }}>
                <tr>
                  <td style={{ paddingBottom: '24px' }}>
                    <p
                      style={{
                        ...text,
                        margin: 0,
                        fontFamily: SERIF,
                        fontSize: '22px',
                        color: color['brand-700'],
                      }}
                    >
                      Termio
                    </p>
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      padding: '32px 24px',
                      backgroundColor: color['surface-raised'],
                      border: `1px solid ${color.border}`,
                      borderRadius: '20px',
                    }}
                  >
                    <h1
                      style={{
                        margin: '0 0 24px',
                        fontFamily: SERIF,
                        fontSize: '28px',
                        fontWeight: 400,
                        lineHeight: '1.2',
                        letterSpacing: '-0.01em',
                        color: color.fg,
                      }}
                    >
                      {content.heading}
                    </h1>
                    <p style={text}>{content.greeting}</p>
                    <p style={text}>{content.intro}</p>
                    {content.previousTime ? (
                      <p style={{ ...text, color: color['muted-fg'] }}>{content.previousTime}</p>
                    ) : null}
                    {content.quotedReason ? (
                      <LayoutTable style={{ marginBottom: '16px' }}>
                        <tr>
                          <td
                            style={{
                              padding: '12px 16px',
                              backgroundColor: color['accent-50'],
                              borderRadius: '14px',
                            }}
                          >
                            <p style={{ ...label, color: color['accent-700'] }}>
                              Reason from the practice
                            </p>
                            <p style={{ ...text, margin: 0 }}>“{content.quotedReason}”</p>
                          </td>
                        </tr>
                      </LayoutTable>
                    ) : null}
                    <LayoutTable style={{ margin: '8px 0 24px' }}>
                      <DetailRow name="When">
                        <p style={value}>{content.when.date}</p>
                        <p style={value}>{content.when.time}</p>
                      </DetailRow>
                      <DetailRow name="Doctor">
                        <p style={{ ...text, margin: 0 }}>{doctor.displayName}</p>
                        <p style={{ ...text, margin: 0, color: color['muted-fg'] }}>
                          {doctor.specialtyName}
                        </p>
                      </DetailRow>
                      <DetailRow name="Where">
                        <p style={{ ...text, margin: 0 }}>{doctor.practiceName}</p>
                        <p style={{ ...text, margin: 0, color: color['muted-fg'] }}>
                          {doctor.address}
                        </p>
                      </DetailRow>
                    </LayoutTable>
                    <p style={{ margin: '0 0 12px' }}>
                      <ActionLink href={content.primaryAction.href} isPrimary>
                        {content.primaryAction.label}
                      </ActionLink>
                    </p>
                    {content.secondaryAction ? (
                      <p style={{ margin: 0 }}>
                        <ActionLink href={content.secondaryAction.href} isPrimary={false}>
                          {content.secondaryAction.label}
                        </ActionLink>
                      </p>
                    ) : null}
                    {content.note ? (
                      <p
                        style={{
                          ...text,
                          margin: '24px 0 0',
                          padding: '12px 16px',
                          backgroundColor: color['surface-2'],
                          borderRadius: '14px',
                          fontSize: '14px',
                        }}
                      >
                        {content.note}
                      </p>
                    ) : null}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '24px 8px 0' }}>
                    <p style={{ ...text, margin: 0, fontSize: '12px', color: color['muted-fg'] }}>
                      Termio is a demo with fictional doctors and patients. You get this email
                      because of an appointment booked with your Termio account.
                    </p>
                  </td>
                </tr>
              </LayoutTable>
            </td>
          </tr>
        </LayoutTable>
      </body>
    </html>
  );
}
