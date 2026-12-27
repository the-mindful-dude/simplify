// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CopyCommand } from '../components/copy-command';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('copyable registry commands', () => {
  it('copies the exact version-pinned command and announces success', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(<CopyCommand value="curl -fsS registry/v1/assets/demo/versions/1.2.3" />);

    fireEvent.click(screen.getByRole('button', { name: 'Copy command' }));

    expect(writeText).toHaveBeenCalledWith(
      'curl -fsS registry/v1/assets/demo/versions/1.2.3',
    );
    expect(await screen.findByText('Copied')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Command copied.');
  });

  it('reports clipboard failures without throwing out of the page', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    render(<CopyCommand value="simplify add @demo/blocks/chat@1.0.0" />);

    fireEvent.click(screen.getByRole('button', { name: 'Copy command' }));

    expect(await screen.findByText('Unavailable')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Clipboard access is unavailable.');
  });
});
