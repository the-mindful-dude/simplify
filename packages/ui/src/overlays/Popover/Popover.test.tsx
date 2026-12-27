import '../../../test/dom-setup';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Popover, PopoverPortal } from '../../index';

afterEach(cleanup);

describe('Popover', () => {
  it('opens labelled content, closes on request and returns focus to the trigger', async () => {
    render(
      <Popover>
        <Popover.Trigger>Filters</Popover.Trigger>
        <Popover.Content aria-label="Filter options">
          <p>Filter body</p>
          <Popover.Close>Done</Popover.Close>
        </Popover.Content>
      </Popover>,
    );

    const trigger = screen.getByRole('button', { name: 'Filters' });
    fireEvent.click(trigger);

    const content = await screen.findByLabelText('Filter options');
    expect(content).toHaveTextContent('Filter body');

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    await waitFor(() => expect(screen.queryByLabelText('Filter options')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it('exposes required portal/provider public parts', () => {
    expect(Popover.Portal).toBe(PopoverPortal);
  });
});
