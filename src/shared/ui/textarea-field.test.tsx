import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TextareaField } from './textarea-field';

function render(props: Partial<Parameters<typeof TextareaField>[0]> = {}) {
  return renderToStaticMarkup(
    <TextareaField id="reason" label="Reason for visit" maxLength={140} {...props} />,
  );
}

describe('TextareaField', () => {
  it('connects the label, hint and counter to the field', () => {
    const html = render({ hint: 'Please don’t enter health information.' });
    expect(html).toContain('<label for="reason"');
    expect(html).toContain('aria-describedby="reason-message reason-counter"');
    expect(html).not.toContain('aria-invalid="');
  });

  it('counts the characters of the initial value', () => {
    expect(render({ defaultValue: 'Follow-up appointment' })).toContain(
      '21 of 140 characters used',
    );
  });

  it('counts a controlled value', () => {
    expect(render({ value: 'Check-up', onChange: () => {} })).toContain('8 of 140 characters used');
  });

  it('shows the error instead of the hint and marks the field invalid', () => {
    const html = render({
      hint: 'Please don’t enter health information.',
      error: 'Please shorten this to 140 characters.',
    });
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('Please shorten this to 140 characters.');
    expect(html).not.toContain('health information');
  });

  it('turns the counter red when the text is over the limit', () => {
    const html = render({ defaultValue: 'x'.repeat(152) });
    expect(html).toMatch(/id="reason-counter" class="[^"]*text-danger/);
  });

  it('leaves out the counter when there is no limit', () => {
    expect(render({ maxLength: undefined })).not.toContain('reason-counter');
  });
});
