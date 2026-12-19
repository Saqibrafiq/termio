import { getSessionUser } from '@/features/auth/server';
import { BottomTabBar } from './bottom-tab-bar';
import { getNavigationItems } from './navigation';

export async function SessionTabBar() {
  const user = await getSessionUser();
  return <BottomTabBar items={getNavigationItems(user?.role ?? null)} user={user} />;
}
