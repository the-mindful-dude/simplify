import '../../../test/dom-setup';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button, Drawer, DrawerPortal } from '../../index';

afterEach(cleanup);

describe('Drawer', () => {
  it('opens an edge panel with an accessible name and closes with Escape', async () => {
    render(
      <Drawer>
        <Drawer.Trigger>Open navigation</Drawer.Trigger>
        <Drawer.Content side="right">
          <Drawer.Header>
            <Drawer.Title>Navigation</Drawer.Title>
            <Drawer.Description>Primary destinations</Drawer.Description>
          </Drawer.Header>
          <Drawer.Body>Menu body</Drawer.Body>
          <Drawer.Footer>
            <Button>Save</Button>
          </Drawer.Footer>
        </Drawer.Content>
      </Drawer>,
    );

    const trigger = screen.getByRole('button', { name: 'Open navigation' });
    fireEvent.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: 'Navigation' });
    expect(dialog).toHaveAttribute('data-side', 'right');
    expect(dialog).toHaveAttribute('aria-describedby');
    expect(screen.getByText('Menu body')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('closes with the built-in close control', async () => {
    render(
      <Drawer>
        <Drawer.Trigger>Open filters</Drawer.Trigger>
        <Drawer.Content side="bottom">
          <Drawer.Title>Filters</Drawer.Title>
        </Drawer.Content>
      </Drawer>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open filters' }));
    expect(await screen.findByRole('dialog', { name: 'Filters' })).toHaveAttribute(
      'data-side',
      'bottom',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Close drawer' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('exposes required portal/provider public parts', () => {
    expect(Drawer.Portal).toBe(DrawerPortal);
  });
});
