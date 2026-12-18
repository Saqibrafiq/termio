import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Checkbox } from './checkbox';
import { Switch } from './switch';

const meta = {
  title: 'Design system/Checkbox',
  component: Checkbox,
  args: { label: 'Checkbox label' },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Matches the Checkbox and Switch designs. Tab to a checkbox to see the focus ring. */
export const AllStates: Story = {
  render: () => (
    <div className="grid gap-8">
      <div className="grid grid-cols-[repeat(3,max-content)] gap-x-12 gap-y-6">
        <Checkbox label="Checkbox label" />
        <Checkbox label="Checkbox label" />
        <Checkbox label="Checkbox label" disabled />
        <Checkbox label="Checkbox label" defaultChecked />
        <Checkbox label="Checkbox label" defaultChecked />
        <Checkbox label="Checkbox label" defaultChecked disabled />
      </div>
      <div className="flex gap-12">
        <Switch label="Available this week" />
        <Switch label="Available this week" defaultChecked />
        <Switch label="Available this week" disabled />
      </div>
    </div>
  ),
};

/** As used in the booking form. */
export const CancellationPolicy: Story = {
  args: {
    label: 'I understand I can cancel or reschedule up to 24 hours before the appointment.',
    className: 'max-w-md items-start [&>span:first-child]:mt-1',
  },
};

export const Dark: Story = { ...AllStates, globals: { theme: 'dark' } };

export const Mobile: Story = { ...CancellationPolicy, globals: { viewport: { value: 'mobile1' } } };
