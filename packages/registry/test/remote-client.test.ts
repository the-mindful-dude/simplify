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
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'https://registry.example.test/v1/public/assets?q=agent+chat&category=blocks&publisher=mindful&limit=12',
    );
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

    expect(asset).toMatchObject({ id: 'blocks/agent-chat', publisher: 'mindful', version: '1.2.0' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'https://registry.example.test/v1/public/assets/mindful/blocks%2Fagent-chat',
    );
  });

  it('loads immutable version files and verifies SHA-256 integrity before returning bytes', async () => {
    const source = 'export const AgentChat = () => null;\n';
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        publication: {
          assetId: 'blocks/agent-chat',
          publisher: 'mindful',
          version: '1.2.0',
          artifactIntegrity: 'sha256-placeholder',
          artifactSize: Buffer.byteLength(source),
          manifest,
          files: [fileRecord('src/index.tsx', source)],
        },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    const bytes = await client.getAssetFile('@mindful/blocks/agent-chat', '1.2.0', 'src/index.tsx');

    expect(new TextDecoder().decode(bytes)).toBe(source);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/versions/1.2.0');
  });

  it('rejects a tampered immutable file before installation can write it', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        publication: {
          assetId: 'blocks/agent-chat',
          publisher: 'mindful',
          version: '1.2.0',
          artifactIntegrity: 'sha256-placeholder',
          artifactSize: 5,
          manifest,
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

  it('does not fall back to local files when the hosted registry returns not found', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: 'publication_not_found' }, 404)));

    const client = new RemoteRegistryClient({ registryRoot: 'https://registry.example.test' });
    await expect(client.getAsset('@mindful/blocks/agent-chat')).rejects.toMatchObject({
      code: 'ASSET_NOT_FOUND',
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
