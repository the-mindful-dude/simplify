import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ScrollArea } from '../../index';

afterEach(cleanup);

describe('ScrollArea', () => {
  it('renders a labelled viewport and an orientation-aware scrollbar', () => {
    const { container } = render(
      <ScrollArea>
        <ScrollArea.Viewport aria-label="Recent assets">
          <p>Asset list</p>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar orientation="vertical">
          <ScrollArea.Thumb />
        </ScrollArea.Scrollbar>
        <ScrollArea.Corner />
      </ScrollArea>,
    );

    const viewport = screen.getByLabelText('Recent assets');
    expect(viewport).toBeInTheDocument();
    expect(screen.getByText('Asset list')).toBeInTheDocument();
    expect(container.querySelector('[data-radix-scroll-area-viewport]')).not.toBeNull();
  });
});
