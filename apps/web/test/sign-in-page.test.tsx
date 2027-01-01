// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../components/sign-in-button', async () => {
  const { Button } = await import('@simplify-dev/ui');

  return {
    SignInButton: () => <Button>Continue with GitHub</Button>,
  };
});

import SignInPage from '../app/sign-in/page';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('sign-in page composition', () => {
  it('presents the authentication action beside the product demonstration', () => {
    render(<SignInPage />);

    expect(screen.getByRole('link', { name: 'Simplify home' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('heading', { name: 'Welcome back.' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Continue with GitHub' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'How Simplify works' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /find the building block/i })).toBeTruthy();
  });

  it('explains that GitHub identity and repository authorization are separate', () => {
    render(<SignInPage />);

    expect(
      screen.getByText(/repository access is separately authorized through the GitHub App/i),
    ).toBeTruthy();
  });
});
