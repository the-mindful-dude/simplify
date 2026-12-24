import '../../../test/dom-setup';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Tooltip } from '../../index';

afterEach(cleanup);

describe('Tooltip', () => {
  it('shows on focus, exposes tooltip semantics, and closes on Escape', async () => {
    render(
      <Tooltip delayDuration={0}>
        <Tooltip.Trigger>More info</Tooltip.Trigger>
        <Tooltip.Content>Helpful details</Tooltip.Content>
      </Tooltip>,
    );

    const trigger = screen.getByRole('button', { name: 'More info' });
    fireEvent.focus(trigger);

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Helpful details');

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });
});
