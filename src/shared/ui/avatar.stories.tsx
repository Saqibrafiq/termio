import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Avatar } from './avatar';

const meta = {
  title: 'Design system/Avatar',
  component: Avatar,
  args: { name: 'Dr. Lena Hoffmann', size: 'md' },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Matches design/Avatar.png: 32, 48 and 72 px; the large one uses the display serif. */
export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-12">
      <Avatar name="Dr. Lena Hoffmann" size="sm" />
      <Avatar name="Dr. Lena Hoffmann" size="md" />
      <Avatar name="Dr. Lena Hoffmann" size="lg" />
    </div>
  ),
};

export const WithName: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Avatar name="Jonas Weber (Demo)" size="sm" />
      <span className="text-sm font-medium">Jonas Weber (Demo)</span>
    </div>
  ),
};
