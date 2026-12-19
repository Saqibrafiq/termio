'use client';

import { LogOut } from 'lucide-react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/shared/ui/button';
import { signOutAction } from '../api/actions';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="ghost" size="sm" isLoading={pending}>
      {!pending && <LogOut aria-hidden />}
      Sign out
    </Button>
  );
}

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <SubmitButton />
    </form>
  );
}
