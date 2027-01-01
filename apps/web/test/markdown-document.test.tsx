// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { MarkdownDocument } from '../components/markdown-document';

afterEach(cleanup);

describe('published Markdown documentation', () => {
  it('renders headings, paragraphs, emphasis, lists and fenced code', () => {
    render(
      <MarkdownDocument
        content={
          '## Setup\n\nInstall **the package** first.\n\n- Configure the provider\n- Add `DATABASE_URL`\n\n```ts\nconst ready = true;\n```'
        }
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Setup' })).toBeTruthy();
    expect(screen.getByText('the package').tagName).toBe('STRONG');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Configure the provider')).toBeTruthy();
    expect(screen.getByText('const ready = true;')).toBeTruthy();
  });

  it('does not interpret raw HTML as markup and only links explicit HTTP URLs', () => {
    const { container } = render(
      <MarkdownDocument
        content={'<script>alert(1)</script>\n\n[Docs](https://example.com/docs)'}
      />,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText('<script>alert(1)</script>')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Docs' }).getAttribute('href')).toBe(
      'https://example.com/docs',
    );
  });

  it('renders an unclosed code fence as code rather than dropping content', () => {
    render(<MarkdownDocument content={'```tsx\nexport const value = 1;'} />);

    expect(screen.getByText('export const value = 1;')).toBeTruthy();
  });
});
