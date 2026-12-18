import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Card, CardDescription, CardTitle } from './card';
import { Skeleton } from './skeleton';

const meta = {
  title: 'Design system/Card',
  component: Card,
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Card className="max-w-md">
      <CardTitle>Good to know</CardTitle>
      <CardDescription className="mt-2">
        Reschedule or cancel online up to 24 hours before. Within 24 hours, call the practice.
      </CardDescription>
    </Card>
  ),
};

/** Matches the Skeleton design and the Doctor card · Loading design. */
export const Loading: Story = {
  render: () => (
    <Card className="grid max-w-sm gap-4" aria-busy="true">
      <span className="sr-only">Loading doctor</span>
      <div className="flex items-center gap-3">
        <Skeleton className="size-12 rounded-full" />
        <div className="grid flex-1 gap-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-3 w-2/3" />
      <Skeleton className="h-24 rounded-md" />
      <Skeleton className="h-10 rounded-md" />
    </Card>
  ),
};
