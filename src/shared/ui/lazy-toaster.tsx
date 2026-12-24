'use client';

import dynamic from 'next/dynamic';
import type { ToasterProps } from './toaster';

const Toaster = dynamic(() => import('./toaster').then((module) => module.Toaster), { ssr: false });

/** The Toaster for layouts. It loads after hydration: toasts only ever answer an action. */
export function LazyToaster(props: ToasterProps) {
  return <Toaster {...props} />;
}
