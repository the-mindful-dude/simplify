import '../../../test/dom-setup';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Tabs } from '../../index';

afterEach(cleanup);

describe('Tabs', () => {
  it('renders accessible tab semantics and switches with keyboard focus', async () => {
    render(
      <Tabs defaultValue="overview">
        <Tabs.List aria-label="Project sections">
          <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
          <Tabs.Trigger value="activity">Activity</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="overview">Overview content</Tabs.Content>
        <Tabs.Content value="activity">Activity content</Tabs.Content>
      </Tabs>,
    );

    const overview = screen.getByRole('tab', { name: 'Overview' });
    const activity = screen.getByRole('tab', { name: 'Activity' });

    expect(screen.getByRole('tablist', { name: 'Project sections' })).toBeInTheDocument();
    expect(overview).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Overview' })).toHaveTextContent(
      'Overview content',
    );

    overview.focus();
    fireEvent.keyDown(overview, { key: 'ArrowRight' });

    await waitFor(() => expect(activity).toHaveFocus());
    expect(activity).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Activity' })).toHaveTextContent(
      'Activity content',
    );
  });
});
