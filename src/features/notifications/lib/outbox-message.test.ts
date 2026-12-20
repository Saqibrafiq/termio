import { describe, expect, it } from 'vitest';
import { prepareEmailPreview } from './outbox-message';

describe('prepareEmailPreview', () => {
  it('opens links in a new tab', () => {
    expect(prepareEmailPreview('<html><head><title>Hi</title></head></html>')).toBe(
      '<html><head><base target="_blank"><title>Hi</title></head></html>',
    );
  });

  it('works without a head element', () => {
    expect(prepareEmailPreview('<p>Hi</p>')).toBe('<base target="_blank"><p>Hi</p>');
  });
});
