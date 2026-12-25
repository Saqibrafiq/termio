import { getSessionUser } from '@/features/auth/server';
import { AppFooter } from '../../_components/app-footer';

/** The project footer, only for visitors who are not signed in as a patient or doctor. */
export async function VisitorFooter() {
  const user = await getSessionUser();
  return user ? null : <AppFooter />;
}
