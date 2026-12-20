import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { Calendar, type CalendarProps } from './calendar';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { Button } from './button';

const meta = {
  title: 'Design system/Calendar',
  component: Calendar,
  args: {
    label: 'Available on',
    value: null,
    onValueChange: () => {},
    today: '2027-01-12',
    min: '2027-01-12',
    max: '2027-03-13',
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

function ControlledCalendar(props: CalendarProps) {
  const [value, setValue] = useState(props.value);
  return <Calendar {...props} value={value} onValueChange={setValue} />;
}

/** Today has a ring, earlier days are muted and can't be chosen. Arrow keys move the focus. */
export const Default: Story = { render: (args) => <ControlledCalendar {...args} /> };

/** A chosen day is filled, as in the time-off date picker design. */
export const Selected: Story = {
  args: { value: '2027-01-28' },
  render: (args) => <ControlledCalendar {...args} />,
};

/** The last month of the range: the next-month arrow is disabled. */
export const LastMonth: Story = {
  args: { value: '2027-03-10' },
  render: (args) => <ControlledCalendar {...args} />,
};

/** In a popover, as the search's date filter uses it. */
export const InPopover: Story = {
  render: (args) => (
    <Popover defaultOpen>
      <PopoverTrigger render={<Button variant="secondary" />}>Choose a date</PopoverTrigger>
      <PopoverContent aria-label="Choose a date" className="w-88">
        <ControlledCalendar {...args} />
      </PopoverContent>
    </Popover>
  ),
};
