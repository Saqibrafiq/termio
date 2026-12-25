import { Check, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { PreviewTimes } from './preview-times';

const DAYS = [
  { weekday: 'Mon', day: 11, state: 'free' },
  { weekday: 'Tue', day: 12, state: 'selected' },
  { weekday: 'Wed', day: 13, state: 'closed' },
  { weekday: 'Thu', day: 14, state: 'free' },
  { weekday: 'Fri', day: 15, state: 'free' },
  { weekday: 'Sat', day: 16, state: 'closed' },
  { weekday: 'Sun', day: 17, state: 'closed' },
] as const;

const DAY_CLASSES = {
  free: 'border-border text-fg',
  selected: 'border-brand-600 bg-brand-600 text-on-brand',
  closed: 'border-transparent text-muted-fg',
};

const PROMISES = [
  'Pick a day, then a time',
  'Every time is checked again when you book',
  'Confirm in one step',
];

const arrowClasses =
  'grid size-8 shrink-0 place-items-center rounded-full border border-border max-[24rem]:hidden sm:size-9 [&_svg]:size-4';

/**
 * A picture of the slot picker in a browser window, drawn with our own styles so it follows the
 * theme. Not interactive: screen readers get one description instead of its parts.
 */
export function SlotPickerPreview() {
  return (
    <div className="mx-auto w-full max-w-249">
      <p className="sr-only">
        Preview of a doctor’s page: Dr. Lena Hoffmann, general practice in Erlangen, with her free
        times on Tuesday, 12 January.
      </p>
      <div
        aria-hidden
        className="rounded-xl shadow-raised md:bg-on-hero/60 md:p-2 dark:md:bg-on-hero/15"
      >
        <div className="overflow-hidden rounded-xl bg-surface-raised text-fg max-md:border max-md:border-border md:rounded-lg">
          <div className="relative flex h-12 items-center justify-center bg-surface-2 text-sm text-muted-fg">
            <span className="absolute left-5 flex gap-2">
              {[0, 1, 2].map((dot) => (
                <span key={dot} className="size-2.5 rounded-full bg-border" />
              ))}
            </span>
            <span className="rounded-full bg-surface-raised px-4 py-1">Termio</span>
          </div>
          <div className="grid gap-10 p-4 sm:p-6 lg:grid-cols-2 lg:p-12 lg:pt-10">
            <div className="grid content-start justify-items-start gap-3 max-lg:hidden">
              <Avatar name="Dr. Lena Hoffmann" size="lg" />
              <span className="mt-1 font-display text-3xl leading-tight">Dr. Lena Hoffmann</span>
              <span className="text-muted-fg">General practice · Erlangen</span>
              <span className="flex gap-2">
                <Badge>Statutory & private</Badge>
                <Badge>DE · EN · TR</Badge>
              </span>
              <span className="mt-3 grid gap-3 text-sm">
                {PROMISES.map((promise) => (
                  <span key={promise} className="flex items-center gap-2">
                    <Check strokeWidth={2} className="size-4 shrink-0 text-brand-700" />
                    {promise}
                  </span>
                ))}
              </span>
            </div>
            <div className="grid content-start gap-4">
              <span className="text-sm font-medium text-muted-fg">January 2027</span>
              <div className="flex items-center gap-1">
                <span className={arrowClasses}>
                  <ChevronLeft strokeWidth={2} />
                </span>
                <div className="grid min-w-0 flex-1 grid-cols-7 gap-0.5 sm:gap-1">
                  {DAYS.map((day) => (
                    <span
                      key={day.day}
                      className={cn(
                        'grid h-18 place-items-center content-center gap-0.5 rounded-full border',
                        DAY_CLASSES[day.state],
                      )}
                    >
                      <span className="text-xs max-sm:tracking-tight">{day.weekday}</span>
                      <span className="text-base leading-tight font-medium tabular-nums">
                        {day.day}
                      </span>
                      <span
                        className={cn(
                          'size-1 rounded-full bg-current',
                          day.state === 'closed' && 'invisible',
                          day.state === 'free' && 'text-brand-600',
                        )}
                      />
                    </span>
                  ))}
                </div>
                <span className={arrowClasses}>
                  <ChevronRight strokeWidth={2} />
                </span>
              </div>
              <span className="font-medium">Tuesday, 12 January</span>
              <PreviewTimes />
              <span className="flex items-center gap-1.5 text-xs text-muted-fg">
                <Clock strokeWidth={1.75} className="size-4" />
                Times shown in Berlin time
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
