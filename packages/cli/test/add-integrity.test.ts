import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RegistryClient } from '@simplify-dev/registry';
import { CliError } from '../src/cli.js';
import { buildInstalledRecord } from '../src/commands/add.js';
import type { InstallationPlan } from '../src/installation/types.js';

vi.mock('@simplify-dev/registry', () => ({
  createRegistryClient: vi.fn(),
}));

const roots: string[] = [];

function createRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'simplify-install-integrity-'));
  roots.push(root);
  mkdirSync(join(root, 'src'), { recursive: true });
  return root;
}

function createPlan(): InstallationPlan {
  return {
    assetId: 'blocks/chat',
    version: '1.0.0',
    installationMode: 'source',
    resolvedAssets: [{ id: 'blocks/chat', version: '1.0.0', category: 'blocks' }],
    fileChanges: [
      {
        source: 'chat.tsx',
        target: 'src/chat.tsx',
        assetId: 'blocks/chat',
        status: 'new',
        exists: false,
      },
    ],
    packageDependencies: [],
    environmentVariables: [],
    configurationChanges: [],
    setupSteps: [],
    dryRun: false,
  };
}

function clientReturning(content: string): RegistryClient {
  return {
    getAssetFile: vi.fn().mockResolvedValue(Buffer.from(content)),
  } as unknown as RegistryClient;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('buildInstalledRecord artifact verification', () => {
  it('records matching local and immutable source hashes', async () => {
    const root = createRoot();
    writeFileSync(join(root, 'src/chat.tsx'), 'export const Chat = null;');
    const record = await buildInstalledRecord(
      createPlan(),
      root,
      undefined,
      clientReturning('export const Chat = null;'),
    );

    expect(record.files).toHaveLength(1);
    expect(record.files[0]?.hash).toBe(record.files[0]?.sourceHash);
  });

  it('fails closed when the immutable source cannot be retrieved', async () => {
    const root = createRoot();
    writeFileSync(join(root, 'src/chat.tsx'), 'local file');
    const client = {
      getAssetFile: vi.fn().mockRejectedValue(new Error('registry unavailable')),
    } as unknown as RegistryClient;

    await expect(buildInstalledRecord(createPlan(), root, undefined, client)).rejects.toMatchObject({
      code: 'REGISTRY_ARTIFACT_UNVERIFIED',
    });
  });

  it('rejects a local file changed between installation and lock recording', async () => {
    const root = createRoot();
    writeFileSync(join(root, 'src/chat.tsx'), 'tampered local file');

    await expect(
      buildInstalledRecord(createPlan(), root, undefined, clientReturning('trusted source')),
    ).rejects.toMatchObject({ code: 'INSTALLED_FILE_INTEGRITY_MISMATCH' });
  });

  it('rejects a planned file that is missing after installation', async () => {
    const root = createRoot();

    await expect(
      buildInstalledRecord(createPlan(), root, undefined, clientReturning('trusted source')),
    ).rejects.toBeInstanceOf(CliError);
    await expect(
      buildInstalledRecord(createPlan(), root, undefined, clientReturning('trusted source')),
    ).rejects.toMatchObject({ code: 'INSTALLED_FILE_MISSING' });
  });
});
