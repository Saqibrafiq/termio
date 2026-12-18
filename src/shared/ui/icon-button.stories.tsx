import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ChevronLeft, Moon, X } from 'lucide-react';
import { IconButton } from './icon-button';

const meta = {
  title: 'Design system/IconButton',
  component: IconButton,
  args: { label: 'Previous week', icon: <ChevronLeft />, variant: 'outline' },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Matches the Icon button design. */
export const AllStates: Story = {
  render: () => (
    <div className="flex items-center gap-8">
      <IconButton label="Previous week" icon={<ChevronLeft />} />
      <IconButton label="Previous week" icon={<ChevronLeft />} disabled />
      <IconButton label="Previous week" icon={<ChevronLeft />} variant="ghost" />
      <IconButton label="Previous week" icon={<ChevronLeft />} variant="ghost" disabled />
      <IconButton label="Switch to dark theme" icon={<Moon />} />
      <IconButton label="Close" icon={<X />} variant="ghost" />
    </div>
  ),
};
