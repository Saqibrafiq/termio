import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from './button';
import { Sheet, SheetClose, SheetContent, SheetFooterActions, SheetTrigger } from './sheet';
import { TextareaField } from './textarea-field';

const meta = {
  title: 'Design system/Sheet',
  component: Sheet,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Sheet>;

export default meta;
type Story = StoryObj<typeof meta>;

function AppointmentSheet() {
  return (
    <Sheet defaultOpen>
      <SheetTrigger render={<Button variant="secondary" />}>Open sheet</SheetTrigger>
      <SheetContent
        title="Cancel with reason"
        description="Jonas Weber (Demo) · Tue 12 Jan, 10:20"
        footer={
          <SheetFooterActions>
            <SheetClose render={<Button variant="secondary" size="lg" />}>Cancel</SheetClose>
            <Button size="lg">Save</Button>
          </SheetFooterActions>
        }
      >
        <TextareaField
          label="Reason"
          hint="The patient sees this in their cancellation email."
          maxLength={140}
        />
      </SheetContent>
    </Sheet>
  );
}

/** Matches the Side sheet design: slides in from the right; Escape or the × closes it. */
export const Default: Story = { render: () => <AppointmentSheet /> };

export const Dark: Story = { ...Default, globals: { theme: 'dark' } };

/** On phones the sheet comes up from the bottom and can be swiped down to close. */
export const Mobile: Story = { ...Default, globals: { viewport: { value: 'mobile1' } } };
