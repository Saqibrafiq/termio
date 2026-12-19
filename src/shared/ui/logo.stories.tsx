import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Logo } from './logo';

const meta = {
  title: 'Design system/Logo',
  component: Logo,
  args: { variant: 'default' },
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OnHero: Story = {
  args: { variant: 'on-hero' },
  decorators: [
    (Story) => (
      <div className="rounded-xl bg-hero p-8">
        <Story />
      </div>
    ),
  ],
};
