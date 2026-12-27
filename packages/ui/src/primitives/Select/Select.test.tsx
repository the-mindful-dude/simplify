import '../../../test/dom-setup';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Select, SelectPortal, SelectViewport } from '../../index';

afterEach(cleanup);

function renderSelect(invalid = false) {
  return render(
    <Select defaultValue="starter" invalid={invalid}>
      <Select.Trigger aria-label="Plan">
        <Select.Value placeholder="Choose a plan" />
        <Select.Icon />
      </Select.Trigger>
      <Select.Content>
        <Select.Group>
          <Select.Label>Plans</Select.Label>
          <Select.Item value="starter">Starter</Select.Item>
          <Select.Item value="team">Team</Select.Item>
        </Select.Group>
        <Select.Separator />
        <Select.Item value="enterprise">Enterprise</Select.Item>
      </Select.Content>
      <Select.Message>Choose a valid plan.</Select.Message>
    </Select>,
  );
}

describe('Select', () => {
  it('renders the selected value and exposes the compound parts', () => {
    renderSelect();

    expect(screen.getByRole('combobox', { name: 'Plan' })).toHaveTextContent('Starter');
    expect(screen.getByRole('combobox', { name: 'Plan' })).not.toHaveAttribute('aria-invalid');
  });

  it('links the trigger to an invalid-state message with aria-describedby', () => {
    renderSelect(true);

    const trigger = screen.getByRole('combobox', { name: 'Plan' });
    const message = screen.getByRole('alert');

    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    expect(trigger).toHaveAttribute('data-invalid', 'true');
    expect(message).toHaveTextContent('Choose a valid plan.');
    expect(trigger).toHaveAttribute('aria-describedby', message.id);
  });

  it('opens the option list and selects an option with the keyboard', async () => {
    renderSelect();
    const trigger = screen.getByRole('combobox', { name: 'Plan' });

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });

    const option = await screen.findByRole('option', { name: 'Team' });
    fireEvent.click(option);

    expect(trigger).toHaveTextContent('Team');
    expect(trigger).not.toHaveAttribute('data-placeholder');
  });

  it('exposes Portal and Viewport public parts', () => {
    expect(Select.Portal).toBe(SelectPortal);
    expect(Select.Viewport).toBe(SelectViewport);
  });
});
