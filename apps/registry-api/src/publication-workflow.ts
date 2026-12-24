import type { GitHubPublicationSourceService } from '@simplify-dev/github';
import type {
  AssetPublicationCandidate,
  PublicationStore,
  PublishAssetVersionResult,
} from '@simplify-dev/server-persistence/server';

export interface PublishAssetRequest {
  readonly organizationId: string;
  readonly actorId: string;
  readonly accountConnectionId: string;
  readonly repositoryId: string;
  readonly owner: string;
  readonly name: string;
  readonly ref: string;
  readonly manifestPath: string;
}

/**
 * Coordinates explicit publication without moving GitHub or database concerns
 * into the registry API's HTTP layer.
 */
export class PublicationWorkflowService {
  private readonly source: GitHubPublicationSourceService;
  private readonly store: PublicationStore;

  constructor(options: {
    readonly source: GitHubPublicationSourceService;
    readonly store: PublicationStore;
  }) {
    this.source = options.source;
    this.store = options.store;
  }

  async publish(request: PublishAssetRequest): Promise<PublishAssetVersionResult> {
    const snapshot = await this.source.resolve({
      organizationId: request.organizationId,
      accountConnectionId: request.accountConnectionId,
      repositoryId: request.repositoryId,
      owner: request.owner,
      name: request.name,
      ref: request.ref,
      manifestPaths: [request.manifestPath],
      actorId: request.actorId,
    });

    const bundles = await this.source.readAssetBundles(snapshot);
    if (bundles.length !== 1) {
      throw new Error('An explicit asset publication must resolve exactly one manifest.');
    }

    const bundle = bundles[0]!;
    const manifest = bundle.manifest;
    const assetId = manifest.id;
    const version = manifest.version;
    const publisher = manifest.publisher;
    if (
      typeof assetId !== 'string' ||
      typeof version !== 'string' ||
      typeof publisher !== 'string'
    ) {
      throw new Error('The validated asset manifest is missing its publication identity.');
    }

    const candidate: AssetPublicationCandidate = {
      organizationId: snapshot.organizationId,
      assetId,
      version,
      publisher,
      actorUserId: snapshot.actorId,
      source: {
        accountConnectionId: snapshot.accountConnectionId,
        repositoryId: snapshot.repositoryId,
        owner: snapshot.owner,
        name: snapshot.name,
        url: snapshot.url,
        requestedRef: snapshot.requestedRef,
        commitSha: snapshot.commitSha,
      },
      manifestPath: bundle.manifestPath,
      manifest,
      files: bundle.files,
    };

    return this.store.publish(candidate);
  }
}
