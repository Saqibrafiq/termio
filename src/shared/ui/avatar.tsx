import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

const TITLES = new Set(['dr', 'dr.', 'prof', 'prof.']);

/** "Dr. Lena Hoffmann" → "LH", "Jonas Weber (Demo)" → "JW". */
export function getInitials(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 0 && !TITLES.has(word.toLowerCase()));
  const first = words.at(0)?.[0] ?? '';
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? '') : '';
  return `${first}${last}`.toLocaleUpperCase('de-DE');
}

const avatarVariants = cva(
  'inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-medium text-brand-700 select-none',
  {
    variants: {
      size: {
        sm: 'size-8 text-sm',
        md: 'size-12 text-lg',
        lg: 'size-18 font-display text-3xl font-normal',
      },
    },
    defaultVariants: { size: 'md' },
  },
);

export type AvatarProps = Omit<ComponentProps<'span'>, 'children'> &
  VariantProps<typeof avatarVariants> & {
    /** Full display name; the avatar shows its initials. Never a photo. */
    name: string;
  };

/**
 * Decorative: the name is shown or announced next to it. The initials come
 * from a CSS pseudo-element, not a text node, so they never count as visible
 * text of a labelled control (axe label-content-name-mismatch).
 */
export function Avatar({ className, size, name, ...props }: AvatarProps) {
  return (
    <span
      aria-hidden
      data-initials={getInitials(name)}
      className={cn(avatarVariants({ size }), 'before:content-[attr(data-initials)]', className)}
      {...props}
    />
  );
}
