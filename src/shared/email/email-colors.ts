/**
 * The light theme's colour tokens as hex. Email clients can't read CSS variables and most
 * can't read `oklch()`, so emails need literal colours. These are exact conversions of the
 * tokens in `app/globals.css` (checked by `email-colors.test.ts`): change a token there and
 * the test says which value to update here.
 */
export const EMAIL_COLORS = {
  surface: '#f8fbf9',
  'surface-raised': '#ffffff',
  'surface-2': '#f0f5f2',
  border: '#d9e0dd',
  fg: '#121e18',
  'muted-fg': '#5c6661',
  'brand-50': '#e9faf2',
  'brand-600': '#117555',
  'brand-700': '#015f43',
  'on-brand': '#ffffff',
  'accent-50': '#fff4e5',
  'accent-700': '#8c4a0c',
  'danger-50': '#fcebeb',
  'danger-700': '#ad3030',
} as const;

export type EmailColor = keyof typeof EMAIL_COLORS;
