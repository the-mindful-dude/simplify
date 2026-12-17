import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button, EmptyState, Icon } from '../../index';

afterEach(cleanup);

describe('EmptyState', () => {
  it('exposes a heading, supporting copy and actions', () => {
    const { container } = render(
      <EmptyState>
        <EmptyState.Icon data-testid="empty-icon">
          <Icon name="package" size="lg" />
        </EmptyState.Icon>
        <EmptyState.Title>No assets yet</EmptyState.Title>
        <EmptyState.Description>Install your first asset to get started.</EmptyState.Description>
        <EmptyState.Actions>
          <Button>Browse registry</Button>
        </EmptyState.Actions>
      </EmptyState>,
    );

    expect(screen.getByRole('heading', { name: 'No assets yet' })).toBeInTheDocument();
    expect(screen.getByText('Install your first asset to get started.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Browse registry' })).toBeInTheDocument();
    expect(screen.getByTestId('empty-icon')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('[data-testid="empty-icon"] svg')).not.toBeNull();
  });
});
