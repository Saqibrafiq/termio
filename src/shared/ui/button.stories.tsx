import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ArrowRight, CalendarPlus } from 'lucide-react';
import { Button } from './button';

const meta = {
  title: 'Design system/Button',
  component: Button,
  args: { children: 'Button', variant: 'primary', size: 'md' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const VARIANTS = ['primary', 'secondary', 'ghost', 'danger'] as const;

/** Matches design/Button.png: every variant in default, disabled, loading and each size. Hover and press with the mouse. */
export const AllStates: Story = {
  render: () => (
    <div className="grid grid-cols-[auto_repeat(6,max-content)] items-center gap-x-8 gap-y-6 text-sm">
      <span />
      {['Default', 'Disabled', 'Loading', 'Small', 'Large', 'With icon'].map((label) => (
        <span key={label} className="text-muted-fg">
          {label}
        </span>
      ))}
      {VARIANTS.map((variant) => (
        <div key={variant} className="contents">
          <span className="text-muted-fg capitalize">{variant}</span>
          <Button variant={variant}>Button</Button>
          <Button variant={variant} disabled>
            Button
          </Button>
          <Button variant={variant} isLoading>
            Button
          </Button>
          <Button variant={variant} size="sm">
            Button
          </Button>
          <Button variant={variant} size="lg">
            Button
          </Button>
          <Button variant={variant}>
            <CalendarPlus aria-hidden />
            Add to calendar
          </Button>
        </div>
      ))}
    </div>
  ),
};

export const Focused: Story = {
  args: { children: 'Continue with Tue 12 Jan, 10:20', autoFocus: true },
  render: (args) => (
    <Button {...args}>
      {args.children}
      <ArrowRight aria-hidden />
    </Button>
  ),
};

export const Mobile: Story = {
  globals: { viewport: { value: 'mobile1' } },
  render: () => (
    <div className="grid max-w-sm gap-3">
      <Button size="lg">Book Tue 12 Jan, 10:40</Button>
      <Button size="lg" variant="secondary">
        Cancel
      </Button>
    </div>
  ),
};
