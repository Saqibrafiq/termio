import Link from 'next/link';
import { operator } from '@/shared/config/operator';

/** Links to the privacy page and, once an address is set, the Impressum. */
export function LegalLinks({ className }: { className: string }) {
  return (
    <>
      <Link href="/privacy" className={className}>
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
