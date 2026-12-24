/** "5/9" in a ring that fills with visits done. The text next to it carries the meaning. */
export function ProgressRing({
  done,
  total,
  size = 'lg',
}: {
  done: number;
  total: number;
  size?: 'md' | 'lg';
}) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const share = total === 0 ? 0 : done / total;
  return (
    <div
      aria-hidden
      className={size === 'lg' ? 'relative size-44 shrink-0' : 'relative size-24 shrink-0'}
    >
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="8"
          className="stroke-on-hero/15"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - share)}
          className="stroke-accent-400"
        />
      </svg>
      <span className="absolute inset-0 grid place-content-center justify-items-center text-on-hero">
        <span
          className={size === 'lg' ? 'font-display text-4xl leading-none' : 'text-lg font-medium'}
        >
          {done}/{total}
        </span>
        {size === 'lg' && <span className="text-sm text-on-hero/85">visits done</span>}
      </span>
    </div>
  );
}
