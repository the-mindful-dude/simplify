import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { CommandPaletteHost } from '../src/command-palette-host.js';

beforeAll(() => {
  if (!('ResizeObserver' in globalThis)) {
    class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    // @ts-expect-error - jsdom test polyfill
    globalThis.ResizeObserver = ResizeObserver;
  }
  if (!window.HTMLElement.prototype.scrollIntoView) {
    window.HTMLElement.prototype.scrollIntoView = () => {};
  }
});

describe('CommandPaletteHost', () => {
  it('opens and selects a destination', async () => {
    const onNavigate = vi.fn();
    render(<CommandPaletteHost onNavigate={onNavigate} currentPath="/" />);

    fireEvent.click(screen.getByRole('button', { name: /quick actions/i }));
    expect(screen.getByRole('dialog', { name: /command palette/i })).toBeTruthy();

    const option = await screen.findByText('Explore assets');
    fireEvent.click(option);

    expect(onNavigate).toHaveBeenCalledWith('/explore');
  });
});
