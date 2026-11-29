import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Markdown from './Markdown';

describe('Markdown rendering of model answers', () => {
  it('renders common formatting', () => {
    render(<Markdown>{'# Titre\n\nUn **gras**, un *italique*, `du code`.\n\n- un\n- deux\n\n1. a\n2. b'}</Markdown>);

    expect(screen.getByText('gras').tagName).toBe('STRONG');
    expect(screen.getByText('italique').tagName).toBe('EM');
    expect(screen.getByText('du code').tagName).toBe('CODE');
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByRole('heading', { name: 'Titre' })).toBeInTheDocument();
  });

  it('renders code blocks and tables', () => {
    render(<Markdown>{'```js\nconst a = 1;\n```\n\n| A | B |\n|---|---|\n| 1 | 2 |'}</Markdown>);

    expect(screen.getByText('const a = 1;').closest('pre')).not.toBeNull();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
  });

  it('never executes or injects raw HTML from an answer', () => {
    const { container } = render(
      <Markdown>{'Avant <script>window.__pwned = true</script> <img src=x onerror="window.__pwned = true"> <iframe src="https://evil.example"></iframe> après'}</Markdown>,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('iframe')).toBeNull();
    expect((window as unknown as { __pwned?: boolean }).__pwned).toBeUndefined();
  });

  it('opens links in a new tab without leaking the page', () => {
    render(<Markdown>{'[Documentation](https://example.com/doc)'}</Markdown>);

    const link = screen.getByRole('link', { name: 'Documentation' });
    expect(link).toHaveAttribute('href', 'https://example.com/doc');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(link.getAttribute('rel')).toContain('noreferrer');
  });

  it('neutralizes dangerous link targets', () => {
    render(<Markdown>{'[clic](javascript:alert(1)) et [data](data:text/html;base64,PHNjcmlwdD4=)'}</Markdown>);

    for (const link of screen.queryAllByRole('link')) {
      expect(link.getAttribute('href') ?? '').not.toMatch(/^(javascript|data):/i);
    }
  });
});
