import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Search } from 'lucide-react';
import { Input } from './input';
import { Select } from './select';

const meta = {
  title: 'Design system/Input',
  component: Input,
  args: { placeholder: 'Search by name', 'aria-label': 'Search by name', icon: Search },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Focused: Story = { args: { autoFocus: true } };

/** Matches the Input and Select designs: default, error and disabled (focus: see Focused). Hover with the mouse. */
export const AllStates: Story = {
  render: () => (
    <div className="grid max-w-3xl grid-cols-2 gap-x-8 gap-y-6">
      <Input icon={Search} placeholder="Search by name" aria-label="Default" />
      <Input icon={Search} placeholder="Search by name" aria-label="Invalid" isInvalid />
      <Input icon={Search} placeholder="Search by name" aria-label="Disabled" disabled />
      <Select aria-label="Specialty" defaultValue="">
        <option value="">All specialties</option>
        <option value="dermatology">Dermatology</option>
        <option value="general-practice">General practice</option>
      </Select>
      <Select aria-label="Specialty, disabled" disabled>
        <option>All specialties</option>
      </Select>
      <Select aria-label="Specialty, invalid" isInvalid>
        <option>All specialties</option>
      </Select>
      <Input placeholder="No icon" aria-label="No icon" />
    </div>
  ),
};

export const WithLabel: Story = {
  render: () => (
    <div className="grid max-w-sm gap-2">
      <label htmlFor="doctor-name" className="font-semibold">
        Doctor name
      </label>
      <Input id="doctor-name" icon={Search} placeholder="Search by name" />
    </div>
  ),
};

export const Dark: Story = { ...AllStates, globals: { theme: 'dark' } };

export const Mobile: Story = { ...AllStates, globals: { viewport: { value: 'mobile1' } } };
