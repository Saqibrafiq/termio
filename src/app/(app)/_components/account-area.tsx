import Link from 'next/link';
import { SignOutButton } from '@/features/auth';
import { getSessionUser } from '@/features/auth/server';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { buttonVariants } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';

/** Who is signed in, with sign out; or a way into the demo. Reads the session, so it streams. */
export async function AccountArea() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <Link href="/login" className={cn(buttonVariants({ size: 'sm' }), 'rounded-full')}>
        Try the demo
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2">
        <Avatar name={user.name} size="sm" />
        <span className="text-sm font-medium max-sm:sr-only">{user.name}</span>
        <Badge tone="neutral" className="max-sm:hidden">
          {user.role === 'doctor' ? 'Doctor' : 'Patient'}
        </Badge>
      </div>
      <SignOutButton />
    </div>
  );
}

export function AccountAreaSkeleton() {
  return <Skeleton aria-hidden className="h-8 w-40 rounded-full" />;
}
