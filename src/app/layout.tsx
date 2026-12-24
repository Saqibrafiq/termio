import type { Metadata } from 'next';
import { env } from '@/shared/config/env';
import { SpeedInsights } from '@/shared/monitoring/speed-insights';
import { fontVariables } from '@/shared/ui/fonts';
import { MotionProvider } from '@/shared/ui/motion/motion-provider';
import { SkipLink } from '@/shared/ui/skip-link';
import { ThemeScript } from '@/shared/ui/theme-script';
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
    // The theme script adds the `dark` class before hydration.
    <html lang="en" className={`${fontVariables} h-full antialiased`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col bg-surface text-fg">
        <SkipLink />
        <MotionProvider>{children}</MotionProvider>
        {/* Vercel serves its script; anywhere else it would be a 404. */}
        {env.VERCEL && <SpeedInsights />}
      </body>
    </html>
  );
}
