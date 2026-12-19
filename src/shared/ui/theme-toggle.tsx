'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import {
  THEME_STORAGE_KEY,
  nextThemePreference,
  parseThemePreference,
  resolveTheme,
  type ThemePreference,
} from '@/shared/lib/theme';
import { IconButton, type IconButtonProps } from './icon-button';

const THEME_CHANGE_EVENT = 'termio-theme-change';

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

const THEME_ICONS: Record<ThemePreference, typeof Sun> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
};

function subscribe(onChange: () => void) {
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function readStoredPreference(): ThemePreference {
  try {
    return parseThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'system';
  }
}

function storePreference(preference: ThemePreference) {
  try {
    if (preference === 'system') window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage can be blocked (private mode); the theme still changes for this page.
  }
}

/** Cycles the theme: system → light → dark. The choice is remembered on this device. */
export function ThemeToggle({
  className,
  variant,
}: {
  className?: string;
  variant?: IconButtonProps['variant'];
}) {
  const preference = useSyncExternalStore<ThemePreference>(
    subscribe,
    readStoredPreference,
    () => 'system',
  );
  const next = nextThemePreference(preference);
  const Icon = THEME_ICONS[preference];

  function handleClick() {
    storePreference(next);
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle(
      'dark',
      resolveTheme(next, systemPrefersDark) === 'dark',
    );
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }

  return (
    <IconButton
      className={className}
      variant={variant}
      label={`Theme: ${THEME_LABELS[preference]}. Switch to ${THEME_LABELS[next].toLowerCase()}`}
      icon={<Icon strokeWidth={1.75} />}
      onClick={handleClick}
    />
  );
}
