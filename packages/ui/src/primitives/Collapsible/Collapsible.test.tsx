import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Collapsible } from '../../index';

afterEach(cleanup);

describe('Collapsible', () => {
  it('toggles its region and keeps the trigger keyboard accessible', () => {
    render(
      <Collapsible defaultOpen={false}>
        <Collapsible.Trigger>Advanced filters</Collapsible.Trigger>
        <Collapsible.Content>Filter controls</Collapsible.Content>
      </Collapsible>,
    );

    const trigger = screen.getByRole('button', { name: 'Advanced filters' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Filter controls')).not.toBeInTheDocument();

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Filter controls')).toBeInTheDocument();

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Filter controls')).not.toBeInTheDocument();
  });
});
