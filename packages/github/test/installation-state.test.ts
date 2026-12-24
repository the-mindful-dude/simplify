import { describe, expect, it, vi } from 'vitest';
import {
  buildGitHubAppInstallationUrl,
  GitHubInstallationStateService,
  hashGitHubInstallationState,
} from '../src/installation-state.js';
import type {
  GitHubInstallationState,
  GitHubInstallationStateStore,
} from '../src/installation-state.js';
class MemoryStore implements GitHubInstallationStateStore {
  readonly records = new Map<string, GitHubInstallationState>();
  async create(state: GitHubInstallationState) {
    this.records.set(state.stateHash, state);
  }
  async consume(hash: string, now: string) {
    const state = this.records.get(hash);
    if (!state || state.expiresAt <= now) return undefined;
    this.records.delete(hash);
    return {
      organizationId: state.organizationId,
      userId: state.userId,
      expiresAt: state.expiresAt,
    };
  }
}
describe('GitHub App installation state', () => {
  it('stores only a hash and consumes a short-lived state exactly once', async () => {
    const store = new MemoryStore();
    const service = new GitHubInstallationStateService({
      store,
      now: () => new Date('2026-12-23T12:00:00.000Z'),
      createState: () => 'A'.repeat(43),
    });
    const state = await service.create({ organizationId: 'org_1', userId: 'user_1' });
    expect(store.records.has(state)).toBe(false);
    expect(store.records.get(hashGitHubInstallationState(state))).toMatchObject({
      organizationId: 'org_1',
      userId: 'user_1',
      expiresAt: '2026-12-23T12:10:00.000Z',
    });
    await expect(service.consume(state)).resolves.toMatchObject({
      organizationId: 'org_1',
      userId: 'user_1',
    });
    await expect(service.consume(state)).resolves.toBeUndefined();
  });
  it('rejects malformed state without accessing persistence', async () => {
    const store = new MemoryStore();
    const consume = vi.spyOn(store, 'consume');
    await expect(
      new GitHubInstallationStateService({ store }).consume('invalid state'),
    ).resolves.toBeUndefined();
    expect(consume).not.toHaveBeenCalled();
  });
  it('builds a GitHub App installation URL and rejects invalid slugs', () => {
    expect(buildGitHubAppInstallationUrl('simplify-dev', 'A'.repeat(43))).toBe(
      `https://github.com/apps/simplify-dev/installations/new?state=${'A'.repeat(43)}`,
    );
    expect(() => buildGitHubAppInstallationUrl('https://evil.example', 'state')).toThrow(
      'valid GitHub App slug',
    );
  });
});
