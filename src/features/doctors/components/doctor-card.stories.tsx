import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Temporal } from 'temporal-polyfill';
import type { DoctorSearchResult } from '../lib/rank-doctors';
import { DoctorCard } from './doctor-card';
import { DoctorCardSkeleton } from './doctor-card-skeleton';

function berlin(dateTime: string) {
  return Temporal.PlainDateTime.from(dateTime).toZonedDateTime('Europe/Berlin').toInstant();
}

const lenaHoffmann: DoctorSearchResult = {
  id: 'lena-hoffmann',
  slug: 'lena-hoffmann',
  displayName: 'Dr. Lena Hoffmann',
  specialty: { slug: 'general-practice', name: 'General practice' },
  street: 'Hauptstraße 41',
  city: 'Erlangen',
  languages: ['de', 'en', 'tr'],
  insurance: ['statutory', 'private'],
  timeZone: 'Europe/Berlin',
  nextFreeDay: {
    date: '2027-01-12',
    slots: ['10:20', '11:00', '14:40', '15:00', '15:20', '15:40', '16:00'].map((time) => ({
      start: berlin(`2027-01-12T${time}`),
    })),
  },
};

const meta = {
  title: 'Doctors/DoctorCard',
  component: DoctorCard,
  args: { doctor: lenaHoffmann },
  decorators: [
    (Story) => (
      <div className="max-w-96">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DoctorCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Matches the Doctor card design: next free day, three times and "+4 more". */
export const Default: Story = {};

export const FewTimes: Story = {
  args: {
    doctor: {
      ...lenaHoffmann,
      nextFreeDay: { date: '2027-01-12', slots: [{ start: berlin('2027-01-12T16:40') }] },
    },
  },
};

export const FullyBooked: Story = {
  args: { doctor: { ...lenaHoffmann, nextFreeDay: null } },
};

export const Loading: Story = { render: () => <DoctorCardSkeleton /> };

export const Dark: Story = { globals: { theme: 'dark' } };

export const Mobile: Story = { globals: { viewport: { value: 'mobile1' } } };
