import '../../../test/dom-setup';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Toast, ToastProvider } from '../../index';

afterEach(cleanup);

describe('Toast', () => {
  it('announces a toast and dismisses it through the close control', async () => {
    render(
      <Toast.Provider label="Notifications" duration={100000}>
        <Toast.Root defaultOpen>
          <Toast.Title>Asset saved</Toast.Title>
          <Toast.Description>The asset was added to your collection.</Toast.Description>
          <Toast.Close />
        </Toast.Root>
        <Toast.Viewport />
      </Toast.Provider>,
    );

    expect(await screen.findByText('Asset saved', {}, { timeout: 2000 })).toBeInTheDocument();
    expect(screen.getByText('The asset was added to your collection.')).toBeInTheDocument();

    fireEvent.click(await screen.findByRole('button', { name: 'Dismiss notification' }));

    await waitFor(() => expect(screen.queryByText('Asset saved')).not.toBeInTheDocument());
  });

  it('runs the inline action', async () => {
    const onAction = vi.fn();

    render(
      <Toast.Provider label="Notifications" duration={100000}>
        <Toast.Root defaultOpen>
          <Toast.Title>Asset removed</Toast.Title>
          <Toast.Action altText="Undo removal" onClick={onAction}>
            Undo
          </Toast.Action>
        </Toast.Root>
        <Toast.Viewport />
      </Toast.Provider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }, { timeout: 2000 }));

    expect(onAction).toHaveBeenCalledOnce();
  });

  it('exposes required portal/provider public parts', () => {
    expect(Toast.Provider).toBe(ToastProvider);
  });

  it.each(['info', 'success', 'warning', 'danger'] as const)(
    'renders %s tone with data-tone and visible icon+text presence',
    async (tone) => {
      render(
        <Toast.Provider label="Notifications" duration={100000}>
          <Toast.Root defaultOpen tone={tone}>
            <Toast.Title>{tone} title</Toast.Title>
            <Toast.Description>{tone} description</Toast.Description>
          </Toast.Root>
          <Toast.Viewport />
        </Toast.Provider>,
      );

      const title = await screen.findByText(`${tone} title`, {}, { timeout: 2000 });
      const root = title.closest('[data-tone]');
      expect(root).not.toBeNull();
      expect(root?.getAttribute('data-tone')).toBe(tone);

      // Icon presence (decorative) + text presence, not color-only signaling.
      const icon = root?.querySelector('svg');
      expect(icon).not.toBeNull();
      expect(screen.getByText(`${tone} description`)).toBeInTheDocument();

      cleanup();
    },
  );
});
