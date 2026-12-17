import '../../../test/dom-setup';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommandPalette } from '../../index';

afterEach(cleanup);

describe('CommandPalette', () => {
  it('opens from a trigger, filters items, selects, and closes', async () => {
    const onSelect = vi.fn();

    render(
      <CommandPalette
        label="Command palette"
        trigger={<CommandPalette.Trigger>Open commands</CommandPalette.Trigger>}
      >
        <CommandPalette.Input />
        <CommandPalette.List>
          <CommandPalette.Empty>No results.</CommandPalette.Empty>
          <CommandPalette.Group heading="Navigation">
            <CommandPalette.Item value="dashboard" onSelect={onSelect}>
              Dashboard
            </CommandPalette.Item>
            <CommandPalette.Item value="settings">Settings</CommandPalette.Item>
          </CommandPalette.Group>
        </CommandPalette.List>
      </CommandPalette>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open commands' }));

    expect(await screen.findByRole('dialog', { name: 'Command palette' })).toBeInTheDocument();
    const input = screen.getByRole('combobox');
    expect(input).toHaveAttribute('aria-label', 'Search commands');
    fireEvent.change(input, { target: { value: 'dash' } });

    const dashboard = await screen.findByText('Dashboard');
    expect(dashboard).toBeInTheDocument();

    fireEvent.click(dashboard);
    expect(onSelect).toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Command palette' })).not.toBeInTheDocument(),
    );
  });
});
