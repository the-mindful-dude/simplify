// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ExploreFilters } from '../components/explore/explore-filters';

afterEach(cleanup);

describe('ExploreFilters', () => {
  it('submits no category for the All categories selection', () => {
    const { container } = render(
      <ExploreFilters query="" publisher="" category={undefined} />,
    );
    const form = container.querySelector('form');
    expect(form).not.toBeNull();
    expect(new FormData(form!).get('category')).toBe('');
  });

  it('submits the selected category without exposing the UI-only all value', () => {
    const { container } = render(
      <ExploreFilters query="agent" publisher="demo" category="blocks" />,
    );
    const form = container.querySelector('form');
    expect(form).not.toBeNull();
    expect(new FormData(form!).get('category')).toBe('blocks');
    expect(new FormData(form!).get('q')).toBe('agent');
    expect(new FormData(form!).get('publisher')).toBe('demo');
  });
});
