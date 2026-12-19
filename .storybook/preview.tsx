import { withThemeByClassName } from '@storybook/addon-themes';
import type { Preview } from '@storybook/nextjs-vite';
import { fontVariables } from '../src/shared/ui/fonts';
import { MotionProvider } from '../src/shared/ui/motion/motion-provider';
import '../src/app/globals.css';

// Same as the app's root layout: fonts on <html>, so portalled dialogs, sheets and toasts get them too.
document.documentElement.classList.add(...fontVariables.split(' '), 'antialiased');

const preview: Preview = {
  parameters: {
    layout: 'padded',
    controls: { expanded: true },
    a11y: { test: 'error' },
    backgrounds: { disable: true },
  },
  decorators: [
    withThemeByClassName({
      themes: { light: '', dark: 'dark' },
      defaultTheme: 'light',
      parentSelector: 'html',
    }),
    (Story) => (
      <MotionProvider>
        <div className="bg-surface p-6 font-sans text-fg">
          <Story />
        </div>
      </MotionProvider>
    ),
  ],
};

export default preview;
