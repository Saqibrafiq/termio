import { cn } from '@/shared/lib/cn';

/** The orange "now" line with its time, across a day column or list. */
export function NowMarker({
  time,
  label,
  className,
  style,
}: {
  time: string;
  /** Text before the time ("Now"); the grid shows the time alone. */
  label?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className={cn('pointer-events-none flex items-center gap-2', className)} style={style}>
      <span className="rounded-full bg-accent-400 px-2 py-0.5 text-sm font-medium text-on-accent tabular-nums">
        {label ? `${label} ${time}` : time}
      </span>
      <span aria-hidden className="h-0.5 flex-1 rounded-full bg-accent-400" />
    </div>
  );
}
