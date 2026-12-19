import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ChevronDown, LogOut, Settings } from 'lucide-react';
import { Badge } from './badge';
import { buttonVariants } from './button';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuHeader,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from './menu';

const meta = {
  title: 'Design system/Menu',
  parameters: { layout: 'centered' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function AccountMenu({ defaultOpen = false }: { defaultOpen?: boolean }) {
  return (
    <Menu defaultOpen={defaultOpen}>
      <MenuTrigger className={buttonVariants({ variant: 'secondary' })}>
        Jonas Weber (Demo)
        <ChevronDown aria-hidden />
      </MenuTrigger>
      <MenuContent>
        <MenuHeader>
          <span className="font-medium">Jonas Weber (Demo)</span>
          <Badge tone="brand" className="justify-self-start">
            Patient
          </Badge>
        </MenuHeader>
        <MenuSeparator />
        <MenuItem>
          <Settings aria-hidden />
          Settings
        </MenuItem>
        <MenuItem disabled>Disabled item</MenuItem>
        <MenuItem>
          <LogOut aria-hidden />
          Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

export const Closed: Story = { render: () => <AccountMenu /> };

export const Open: Story = {
  render: () => (
    <div className="h-72">
      <AccountMenu defaultOpen />
    </div>
  ),
};

/** Several choices: checkbox items keep the menu open (the Language filter). */
export const CheckboxChoices: Story = {
  render: () => (
    <div className="h-56">
      <Menu defaultOpen>
        <MenuTrigger className={buttonVariants({ variant: 'secondary' })}>Language</MenuTrigger>
        <MenuContent align="start">
          <MenuCheckboxItem defaultChecked>German</MenuCheckboxItem>
          <MenuCheckboxItem defaultChecked>English</MenuCheckboxItem>
          <MenuCheckboxItem>Turkish</MenuCheckboxItem>
          <MenuCheckboxItem>Polish</MenuCheckboxItem>
        </MenuContent>
      </Menu>
    </div>
  ),
};

/** One choice: radio items close the menu once picked (the City filter). */
export const RadioChoices: Story = {
  render: () => (
    <div className="h-56">
      <Menu defaultOpen>
        <MenuTrigger className={buttonVariants({ variant: 'secondary' })}>City</MenuTrigger>
        <MenuContent align="start">
          <MenuRadioGroup defaultValue="Erlangen">
            <MenuRadioItem value="all">All cities</MenuRadioItem>
            <MenuRadioItem value="Erlangen">Erlangen</MenuRadioItem>
            <MenuRadioItem value="Nuremberg">Nuremberg</MenuRadioItem>
            <MenuRadioItem value="Munich">Munich</MenuRadioItem>
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
    </div>
  ),
};
