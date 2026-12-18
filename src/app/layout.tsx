import type { Metadata } from 'next';
import { env } from '@/shared/config/env';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: {
    default: 'Termio: book a doctor in under a minute',
    template: '%s · Termio',
  },
  description:
    'Find a doctor and book a real time slot in under a minute. A demo with fictional doctors and data.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
