import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { CopyCommand } from '../../../../components/copy-command';
import { MarkdownDocument } from '../../../../components/markdown-document';
import { RecipeDetail } from '../../../../components/recipe-detail';
import {
  getPublicAsset,
  getPublicVersion,
  getPublicVersions,
  PublicRegistryError,
} from '../../../../lib/public-registry';
import styles from '../../../../styles/asset-detail.module.css';

export const dynamic = 'force-dynamic';

function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function valueText(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function titleCase(value: string): string {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join(' ');
}

export async function generateMetadata({
  params,
}: {
  readonly params: Promise<{ publisher: string; assetId: string[] }>;
}): Promise<Metadata> {
  const { publisher, assetId } = await params;
  try {
    const asset = await getPublicAsset(publisher, assetId.join('/'));
    const manifest = record(asset.manifest);
    return {
      title: valueText(manifest?.name) ?? asset.assetId,
      description:
        valueText(manifest?.description) ?? 'Public immutable asset in the Simplify registry.',
    };
  } catch {
    return { title: 'Asset' };
  }
}

export default async function AssetDetailPage({
  params,
  searchParams,
}: {
  readonly params: Promise<{ publisher: string; assetId: string[] }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ publisher, assetId }, query] = await Promise.all([params, searchParams]);
  let asset;
  try {
    asset = await getPublicAsset(publisher, assetId.join('/'));
  } catch (error) {
    if (error instanceof PublicRegistryError && error.code === 'not_found') notFound();
    return (
      <main className={styles.page}>
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <Link href="/" className={styles.brand}>
              <span className={styles.brandMark}>s</span> simplify
              <span className={styles.brandDot}>.dev</span>
            </Link>
            <Link href="/explore" className={styles.backLink}>
              Back to explore ↗
            </Link>
          </div>
        </header>
        <section className={styles.unavailable} role="alert">
          <span className={styles.warningMark}>!</span>
          <h1>Asset details are unavailable.</h1>
          <p>
            The registry could not return this public asset. Check the registry connection and try
            again.
          </p>
          <Link href="/explore">Return to the registry</Link>
        </section>
      </main>
    );
  }

  let versions: Awaited<ReturnType<typeof getPublicVersions>> = [];
  let versionsUnavailable = false;
  try {
    versions = await getPublicVersions(publisher, asset.assetId);
  } catch {
    versionsUnavailable = true;
  }

  const requestedVersion =
    typeof query.version === 'string' && query.version.length <= 128 ? query.version : undefined;
  const selectedVersion = requestedVersion ?? asset.latestVersion;
  if (
    requestedVersion &&
    !versionsUnavailable &&
    !versions.some((item) => item.version === selectedVersion)
  ) {
    notFound();
  }

  let publication: Awaited<ReturnType<typeof getPublicVersion>> | undefined;
  let versionUnavailable = false;
  try {
    publication = await getPublicVersion(publisher, asset.assetId, selectedVersion);
  } catch (error) {
    if (error instanceof PublicRegistryError && error.code === 'not_found') notFound();
    versionUnavailable = true;
  }

  const manifest = publication?.manifest ?? record(asset.manifest);
  if (!manifest) notFound();

  const name = valueText(manifest.name) ?? asset.assetId;
  const description =
    valueText(manifest.description) ??
    'A reusable software asset published to the Simplify registry.';
  const category = valueText(manifest.category) ?? 'asset';
  const status = valueText(manifest.status) ?? 'community';
  const license = valueText(manifest.license) ?? 'Not specified';
  const implementations = Array.isArray(manifest.implementations) ? manifest.implementations : [];
  const targets = Array.isArray(manifest.targets) ? manifest.targets : [];
  const documentation = record(manifest.documentation);
  const readmePath = valueText(documentation?.readme);
  const examplePaths = Array.isArray(documentation?.examples)
    ? documentation.examples.filter((item): item is string => typeof item === 'string')
    : [];
  const changelogPath = valueText(documentation?.changelog);
  const publishedFiles = new Map(publication?.files.map((file) => [file.path, file.content]) ?? []);
  const readmeContent = readmePath ? publishedFiles.get(readmePath) : undefined;
  const changelogContent = changelogPath ? publishedFiles.get(changelogPath) : undefined;
  const exampleFiles = examplePaths.flatMap((path) => {
    const content = publishedFiles.get(path);
    return content === undefined ? [] : [{ path, content }];
  });
  const preview = record(manifest.preview);
  const previewType = valueText(preview?.type);
  const previewEntry = valueText(preview?.entry) ?? valueText(preview?.path);
  const previewScenarios = Array.isArray(preview?.scenarios)
    ? preview.scenarios.flatMap((scenario) => {
        const value = record(scenario);
        const title = valueText(value?.title) ?? valueText(value?.name);
        return title ? [title] : [];
      })
    : [];
  const dependencies = record(manifest.dependencies);
  const registryDependencies = Array.isArray(dependencies?.registry) ? dependencies.registry : [];
  const packageDependencies = Array.isArray(dependencies?.packages) ? dependencies.packages : [];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brand} aria-label="Simplify home">
            <span className={styles.brandMark}>s</span>
            <span>
              simplify<span className={styles.brandDot}>.dev</span>
            </span>
          </Link>
          <nav className={styles.nav} aria-label="Main navigation">
            <Link href="/explore">Explore</Link>
            <Link href="/#how-it-works">How it works</Link>
          </nav>
          <Link href="/sign-in" className={styles.signIn}>
            Studio sign in ↗
          </Link>
        </div>
      </header>

      <div className={styles.breadcrumbs}>
        <Link href="/explore">Registry</Link>
        <span>/</span>
        <span>{publisher}</span>
        <span>/</span>
        <span>{asset.assetId}</span>
      </div>

      <section className={styles.hero}>
        <div className={styles.identity}>
          <div className={styles.kicker}>
            PUBLIC ASSET <span>·</span> {titleCase(category)}
          </div>
          <h1>{name}</h1>
          <p>{description}</p>
          <div className={styles.identityMeta}>
            <span className={styles.publisher}>
              Published by <b>{asset.publisher}</b>
            </span>
            <span className={styles.status}>{titleCase(status)}</span>
            <span className={styles.version}>v{asset.latestVersion}</span>
          </div>
        </div>
        <aside className={styles.releaseCard} aria-label="Latest published version">
          <div className={styles.releaseKicker}>
            {selectedVersion === asset.latestVersion ? 'LATEST RELEASE' : 'PUBLISHED VERSION'}
          </div>
          <div className={styles.releaseVersion}>v{selectedVersion}</div>
          <div className={styles.releaseDate}>
            {new Date(publication?.publishedAt ?? asset.publishedAt).toLocaleDateString('en', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              timeZone: 'UTC',
            })}
          </div>
          <div className={styles.releaseDivider} />
          <dl>
            <div>
              <dt>License</dt>
              <dd>{license}</dd>
            </div>
            <div>
              <dt>Integrity</dt>
              <dd title={publication?.artifactIntegrity ?? asset.artifactIntegrity}>
                {(publication?.artifactIntegrity ?? asset.artifactIntegrity).slice(0, 22)}…
              </dd>
            </div>
            <div>
              <dt>Artifact size</dt>
              <dd>{((publication?.artifactSize ?? asset.artifactSize) / 1024).toFixed(1)} KB</dd>
            </div>
          </dl>
        </aside>
      </section>

      <div className={styles.contentGrid}>
        <div className={styles.mainColumn}>
          {versionUnavailable ? (
            <section className={styles.panel} role="alert">
              <h2>Published files are temporarily unavailable.</h2>
              <p className={styles.muted}>
                The version metadata is available, but the registry could not return its immutable
                file payload. Try again shortly.
              </p>
            </section>
          ) : null}
          {category === 'recipes' ? (
            <RecipeDetail publisher={asset.publisher} manifest={manifest} />
          ) : null}
          <section className={styles.panel} id="documentation">
            <div className={styles.panelHeading}>
              <div>
                <div className={styles.kicker}>DOCUMENTATION</div>
                <h2>Usage and implementation notes</h2>
              </div>
              {readmePath ? <span>{readmePath}</span> : null}
            </div>
            {readmeContent ? (
              <MarkdownDocument content={readmeContent} />
            ) : (
              <p className={styles.muted}>
                {readmePath
                  ? 'The declared README was not included in this published artifact.'
                  : 'No README was declared for this asset.'}
              </p>
            )}
          </section>
          {exampleFiles.map((example) => (
            <section className={styles.panel} key={example.path}>
              <div className={styles.panelHeading}>
                <div>
                  <div className={styles.kicker}>EXAMPLE</div>
                  <h2>{example.path}</h2>
                </div>
              </div>
              <MarkdownDocument content={example.content} />
            </section>
          ))}
          {changelogPath ? (
            <section className={styles.panel}>
              <div className={styles.panelHeading}>
                <div>
                  <div className={styles.kicker}>CHANGELOG</div>
                  <h2>Release history notes</h2>
                </div>
                <span>{changelogPath}</span>
              </div>
              {changelogContent ? (
                <MarkdownDocument content={changelogContent} />
              ) : (
                <p className={styles.muted}>
                  The declared changelog was not included in this artifact.
                </p>
              )}
            </section>
          ) : null}
          <section className={styles.panel}>
            <div className={styles.panelHeading}>
              <div>
                <div className={styles.kicker}>COMPATIBILITY</div>
                <h2>Supported targets</h2>
              </div>
              <span>{targets.length} declared</span>
            </div>
            {targets.length > 0 ? (
              <div className={styles.targetGrid}>
                {targets.map((target, index) => {
                  const value = record(target);
                  const language = valueText(value?.language);
                  if (!language) return null;
                  const framework = valueText(value?.framework);
                  const runtime = valueText(value?.runtime);
                  const platform = valueText(value?.platform);
                  return (
                    <div className={styles.targetCard} key={index}>
                      <span className={styles.targetIcon}>⌘</span>
                      <div>
                        <b>{titleCase(language)}</b>
                        <small>
                          {[framework, runtime, platform].filter(Boolean).join(' · ') ||
                            'General target'}
                        </small>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className={styles.muted}>No targets were declared in the manifest.</p>
            )}
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeading}>
              <div>
                <div className={styles.kicker}>IMPLEMENTATION</div>
                <h2>Available implementations</h2>
              </div>
              <span>{implementations.length} declared</span>
            </div>
            {implementations.length > 0 ? (
              <div className={styles.implementationList}>
                {implementations.map((item, index) => {
                  const implementation = record(item);
                  const id = valueText(implementation?.id) ?? 'implementation';
                  const mode = valueText(implementation?.mode) ?? 'source';
                  const entry = valueText(implementation?.entry);
                  const target = record(implementation?.target);
                  const targetLabel = [
                    target?.language,
                    target?.framework,
                    target?.runtime,
                    target?.platform,
                  ]
                    .filter((part): part is string => typeof part === 'string')
                    .join(' · ');
                  return (
                    <div className={styles.implementation} key={`${id}-${index}`}>
                      <span className={styles.implementationIcon}>⌘</span>
                      <div className={styles.implementationBody}>
                        <b>{titleCase(id)}</b>
                        <small>{targetLabel || 'Target not specified'}</small>
                        {entry ? <code>{entry}</code> : null}
                      </div>
                      <span className={styles.mode}>{titleCase(mode)}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className={styles.muted}>No implementation details were declared.</p>
            )}
          </section>

          <section className={styles.panel}>
            <div className={styles.panelHeading}>
              <div>
                <div className={styles.kicker}>DEPENDENCIES</div>
                <h2>What it connects to</h2>
              </div>
            </div>
            {registryDependencies.length === 0 && packageDependencies.length === 0 ? (
              <p className={styles.muted}>This asset does not declare any dependencies.</p>
            ) : (
              <div className={styles.dependencyList}>
                {registryDependencies.map((item, index) => {
                  const dependency = record(item);
                  return (
                    <div key={index}>
                      <span className={styles.dependencyType}>REGISTRY</span>
                      <b>{valueText(dependency?.id) ?? 'Asset dependency'}</b>
                      <small>
                        {valueText(dependency?.version) ?? 'Version range not specified'}
                      </small>
                    </div>
                  );
                })}
                {packageDependencies.map((item, index) => {
                  const dependency = record(item);
                  return (
                    <div key={index}>
                      <span className={styles.dependencyType}>PACKAGE</span>
                      <b>{valueText(dependency?.name) ?? 'Package dependency'}</b>
                      <small>{valueText(dependency?.version) ?? 'Version not specified'}</small>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className={styles.sideColumn}>
          <section className={styles.sidePanel}>
            <div className={styles.kicker}>INSTALLATION</div>
            <h2>Inspect this exact release.</h2>
            <p>
              Remote project installation is not available yet. You can retrieve the immutable
              release payload and inspect its manifest and declared files from your terminal.
            </p>
            <p>
              Set <code>SIMPLIFY_REGISTRY_URL</code> to the registry API base URL before running the
              command.
            </p>
            <CopyCommand
              label="Copy immutable release inspection command"
              value={`curl -fsS "$SIMPLIFY_REGISTRY_URL/v1/public/assets/${encodeURIComponent(asset.publisher)}/${encodeURIComponent(asset.assetId)}/versions/${encodeURIComponent(selectedVersion)}" | jq '.publication'`}
            />
            <span className={styles.comingSoon}>Remote CLI installation · Not available yet</span>
          </section>
          {versions.length > 0 ? (
            <section className={styles.sidePanel}>
              <div className={styles.kicker}>RELEASE HISTORY</div>
              <h2>Published versions</h2>
              <nav className={styles.versionList} aria-label="Published versions">
                {versions.map((item) => (
                  <Link
                    key={item.version}
                    href={
                      item.version === asset.latestVersion
                        ? `/assets/${encodeURIComponent(asset.publisher)}/${asset.assetId.split('/').map(encodeURIComponent).join('/')}`
                        : `/assets/${encodeURIComponent(asset.publisher)}/${asset.assetId.split('/').map(encodeURIComponent).join('/')}?version=${encodeURIComponent(item.version)}`
                    }
                    aria-current={item.version === selectedVersion ? 'page' : undefined}
                    className={
                      item.version === selectedVersion
                        ? styles.versionLinkActive
                        : styles.versionLink
                    }
                  >
                    <span>v{item.version}</span>
                    <small>
                      {new Date(item.publishedAt).toLocaleDateString('en', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        timeZone: 'UTC',
                      })}
                    </small>
                  </Link>
                ))}
              </nav>
              {versionsUnavailable ? (
                <p className={styles.muted}>Version history is temporarily unavailable.</p>
              ) : null}
            </section>
          ) : null}
          <section className={styles.sidePanel}>
            <div className={styles.kicker}>PREVIEW</div>
            <h2>{previewType ? titleCase(previewType) : 'Preview not declared'}</h2>
            {previewEntry ? (
              <div className={styles.provenance}>
                <span>Version-bound entry</span>
                <code>{previewEntry}</code>
              </div>
            ) : null}
            {previewScenarios.length > 0 ? (
              <ul className={styles.previewScenarios}>
                {previewScenarios.map((scenario) => (
                  <li key={scenario}>{scenario}</li>
                ))}
              </ul>
            ) : null}
            <p>
              {previewEntry && publication?.files.some((file) => file.path === previewEntry)
                ? 'The preview source is included in this immutable release. Isolated preview execution is not enabled yet.'
                : 'No executable preview is available for this published version.'}
            </p>
          </section>
          <section className={styles.sidePanel}>
            <div className={styles.kicker}>SOURCE PROVENANCE</div>
            <h2>Immutable artifact</h2>
            <p>Published source is retained independently of the repository's current state.</p>
            <div className={styles.provenance}>
              <span>Manifest</span>
              <code>{publication?.manifestPath ?? asset.manifestPath}</code>
              <span>Version</span>
              <b>{selectedVersion}</b>
            </div>
          </section>
        </aside>
      </div>

      <footer className={styles.footer}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandMark}>s</span>
          <span>
            simplify<span className={styles.brandDot}>.dev</span>
          </span>
        </Link>
        <Link href="/explore">Back to public registry ↑</Link>
      </footer>
    </main>
  );
}
