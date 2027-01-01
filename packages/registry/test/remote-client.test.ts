import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RemoteRegistryClient, createRegistryClient } from '../src/client/remote.js';

const manifest = {
  schemaVersion: 1,
  id: 'blocks/agent-chat',
  category: 'blocks',
  name: 'Agent Chat',
  description: 'Reusable agent conversation interface.',
  version: '1.2.0',
  publisher: 'mindful',
  status: 'community',
  license: 'MIT',
  targets: [{ language: 'typescript', framework: 'react' }],
  implementations: [
    {
      id: 'react',
      target: { language: 'typescript', framework: 'react' },
      mode: 'source',
      entry: 'src/index.tsx',
    },
  ],
  installation: {
    modes: [
      {
        mode: 'source',
        files: [{ source: 'src/index.tsx', target: 'src/components/agent-chat.tsx' }],
      },
    ],
  },
};

function fileRecord(path: string, content: string) {
  return {
    path,
    content,
    integrity: `sha256-${createHash('sha256').update(content).digest('base64')}`,
    size: Buffer.byteLength(content),
  };
}

function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const encoded = JSON.stringify(value);
    if (encoded === undefined) throw new Error('Test fixture is not JSON serializable.');
    return encoded;
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`)
    .join(',')}}`;
}

function publicationFixture(source: string) {
  const manifestPath = 'simplify/blocks/agent-chat.json';
  const files = [fileRecord('src/index.tsx', source)];
  const artifactSize =
    Buffer.byteLength(canonicalJson(manifest), 'utf8') +
    files.reduce((sum, file) => sum + file.size, 0);
  const artifactIntegrity = `sha256-${createHash('sha256')
    .update(
      canonicalJson({
        manifestPath,
        manifest,
        files: files.map(({ path, integrity, size }) => ({ path, integrity, size })),
      }),
    )
    .digest('base64')}`;
  return {
    assetId: 'blocks/agent-chat',
    publisher: 'mindful',
    version: '1.2.0',
    manifestPath,
    artifactIntegrity,
    artifactSize,
    manifest,
    files,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('RemoteRegistryClient', () => {
  it('searches the public catalog with encoded filters', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        assets: [
          {
            id: 'blocks/agent-chat',
            category: 'blocks',
            name: 'Agent Chat',
            description: 'Reusable agent conversation interface.',
            version: '1.2.0',
            publisher: 'mindful',
            status: 'community',
            targets: [{ language: 'typescript', framework: 'react' }],
          },
        ],
        nextCursor: null,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    const assets = await client.searchAssets({
      query: 'agent chat',
      category: 'blocks',
      publisher: 'mindful',
      limit: 12,
    });

    expect(assets).toHaveLength(1);
    expect(fetchMock.mock.calls[0]?.[0]?.toString()).toBe(
      'https://registry.example.test/v1/public/assets?q=agent+chat&category=blocks&publisher=mindful&limit=12',
    );
  });

  it('detects unqualified asset ambiguity when the second publisher is on a later catalog page', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          assets: [{ id: 'blocks/agent-chat', publisher: 'mindful' }],
          nextCursor: 'second-page',
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          assets: [{ id: 'blocks/agent-chat', publisher: 'another-publisher' }],
          nextCursor: null,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(client.getAsset('blocks/agent-chat')).rejects.toMatchObject({
      code: 'AMBIGUOUS_ASSET_REFERENCE',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1]?.[0]?.toString()).toContain('cursor=second-page');
  });

  it('rejects a repeated cursor while resolving an unqualified asset identity', async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      jsonResponse({
        assets: [{ id: 'blocks/agent-chat', publisher: 'mindful' }],
        nextCursor: 'repeated-page',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(client.getAsset('blocks/agent-chat')).rejects.toMatchObject({
      code: 'REGISTRY_INVALID_RESPONSE',
    });
  });

  it('requests a specific catalog page and returns its opaque next cursor', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        assets: [],
        nextCursor: 'next-page',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    const page = await client.searchAssetsPage({
      query: 'agent chat',
      category: 'blocks',
      publisher: 'mindful',
      limit: 10,
      cursor: 'previous-page',
    });

    expect(page).toEqual({ items: [], nextCursor: 'next-page' });
    expect(fetchMock.mock.calls[0]?.[0]?.toString()).toContain(
      'q=agent+chat&category=blocks&publisher=mindful&limit=10&cursor=previous-page',
    );
  });

  it('rejects malformed catalog cursors before making a request', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(client.searchAssetsPage({ cursor: 'invalid cursor' })).rejects.toMatchObject({
      code: 'REGISTRY_INVALID_RESPONSE',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('loads a publisher-qualified asset manifest and validates the returned identity', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        asset: {
          assetId: 'blocks/agent-chat',
          publisher: 'mindful',
          latestVersion: '1.2.0',
          manifest,
        },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test/' });
    const asset = await client.getAsset('@mindful/blocks/agent-chat');

    expect(asset).toMatchObject({
      id: 'blocks/agent-chat',
      publisher: 'mindful',
      version: '1.2.0',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]?.toString()).toBe(
      'https://registry.example.test/v1/public/assets/mindful/blocks%2Fagent-chat',
    );
  });

  it('loads immutable version files and verifies SHA-256 integrity before returning bytes', async () => {
    const source = 'export const AgentChat = () => null;\n';
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ publication: publicationFixture(source) }));
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    const bytes = await client.getAssetFile('@mindful/blocks/agent-chat', '1.2.0', 'src/index.tsx');

    expect(new TextDecoder().decode(bytes)).toBe(source);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]?.toString()).toContain('/versions/1.2.0');
  });

  it('rejects a tampered immutable file before installation can write it', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        publication: {
          ...publicationFixture('clean'),
          files: [{ ...fileRecord('src/index.tsx', 'clean'), content: 'evil!' }],
        },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(
      client.getAssetFile('@mindful/blocks/agent-chat', '1.2.0', 'src/index.tsx'),
    ).rejects.toMatchObject({ code: 'ARTIFACT_INTEGRITY_FAILED' });
  });

  it('requires publisher qualification when an asset ID is ambiguous', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        assets: [
          { id: 'blocks/agent-chat', publisher: 'mindful' },
          { id: 'blocks/agent-chat', publisher: 'another-publisher' },
        ],
        nextCursor: null,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(client.getAsset('blocks/agent-chat')).rejects.toMatchObject({
      code: 'AMBIGUOUS_ASSET_REFERENCE',
    });
  });

  it('does not let a qualified lookup bypass later unqualified ambiguity checks', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          asset: {
            assetId: 'blocks/agent-chat',
            publisher: 'mindful',
            latestVersion: '1.2.0',
            manifest,
          },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          assets: [
            { id: 'blocks/agent-chat', publisher: 'mindful' },
            { id: 'blocks/agent-chat', publisher: 'another-publisher' },
          ],
          nextCursor: null,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(client.getAsset('@mindful/blocks/agent-chat')).resolves.toMatchObject({
      publisher: 'mindful',
    });
    await expect(client.getAsset('blocks/agent-chat')).rejects.toMatchObject({
      code: 'AMBIGUOUS_ASSET_REFERENCE',
    });
  });

  it('rechecks unqualified publisher ambiguity instead of reusing stale resolution', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          assets: [{ id: 'blocks/agent-chat', publisher: 'mindful' }],
          nextCursor: null,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          asset: {
            assetId: 'blocks/agent-chat',
            publisher: 'mindful',
            latestVersion: '1.2.0',
            manifest,
          },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          assets: [
            { id: 'blocks/agent-chat', publisher: 'mindful' },
            { id: 'blocks/agent-chat', publisher: 'another-publisher' },
          ],
          nextCursor: null,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(client.getAsset('blocks/agent-chat')).resolves.toMatchObject({
      publisher: 'mindful',
    });
    await expect(client.getAsset('blocks/agent-chat')).rejects.toMatchObject({
      code: 'AMBIGUOUS_ASSET_REFERENCE',
    });
  });

  it('returns null for an absent unqualified public asset', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ assets: [], nextCursor: null })),
    );

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(client.getAsset('blocks/missing')).resolves.toBeNull();
  });

  it('rejects a publication whose aggregate digest does not match its manifest', async () => {
    const source = 'export const AgentChat = () => null;\\n';
    const publication = publicationFixture(source);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          publication: {
            ...publication,
            manifest: { ...manifest, description: 'tampered metadata' },
            artifactSize:
              Buffer.byteLength(
                canonicalJson({ ...manifest, description: 'tampered metadata' }),
                'utf8',
              ) + publication.files.reduce((sum, file) => sum + file.size, 0),
          },
        }),
      ),
    );

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(
      client.getAssetFile('@mindful/blocks/agent-chat', '1.2.0', 'src/index.tsx'),
    ).rejects.toMatchObject({ code: 'ARTIFACT_INTEGRITY_FAILED' });
  });

  it('does not fall back to local files when the hosted registry returns not found', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ error: 'publication_not_found' }, 404));
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(client.getAsset('@mindful/blocks/agent-chat')).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('loads every published version by following cursor pagination', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          versions: [
            { assetId: 'blocks/agent-chat', publisher: 'mindful', version: '2.0.0' },
            { assetId: 'blocks/agent-chat', publisher: 'mindful', version: '1.9.0' },
          ],
          nextCursor: 'next-page',
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          versions: [
            { assetId: 'blocks/agent-chat', publisher: 'mindful', version: '1.8.0' },
            { assetId: 'blocks/agent-chat', publisher: 'mindful', version: '1.0.0' },
          ],
          nextCursor: null,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    const versions = await client.listAssetVersions('@mindful/blocks/agent-chat');

    expect(versions).toEqual(['2.0.0', '1.9.0', '1.8.0', '1.0.0']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]?.toString()).toContain(
      '/v1/public/assets/mindful/blocks%2Fagent-chat/versions?limit=50',
    );
    expect(fetchMock.mock.calls[1]?.[0]?.toString()).toContain('cursor=next-page');
  });

  it('rejects version history entries for a different publisher or asset', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          versions: [
            {
              assetId: 'blocks/agent-chat',
              publisher: 'another-publisher',
              version: '1.2.0',
            },
          ],
          nextCursor: null,
        }),
      ),
    );

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(client.listAssetVersions('@mindful/blocks/agent-chat')).rejects.toMatchObject({
      code: 'REGISTRY_INVALID_RESPONSE',
    });
  });

  it('rejects a repeated version-history cursor instead of looping indefinitely', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() =>
        jsonResponse({
          versions: [{ assetId: 'blocks/agent-chat', publisher: 'mindful', version: '1.0.0' }],
          nextCursor: 'repeat',
        }),
      ),
    );

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(client.listAssetVersions('@mindful/blocks/agent-chat')).rejects.toMatchObject({
      code: 'REGISTRY_INVALID_RESPONSE',
    });
  });

  it('selects remote transport only for an absolute HTTP(S) registry URL', () => {
    expect(createRegistryClient({ registryRoot: 'https://registry.example.test' })).toBeInstanceOf(
      RemoteRegistryClient,
    );
    expect(createRegistryClient({ registryRoot: '/tmp/registry' })).not.toBeInstanceOf(
      RemoteRegistryClient,
    );
    expect(() => new RemoteRegistryClient({ registryRoot: 'file:///tmp/registry' })).toThrow(
      'HTTP or HTTPS',
    );
  });
});
