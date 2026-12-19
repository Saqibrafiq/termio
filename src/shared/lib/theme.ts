export type ThemePreference = 'system' | 'light' | 'dark';
export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'termio-theme';

const THEME_ORDER: readonly ThemePreference[] = ['system', 'light', 'dark'];

/** Reads a stored value; anything unknown (or nothing stored) means "follow the system". */
export function parseThemePreference(value: unknown): ThemePreference {
  return value === 'light' || value === 'dark' ? value : 'system';
}

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light';
  return preference;
}

/** The toggle cycles system → light → dark → system. */
export function nextThemePreference(preference: ThemePreference): ThemePreference {
  const index = THEME_ORDER.indexOf(preference);
  return THEME_ORDER[(index + 1) % THEME_ORDER.length] ?? 'system';
}

/**
 * Runs in <head> before the page paints, so the stored theme applies without a flash.
 * It also follows system changes while the preference is "system", and changes made in
 * other tabs. Kept as a plain string: it runs before any JavaScript bundle loads.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)},m=window.matchMedia('(prefers-color-scheme: dark)');function a(){var p=localStorage.getItem(k);document.documentElement.classList.toggle('dark',p==='dark'||(p!=='light'&&m.matches));}a();m.addEventListener('change',a);window.addEventListener('storage',function(e){if(e.key===k)a();});}catch(e){}})();`;
