'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/shared/lib/cn';

const COLUMNS = 5;
const TIMES = [
  { label: '08:40', isTaken: true },
  { label: '09:00', isTaken: false },
  { label: '09:20', isTaken: false },
  { label: '10:00', isTaken: true },
  { label: '10:20', isTaken: false },
  { label: '10:40', isTaken: false },
  { label: '11:20', isTaken: false },
  { label: '14:00', isTaken: false },
  { label: '14:20', isTaken: true },
  { label: '15:40', isTaken: false },
];

/** Where the selection goes, ending on 10:20 as in the design. Under five seconds (WCAG 2.2.2). */
const STEPS = ['09:00', '10:40', '14:00', '10:20'];
const STEP_MILLISECONDS = 1100;

const chipClasses =
  'grid h-10 place-items-center rounded-full text-sm font-medium tabular-nums sm:text-base';

/**
 * The preview's times. Once they are on screen the selected pill visits a few of them, like the
 * real slot picker, then rests. With reduced motion it stays where it ends.
 */
export function PreviewTimes() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState('10:20');

  useEffect(() => {
    const container = containerRef.current;
    if (!container || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let step = 0;
    function showNextStep() {
      const next = STEPS[step];
      if (next === undefined) {
        clearInterval(timer);
        observer.disconnect();
        return;
      }
      setSelected(next);
      step += 1;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearInterval(timer);
        if (entry?.isIntersecting) timer = setInterval(showNextStep, STEP_MILLISECONDS);
      },
      { threshold: 1 },
    );
    observer.observe(container);
    return () => {
      clearInterval(timer);
      observer.disconnect();
    };
  }, []);

  const index = TIMES.findIndex((time) => time.label === selected);

  return (
    <div ref={containerRef} className="relative grid grid-cols-5 gap-2">
      {TIMES.map((time) => (
        <span
          key={time.label}
          className={cn(
            chipClasses,
            time.isTaken ? 'bg-surface-2 text-muted-fg' : 'bg-brand-50 text-brand-700',
          )}
        >
          {time.label}
        </span>
      ))}
      <span
        className={cn(
          chipClasses,
          'absolute top-0 left-0 w-[calc((100%-4*--spacing(2))/5)] bg-brand-600 text-on-brand',
          'transition-transform duration-(--duration-slow) ease-(--ease-out)',
        )}
        style={{
          transform: `translate(calc(${index % COLUMNS} * (100% + var(--spacing) * 2)), calc(${Math.floor(index / COLUMNS)} * (100% + var(--spacing) * 2)))`,
        }}
      >
        {selected}
      </span>
    </div>
  );
}
