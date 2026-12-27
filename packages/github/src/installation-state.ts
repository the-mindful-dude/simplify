import { createHash, randomBytes } from 'node:crypto';
export interface GitHubInstallationState {
  readonly stateHash: string;
  readonly organizationId: string;
  readonly userId: string;
  readonly expiresAt: string;
}
export interface GitHubInstallationStateStore {
  create(state: GitHubInstallationState): Promise<void>;
  consume(
    stateHash: string,
    now: string,
  ): Promise<Omit<GitHubInstallationState, 'stateHash'> | undefined>;
}
export interface GitHubInstallationStateServiceOptions {
  readonly store: GitHubInstallationStateStore;
  readonly now?: () => Date;
  readonly createState?: () => string;
  readonly lifetimeMs?: number;
}
export function hashGitHubInstallationState(state: string): string {
  return createHash('sha256').update(state, 'utf8').digest('hex');
}
export function buildGitHubAppInstallationUrl(appSlug: string, state: string): string {
  const slug = appSlug.trim();
  if (!/^[a-z0-9-]{1,100}$/i.test(slug))
    throw new Error('GITHUB_APP_SLUG must be a valid GitHub App slug.');
  const url = new URL(`https://github.com/apps/${slug}/installations/new`);
  url.searchParams.set('state', state);
  return url.toString();
}
export class GitHubInstallationStateService {
  private readonly store: GitHubInstallationStateStore;
  private readonly now: () => Date;
  private readonly createState: () => string;
  private readonly lifetimeMs: number;
  constructor(options: GitHubInstallationStateServiceOptions) {
    this.store = options.store;
    this.now = options.now ?? (() => new Date());
    this.createState = options.createState ?? (() => randomBytes(32).toString('base64url'));
    this.lifetimeMs = options.lifetimeMs ?? 600_000;
    if (
      !Number.isSafeInteger(this.lifetimeMs) ||
      this.lifetimeMs < 60_000 ||
      this.lifetimeMs > 900_000
    )
      throw new Error(
        'GitHub installation state lifetime must be between one and fifteen minutes.',
      );
  }
  async create(input: {
    readonly organizationId: string;
    readonly userId: string;
  }): Promise<string> {
    const organizationId = input.organizationId.trim(),
      userId = input.userId.trim();
    if (!organizationId || organizationId.length > 128 || !userId || userId.length > 128)
      throw new Error(
        'Valid organization and user IDs are required to start GitHub App installation.',
      );
    const state = this.createState();
    if (!/^[A-Za-z0-9_-]{32,128}$/.test(state))
      throw new Error('The GitHub installation state generator returned an invalid value.');
    const now = this.now();
    await this.store.create({
      stateHash: hashGitHubInstallationState(state),
      organizationId,
      userId,
      expiresAt: new Date(now.getTime() + this.lifetimeMs).toISOString(),
    });
    return state;
  }
  async consume(state: string): Promise<Omit<GitHubInstallationState, 'stateHash'> | undefined> {
    if (!/^[A-Za-z0-9_-]{32,128}$/.test(state)) return undefined;
    return this.store.consume(hashGitHubInstallationState(state), this.now().toISOString());
  }
}
