import '../../../test/dom-setup';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ContextMenu, ContextMenuPortal } from '../../index';

afterEach(cleanup);

describe('ContextMenu', () => {
  it('opens a labelled menu on context click and runs the selected action', async () => {
    const onSelect = vi.fn();

    render(
      <ContextMenu>
        <ContextMenu.Trigger>
          <span>Asset card</span>
        </ContextMenu.Trigger>
        <ContextMenu.Content aria-label="Asset actions">
          <ContextMenu.Label>Actions</ContextMenu.Label>
          <ContextMenu.Item onSelect={onSelect}>Duplicate</ContextMenu.Item>
          <ContextMenu.Separator />
          <ContextMenu.Item disabled>Archive</ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu>,
    );

    const trigger = screen.getByText('Asset card');
    fireEvent.contextMenu(trigger, { clientX: 10, clientY: 10 });

    const menu = await screen.findByRole('menu', { name: 'Asset actions' });
    expect(menu).toHaveTextContent('Duplicate');

    fireEvent.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));

    expect(onSelect).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  it('exposes required portal/provider public parts', () => {
    expect(ContextMenu.Portal).toBe(ContextMenuPortal);
  });
});
