import { THEME_INIT_SCRIPT } from '@/shared/lib/theme';

/** Put in <head>: applies the stored theme before the first paint (no flash). */
export function ThemeScript() {
  // The script is a constant from our own code, not user input, and must run before hydration.
  return <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />;
}
