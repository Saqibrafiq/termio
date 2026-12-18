import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { SegmentedControl } from './segmented-control';
import { Tab, Tabs, TabsList, TabsPanel } from './tabs';

const meta = {
  title: 'Design system/Tabs',
  component: Tabs,
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

function AppointmentTabs() {
  return (
    <Tabs defaultValue="upcoming">
      <TabsList aria-label="Appointments">
        <Tab value="upcoming" count={3}>
          Upcoming
        </Tab>
        <Tab value="past" count={5}>
          Past
        </Tab>
        <Tab value="cancelled" count={0}>
          Cancelled
        </Tab>
      </TabsList>
      <TabsPanel value="upcoming">Upcoming appointments</TabsPanel>
      <TabsPanel value="past">Past appointments</TabsPanel>
      <TabsPanel value="cancelled">Cancelled appointments</TabsPanel>
    </Tabs>
  );
}

/** Matches the Tab design, as used on My appointments. Arrow keys move between tabs. */
export const Default: Story = { render: () => <AppointmentTabs /> };

export const WithoutCounts: Story = {
  render: () => (
    <Tabs defaultValue="today">
      <TabsList aria-label="Schedule">
        <Tab value="today">Today</Tab>
        <Tab value="week">Week</Tab>
        <Tab value="disabled" disabled>
          Month
        </Tab>
      </TabsList>
      <TabsPanel value="today">Today’s appointments</TabsPanel>
      <TabsPanel value="week">This week</TabsPanel>
    </Tabs>
  ),
};

const SORT_OPTIONS = [
  { value: 'next-available', label: 'Next available' },
  { value: 'name', label: 'Name' },
] as const;

/** Matches the Segmented control design (sort order on Doctor search). */
export const Segmented: Story = {
  render: () => (
    <SegmentedControl label="Sort by" options={SORT_OPTIONS} defaultValue="next-available" />
  ),
};

export const Dark: Story = {
  globals: { theme: 'dark' },
  render: () => (
    <div className="grid gap-6">
      <AppointmentTabs />
      <SegmentedControl label="Sort by" options={SORT_OPTIONS} defaultValue="next-available" />
    </div>
  ),
};

export const Mobile: Story = { ...Default, globals: { viewport: { value: 'mobile1' } } };
