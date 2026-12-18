import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useEffect } from 'react';
import { Button } from './button';
import { Toaster, toast } from './toaster';

function showMoved() {
  toast.success('Appointment moved to Fri 15 Jan, 09:00', {
    action: { label: 'Undo', onClick: () => toast.info('Move undone') },
  });
}

function ToastDemo({ showOnMount }: { showOnMount: boolean }) {
  useEffect(() => {
    if (!showOnMount) return;
    showMoved();
    toast.info('Appointment moved to Fri 15 Jan, 09:00', {
      action: { label: 'Undo', onClick: () => {} },
    });
  }, [showOnMount]);

  return (
    <div className="flex flex-wrap gap-3">
      <Button onClick={showMoved}>Success with Undo</Button>
      <Button variant="secondary" onClick={() => toast.info('Times are shown in Berlin time')}>
        Info
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast.error('Couldn’t cancel. The appointment is back in your list.')}
      >
        Error
      </Button>
      <Toaster />
    </div>
  );
}

const meta = {
  title: 'Design system/Toast',
  component: ToastDemo,
  args: { showOnMount: true },
} satisfies Meta<typeof ToastDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Matches the Toast design: success and info, each with Undo and a close button. */
export const Default: Story = {};

export const Dark: Story = { globals: { theme: 'dark' } };

export const Mobile: Story = { globals: { viewport: { value: 'mobile1' } } };
