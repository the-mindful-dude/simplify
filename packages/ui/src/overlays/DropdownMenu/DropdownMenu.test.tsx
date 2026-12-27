import '../../../test/dom-setup';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DropdownMenu } from '../../index';

afterEach(cleanup);

describe('DropdownMenu', () => {
  it('opens, exposes menu semantics, selects items, and closes on Escape', async () => {
    const onSelect = vi.fn();

    render(
      <DropdownMenu>
        <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Label>Actions</DropdownMenu.Label>
          <DropdownMenu.Item onSelect={onSelect}>Rename</DropdownMenu.Item>
          <DropdownMenu.Item>Delete</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu>,
    );

    const trigger = screen.getByRole('button', { name: 'Open menu' });
    fireEvent.keyDown(trigger, { key: 'Enter' });

    expect(await screen.findByRole('menu')).toBeInTheDocument();
    const rename = await screen.findByRole('menuitem', { name: 'Rename' });
    fireEvent.click(rename);
    expect(onSelect).toHaveBeenCalledOnce();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    await screen.findByRole('menu');
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });
});
