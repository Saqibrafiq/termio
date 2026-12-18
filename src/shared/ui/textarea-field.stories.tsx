import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { TextareaField } from './textarea-field';

const LONG_REASON =
  'I would like to talk about the results from my last visit and also ask about the travel vaccinations I need before my trip in March, plus a repeat.';

const meta = {
  title: 'Design system/TextareaField',
  component: TextareaField,
  args: {
    label: 'Reason for visit (optional)',
    placeholder: 'e.g. Annual check-up, vaccination, follow-up',
    hint: 'Please don’t enter health information.',
    maxLength: 140,
  },
} satisfies Meta<typeof TextareaField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Focused: Story = { args: { autoFocus: true } };

export const Filled: Story = { args: { defaultValue: 'Follow-up appointment' } };

/** Over the limit: the counter turns red and the error replaces the hint. */
export const OverLimit: Story = {
  args: { defaultValue: LONG_REASON, error: 'Please shorten this to 140 characters.' },
};

/** Matches the Textarea design. */
export const AllStates: Story = {
  render: (args) => (
    <div className="grid max-w-4xl grid-cols-2 gap-x-8 gap-y-10">
      <TextareaField {...args} />
      <TextareaField {...args} />
      <TextareaField {...args} defaultValue="Follow-up appointment" />
      <TextareaField
        {...args}
        defaultValue={LONG_REASON}
        error="Please shorten this to 140 characters."
      />
    </div>
  ),
};

export const Dark: Story = { ...AllStates, globals: { theme: 'dark' } };

export const Mobile: Story = { ...OverLimit, globals: { viewport: { value: 'mobile1' } } };
