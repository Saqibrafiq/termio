import Link from 'next/link';
import { cn } from '@/shared/lib/cn';
import { buttonVariants } from '@/shared/ui/button';
import type { BookingTitle } from './booking-form';

export type BookingNoticeProps = {
  title: string;
  message: string;
  action: { href: string; label: string };
};

/** Shown instead of the form when this visitor can't book this time (signed out, a doctor, no time chosen). */
export function BookingNotice({
  title,
  message,
  action,
  Title,
  className,
}: BookingNoticeProps & { Title: BookingTitle; className?: string }) {
  return (
    <div className={cn('grid gap-6', className)}>
      <div className="grid gap-2">
        <Title className="pr-10">{title}</Title>
        <p className="text-muted-fg">{message}</p>
      </div>
      <Link href={action.href} className={cn(buttonVariants({ size: 'lg' }), 'sm:w-fit')}>
        {action.label}
      </Link>
    </div>
  );
}
