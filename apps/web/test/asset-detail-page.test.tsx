// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { getPublicAssetMock, getPublicVersionMock, getPublicVersionsMock } = vi.hoisted(() => ({
  getPublicAssetMock: vi.fn(),
  getPublicVersionMock: vi.fn(),
  getPublicVersionsMock: vi.fn(),
}));

vi.mock('../lib/public-registry', () => ({
  getPublicAsset: getPublicAssetMock,
  getPublicVersion: getPublicVersionMock,
  getPublicVersions: getPublicVersionsMock,
  PublicRegistryError: class PublicRegistryError extends Error {
    constructor(
      message: string,
      readonly code: string,
    ) {
      super(message);
    }
  },
}));

import AssetDetailPage from '../app/assets/[publisher]/[...assetId]/page';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const manifest = (version: string, heading: string) => ({
  id: 'blocks/agent-chat',
  publisher: 'demo',
  version,
  name: 'Agent Chat',
  description: 'A reusable conversation block.',
  category: 'blocks',
  status: 'community',
  license: 'MIT',
  targets: [{ language: 'typescript', framework: 'react' }],
  implementations: [
    {
      id: 'react',
      mode: 'source',
      entry: 'src/index.tsx',
      target: { language: 'typescript', framework: 'react' },
    },
  ],
  dependencies: { registry: [], packages: [] },
  documentation: {
    readme: 'README.md',
    changelog: 'CHANGELOG.md',
    examples: ['examples/basic.md'],
  },
  preview: {
    type: 'interactive',
    entry: 'preview.tsx',
    scenarios: [{ title: 'Empty conversation' }],
  },
  heading,
});

const versionPayload = (version: string, heading: string) => ({
  assetId: 'blocks/agent-chat',
  publisher: 'demo',
  version,
  manifestPath: 'assets/blocks/agent-chat/asset.json',
  manifest: manifest(version, heading),
  artifactIntegrity: 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
  artifactSize: 1024,
  publishedAt: version === '1.2.0' ? '2026-12-20T10:00:00.000Z' : '2026-11-20T10:00:00.000Z',
  files: [
    {
      path: 'README.md',
      content: `## ${heading}\n\nThis release provides **versioned documentation**.`,
      integrity: 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
      size: 1,
    },
    {
      path: 'CHANGELOG.md',
      content: '## Changes\n\n- Improved streaming.',
      integrity: 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
      size: 1,
    },
    {
      path: 'examples/basic.md',
      content: '## Example\n\nUse the chat block.',
      integrity: 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
      size: 1,
    },
    {
      path: 'preview.tsx',
      content: 'export default function Preview() {}',
      integrity: 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
      size: 1,
    },
  ],
});

describe('public asset detail page', () => {
  beforeEach(() => {
    getPublicAssetMock.mockResolvedValue({
      assetId: 'blocks/agent-chat',
      publisher: 'demo',
      latestVersion: '1.2.0',
      manifestPath: 'assets/blocks/agent-chat/asset.json',
      manifest: manifest('1.2.0', 'Latest release documentation'),
      artifactIntegrity: 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
      artifactSize: 1024,
      publishedAt: '2026-12-20T10:00:00.000Z',
    });
    getPublicVersionsMock.mockResolvedValue([
      {
        assetId: 'blocks/agent-chat',
        publisher: 'demo',
        version: '1.2.0',
        artifactIntegrity: 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
        artifactSize: 1024,
        publishedAt: '2026-12-20T10:00:00.000Z',
      },
      {
        assetId: 'blocks/agent-chat',
        publisher: 'demo',
        version: '1.0.0',
        artifactIntegrity: 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
        artifactSize: 900,
        publishedAt: '2026-11-20T10:00:00.000Z',
      },
    ]);
    getPublicVersionMock.mockImplementation(
      async (_publisher: string, _assetId: string, version: string) =>
        versionPayload(
          version,
          version === '1.2.0' ? 'Latest release documentation' : 'Older release docs',
        ),
    );
  });

  it('renders documentation, preview declarations and a copyable exact-version artifact command', async () => {
    render(
      await AssetDetailPage({
        params: Promise.resolve({ publisher: 'demo', assetId: ['blocks', 'agent-chat'] }),
        searchParams: Promise.resolve({}),
      }),
    );

    expect(screen.getByRole('heading', { name: 'Latest release documentation' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Release history notes' })).toBeTruthy();
    expect(screen.getByText('Empty conversation')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Copy immutable release inspection command' }),
    ).toBeTruthy();
    expect(screen.getByText(/versions\/1\.2\.0/)).toBeTruthy();
    expect(screen.getByText(/Isolated preview execution is not enabled yet/)).toBeTruthy();
  });

  it('loads the selected historical version instead of silently showing the latest release', async () => {
    render(
      await AssetDetailPage({
        params: Promise.resolve({ publisher: 'demo', assetId: ['blocks', 'agent-chat'] }),
        searchParams: Promise.resolve({ version: '1.0.0' }),
      }),
    );

    expect(getPublicVersionMock).toHaveBeenCalledWith('demo', 'blocks/agent-chat', '1.0.0');
    expect(screen.getByRole('heading', { name: 'Older release docs' })).toBeTruthy();
    expect(screen.getAllByText('v1.0.0')).toHaveLength(2);
  });
});
