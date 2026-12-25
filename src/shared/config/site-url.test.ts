import { describe, expect, it } from 'vitest';
import { resolveSiteUrl } from './site-url';

const vercel = {
  VERCEL_PROJECT_PRODUCTION_URL: 'termio.vercel.app',
  VERCEL_BRANCH_URL: 'termio-git-feat-search.vercel.app',
  VERCEL_URL: 'termio-abc123.vercel.app',
};

describe('resolveSiteUrl', () => {
  it('prefers the configured address', () => {
    expect(
      resolveSiteUrl({
        ...vercel,
        VERCEL_ENV: 'production',
        NEXT_PUBLIC_SITE_URL: 'https://termio.example',
      }),
    ).toBe('https://termio.example');
  });

  it('uses the production domain in production, not the address of one deployment', () => {
    expect(resolveSiteUrl({ ...vercel, VERCEL_ENV: 'production' })).toBe(
      'https://termio.vercel.app',
    );
  });

  it('uses the address of the branch in previews, or of the deployment without a branch', () => {
    expect(resolveSiteUrl({ ...vercel, VERCEL_ENV: 'preview' })).toBe(
      'https://termio-git-feat-search.vercel.app',
    );
    expect(resolveSiteUrl({ VERCEL_ENV: 'preview', VERCEL_URL: vercel.VERCEL_URL })).toBe(
      'https://termio-abc123.vercel.app',
    );
  });

  it('is undefined outside Vercel, also when the variable is empty', () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: '' })).toBeUndefined();
  });
});
