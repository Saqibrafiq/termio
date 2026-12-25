import Link from 'next/link';
import { operator } from '@/shared/config/operator';
import { PRIVACY_PATH } from '@/shared/lib/app-paths';

/** Links to the privacy page and, once an address is set, the Impressum. */
export function LegalLinks({ className }: { className: string }) {
  return (
    <>
      <Link href={PRIVACY_PATH} className={className}>
        Privacy
      </Link>
      {operator?.addressLines && (
        <Link href="/impressum" lang="de" className={className}>
          Impressum
        </Link>
      )}
    </>
  );
}
