import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { TriangleAlert } from 'lucide-react';
import { Avatar } from './avatar';
import { Button } from './button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogIcon,
  DialogTitle,
  DialogTrigger,
} from './dialog';

const meta = {
  title: 'Design system/Dialog',
  component: Dialog,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Matches the Dialog design. Escape, the × button or a click outside closes it. */
export const Default: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="secondary" />}>Open dialog</DialogTrigger>
      <DialogContent hasCloseButton>
        <DialogHeader>
          <DialogTitle>Dialog title</DialogTitle>
          <DialogDescription>
            Short supporting text that explains what happens next.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" size="lg" />}>Cancel</DialogClose>
          <Button size="lg">Confirm</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

function CancelAppointmentDialog() {
  return (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button variant="secondary" />}>Cancel appointment</DialogTrigger>
      <DialogContent>
        <DialogIcon tone="danger">
          <TriangleAlert strokeWidth={1.75} />
        </DialogIcon>
        <DialogHeader className="pr-0">
          <DialogTitle>Cancel this appointment?</DialogTitle>
          <DialogDescription>
            The time goes back to other patients straight away. This can’t be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-4 rounded-md bg-surface-2 p-4">
          <Avatar name="Dr. Paul Neumann" />
          <div>
            <p className="font-semibold">Thursday, 14 January · 09:40</p>
            <p className="text-sm text-muted-fg">Dr. Paul Neumann · Ophthalmology</p>
          </div>
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" size="lg" />}>
            Keep appointment
          </DialogClose>
          <Button variant="danger" size="lg">
            Cancel appointment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Matches My appointments · Cancel dialog. */
export const CancelAppointment: Story = { render: () => <CancelAppointmentDialog /> };

export const Dark: Story = { ...CancelAppointment, globals: { theme: 'dark' } };

/** Matches My appointments · Cancel sheet · Mobile: docked to the bottom, main action on top. */
export const Mobile: Story = { ...CancelAppointment, globals: { viewport: { value: 'mobile1' } } };
