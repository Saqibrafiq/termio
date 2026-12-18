import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Alert } from './alert';

const meta = {
  title: 'Design system/Alert',
  component: Alert,
  args: { tone: 'info', title: 'Alert title', children: 'Short supporting text.' },
  argTypes: {
    tone: { control: 'inline-radio', options: ['danger', 'warning', 'success', 'info'] },
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Matches design/Alert.png. */
export const AllTones: Story = {
  render: () => (
    <div className="grid max-w-lg gap-4">
      <Alert tone="danger" title="Alert title">
        Short supporting text.
      </Alert>
      <Alert tone="warning" title="Alert title">
        Short supporting text.
      </Alert>
      <Alert tone="success" title="Alert title">
        Short supporting text.
      </Alert>
      <Alert tone="info" title="Alert title">
        Short supporting text.
      </Alert>
    </div>
  ),
};

/** As used in the booking dialog when a slot was just booked by someone else. */
export const SlotTaken: Story = {
  args: {
    tone: 'warning',
    announce: 'assertive',
    title: 'That time was just booked by someone else',
    children: 'Sorry about that. These are the closest free times with Dr. Hoffmann.',
  },
};

/** As used for the booking form error summary. */
export const ErrorSummary: Story = {
  args: {
    tone: 'danger',
    announce: 'assertive',
    title: 'There are 2 problems',
    children:
      'Shorten the reason for visit to 140 characters, and confirm the cancellation policy.',
  },
};
