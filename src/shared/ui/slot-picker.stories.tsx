import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import type { SlotPickerDay } from '@/shared/lib/picker-week';
import { SlotPicker, type SlotPickerProps } from './slot-picker';

/** Monday 11 to Sunday 17 January 2027; times in Berlin (UTC+1 in winter). */
function buildWeek(takenEvery: number): SlotPickerDay[] {
  const hoursByDay = [
    [8, 9, 10, 11, 14, 15],
    [8, 9, 10, 11, 14, 15, 16, 17],
    [],
    [8, 9, 10, 11, 14, 15, 16, 17, 18],
    [8, 9, 10, 11, 12],
    [],
    [],
  ];
  return hoursByDay.map((hours, dayIndex) => {
    const date = `2027-01-${String(11 + dayIndex).padStart(2, '0')}`;
    let count = 0;
    return {
      date,
      slots: hours.flatMap((hour) =>
        [0, 20, 40].map((minute) => {
          count += 1;
          const start = new Date(Date.UTC(2027, 0, 11 + dayIndex, hour - 1, minute));
          const end = new Date(start.getTime() + 20 * 60_000);
          return {
            start: start.toISOString().replace('.000Z', 'Z'),
            end: end.toISOString().replace('.000Z', 'Z'),
            isTaken: takenEvery > 0 && count % takenEvery !== 0,
          };
        }),
      ),
    };
  });
}

function InteractiveSlotPicker(props: SlotPickerProps) {
  const [date, setDate] = useState(props.selectedDate);
  const [slot, setSlot] = useState(props.selectedSlot);
  return (
    <SlotPicker
      {...props}
      selectedDate={date}
      selectedSlot={slot}
      onDateChange={(value) => {
        setDate(value);
        setSlot(null);
      }}
      onSlotChange={setSlot}
    />
  );
}

const meta = {
  title: 'Design system/SlotPicker',
  component: SlotPicker,
  parameters: { layout: 'centered' },
  args: {
    days: buildWeek(3),
    weekStart: '2027-01-11',
    timeZone: 'Europe/Berlin',
    selectedDate: '2027-01-12',
    selectedSlot: null,
    onDateChange: () => {},
    onSlotChange: () => {},
    onPreviousWeek: () => {},
    onNextWeek: () => {},
    canGoBack: true,
    canGoForward: true,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(30rem,calc(100vw-2rem))] rounded-lg border border-border bg-surface-raised p-5">
        <Story />
      </div>
    ),
  ],
  render: (args) => <InteractiveSlotPicker {...args} />,
} satisfies Meta<typeof SlotPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Days with free times have a dot; the selected time's fill slides between chips. */
export const Default: Story = {};

export const TimeSelected: Story = { args: { selectedSlot: '2027-01-12T09:20:00Z' } };

/** Most times taken: they stay visible but muted, and the arrow keys skip them. */
export const MostlyBooked: Story = { args: { days: buildWeek(5) } };

export const NoSlotsThisWeek: Story = {
  args: {
    days: buildWeek(0).map((day) => ({ ...day, slots: [] })),
    selectedDate: null,
  },
};

export const Loading: Story = { args: { status: 'loading' } };

export const LoadingFailed: Story = { args: { status: 'error', onRetry: () => {} } };

export const Dark: Story = { globals: { theme: 'dark' } };

export const Mobile: Story = { globals: { viewport: { value: 'mobile1' } } };
