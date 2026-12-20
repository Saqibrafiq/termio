import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { AppointmentListItem } from '../lib/patient-appointments';
import { AppointmentCard } from './appointment-card';
import { AppointmentListsSkeleton } from './appointment-lists-skeleton';
import { AppointmentsEmptyState } from './appointments-empty-state';

const paulNeumann: AppointmentListItem = {
  id: '00000000-0000-4000-8000-0000000000a2',
  start: '2027-01-14T08:40:00Z',
  end: '2027-01-14T09:00:00Z',
  status: 'booked',
  version: 1,
  doctor: {
    id: '00000000-0000-4000-8000-000000000003',
    slug: 'paul-neumann',
    displayName: 'Dr. Paul Neumann',
    specialtyName: 'Ophthalmology',
    address: 'Rosenheimer Straße 88, 81669 Munich',
    city: 'Munich',
    practicePhone: '089 555 0188',
    timeZone: 'Europe/Berlin',
  },
  tab: 'upcoming',
  date: '2027-01-14',
  relativeDay: 'In 3 days',
  canChange: true,
  isThisWeek: true,
};

const meta = {
  title: 'Appointments/AppointmentCard',
  component: AppointmentCard,
  args: { item: paulNeumann, onCancel: () => {}, onReschedule: () => {} },
  decorators: [
    (Story) => (
      <div className="max-w-196">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AppointmentCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Upcoming: Story = {};

export const WithinTwentyFourHours: Story = {
  args: {
    item: {
      ...paulNeumann,
      start: '2027-01-12T09:20:00Z',
      end: '2027-01-12T09:40:00Z',
      date: '2027-01-12',
      relativeDay: 'Tomorrow',
      canChange: false,
    },
  },
};

export const Later: Story = {
  args: { item: { ...paulNeumann, date: '2027-01-25', relativeDay: null, isThisWeek: false } },
};

export const Past: Story = {
  args: { item: { ...paulNeumann, tab: 'past', relativeDay: null, canChange: false } },
};

export const Cancelled: Story = {
  args: {
    item: {
      ...paulNeumann,
      status: 'cancelled',
      tab: 'cancelled',
      relativeDay: null,
      canChange: false,
    },
  },
};

export const Empty: Story = {
  render: () => <AppointmentsEmptyState tab="upcoming" />,
};

export const Loading: Story = {
  render: () => <AppointmentListsSkeleton />,
};

export const Mobile: Story = {
  globals: { viewport: { value: 'mobile1' } },
};

export const Dark: Story = {
  globals: { theme: 'dark' },
};
