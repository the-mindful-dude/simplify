import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Sidebar } from '../../index';

afterEach(cleanup);

describe('Sidebar', () => {
  it('renders active item semantics and collapsed tokenized state', () => {
    render(
      <Sidebar collapsed aria-label="Primary sidebar">
        <Sidebar.Header>Workspace</Sidebar.Header>
        <Sidebar.Content>
          <Sidebar.Group labelledBy="sidebar-general">
            <Sidebar.GroupLabel id="sidebar-general">General</Sidebar.GroupLabel>
            <Sidebar.Item href="/dashboard" active>
              Dashboard
            </Sidebar.Item>
            <Sidebar.Item href="/settings">Settings</Sidebar.Item>
          </Sidebar.Group>
        </Sidebar.Content>
        <Sidebar.Footer>Footer</Sidebar.Footer>
      </Sidebar>,
    );

    const sidebar = screen.getByLabelText('Primary sidebar');
    expect(sidebar).toHaveAttribute('data-collapsed', 'true');
    expect(sidebar.className).toContain('collapsed');

    const label = screen.getByRole('heading', { name: 'General' });
    const group = label.closest('[role="group"]');
    expect(group).not.toBeNull();
    expect(group).toHaveAttribute('aria-labelledby', label.getAttribute('id'));

    const active = screen.getByRole('link', { name: 'Dashboard' });
    expect(active).toHaveAttribute('aria-current', 'page');
    expect(active).toHaveAttribute('data-active', 'true');

    expect(screen.getByRole('link', { name: 'Settings' })).not.toHaveAttribute('aria-current');
  });
});
