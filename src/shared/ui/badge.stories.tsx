import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Check } from 'lucide-react';
import { Badge } from './badge';

const meta = {
  title: 'Design system/Badge',
  component: Badge,
  args: { children: 'Badge', tone: 'neutral' },
  argTypes: {
    tone: { control: 'inline-radio', options: ['neutral', 'brand', 'warning', 'danger'] },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Matches the Badge design, plus the uses seen in the screens. */
export const AllTones: Story = {
  render: () => (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-6">
        <Badge>Badge</Badge>
        <Badge tone="brand">Badge</Badge>
        <Badge tone="warning">Badge</Badge>
        <Badge tone="danger">Badge</Badge>
      </div>
      <div className="flex flex-wrap gap-3">
        <Badge tone="brand">
          <Check aria-hidden /> Confirmed
        </Badge>
        <Badge tone="warning">Tomorrow</Badge>
        <Badge tone="danger">Taken</Badge>
        <Badge>In person</Badge>
      </div>
    </div>
  ),
};
