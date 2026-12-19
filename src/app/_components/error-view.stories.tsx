import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ErrorView } from './error-view';

const errorWithReference = Object.assign(new Error('Failed to load'), { digest: '7F3A21C9' });

const meta = {
  title: 'Pages/Error',
  component: ErrorView,
  parameters: { layout: 'fullscreen' },
  args: { error: errorWithReference, onRetry: () => {} },
} satisfies Meta<typeof ErrorView>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Matches Error · Desktop 1440. */
export const Default: Story = {};

export const WithoutReference: Story = { args: { error: 'Something failed' } };

export const Dark: Story = { globals: { theme: 'dark' } };

/** Matches Error · Mobile 390. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile1' } } };
