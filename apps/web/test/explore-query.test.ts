import { describe, expect, it } from 'vitest';

import { buildExploreHref, parseExploreQuery } from '../lib/explore-query';
import { parsePublicAssetSummary } from '../lib/public-catalog-validation';

describe('explore query parsing', () => {
  it('normalizes, bounds and validates URL filters', () => {
    expect(
      parseExploreQuery({
        q: '  agent chat  ',
        publisher: ' demo ',
        category: 'blocks',
        cursor: 'next-page',
      }),
    ).toEqual({
      query: 'agent chat',
      publisher: 'demo',
      category: 'blocks',
      cursor: 'next-page',
    });
  });

  it('ignores unsupported categories and repeated query parameters', () => {
    expect(parseExploreQuery({ q: ['first', 'second'], category: 'unknown' })).toEqual({
      query: '',
      publisher: '',
      category: undefined,
      cursor: '',
    });
  });

  it('preserves active filters when generating a cursor link', () => {
    expect(
      buildExploreHref(
        { query: 'agent chat', publisher: 'demo team', category: 'blocks' },
        'cursor/+next',
      ),
    ).toBe('/explore?q=agent+chat&publisher=demo+team&category=blocks&cursor=cursor%2F%2Bnext');
  });
});

describe('public catalog record validation', () => {
  const validAsset = {
    id: 'blocks/agent-chat',
    category: 'blocks',
    name: 'Agent Chat',
    description: 'Reusable chat block.',
    version: '1.2.0',
    publisher: 'demo',
    status: 'community',
    targets: [{ language: 'typescript', framework: 'react' }],
    license: 'MIT',
    artifactIntegrity: 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
    artifactSize: 1200,
    publishedAt: '2026-12-20T10:00:00.000Z',
  };

  it('accepts a complete public asset summary', () => {
    expect(parsePublicAssetSummary(validAsset)).toEqual(validAsset);
  });

  it('rejects malformed identities and target records before they reach React rendering', () => {
    expect(parsePublicAssetSummary({ ...validAsset, id: '../private' })).toBeNull();
    expect(parsePublicAssetSummary({ ...validAsset, targets: [null] })).toBeNull();
    expect(parsePublicAssetSummary({ ...validAsset, artifactSize: -1 })).toBeNull();
  });
});
