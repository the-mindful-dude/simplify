/**
 * Provider-neutral repository source contracts.
 *
 * A source context is deliberately opaque to the contract. Each provider owns
 * its credential and authorization context while exposing the same immutable
 * revision and file-reading semantics to publication workflows.
 */
export interface SourceRepositoryLocator {
  readonly repositoryId: string;
  readonly owner: string;
  readonly name: string;
}

export interface SourceRepositoryIdentity extends SourceRepositoryLocator {
  readonly url: string;
}

export interface SourceRepositoryRevision {
  readonly repository: SourceRepositoryIdentity;
  readonly requestedRef: string;
  readonly commitSha: string;
}

export interface RepositorySourceProvider<TContext = unknown> {
  /** Resolve a mutable ref exactly once and return its immutable commit. */
  resolveRevision(input: {
    readonly context: TContext;
    readonly repository: SourceRepositoryLocator;
    readonly ref: string;
  }): Promise<SourceRepositoryRevision>;

  /** Revalidate the captured repository identity before a batch of source reads. */
  verifyRepository(input: {
    readonly context: TContext;
    readonly repository: SourceRepositoryIdentity;
  }): Promise<void>;

  /** Read one explicit relative path at the already-resolved commit. */
  readFile(input: {
    readonly context: TContext;
    readonly repository: SourceRepositoryIdentity;
    readonly commitSha: string;
    readonly path: string;
  }): Promise<string>;
}
