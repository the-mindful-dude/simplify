import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Icon } from '../../index';

afterEach(cleanup);

describe('Icon', () => {
  it('renders a decorative glyph by default', () => {
    const ref = createRef<SVGSVGElement>();

    const { container } = render(<Icon ref={ref} name="search" />);
    const svg = container.querySelector('svg');

    expect(svg).toBeInTheDocument();
    expect(ref.current).toBe(svg);
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).not.toHaveAttribute('role');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('renders an accessible image when a label is supplied', () => {
    render(<Icon name="circle-exclamation" label="Validation error" />);

    expect(screen.getByRole('img', { name: 'Validation error' })).toBeInTheDocument();
  });

  it('maps semantic sizes to the icon tokens', () => {
    const { container, rerender } = render(<Icon name="check" size="sm" />);

    expect(container.querySelector('svg')).toHaveAttribute('data-size', 'sm');

    rerender(<Icon name="check" size="lg" />);
    expect(container.querySelector('svg')).toHaveAttribute('data-size', 'lg');
  });
});
