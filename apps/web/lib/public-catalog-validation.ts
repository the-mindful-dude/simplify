import type { PublicAssetCategory, PublicAssetSummary, PublicAssetTarget } from './public-registry';

const CATEGORIES = new Set<PublicAssetCategory>([
  'ui',
  'blocks',
  'logic',
  'integrations',
  'recipes',
  'templates',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isTarget(value: unknown): value is PublicAssetTarget {
  if (!isRecord(value)) return false;
  return (
    typeof value.language === 'string' &&
    value.language.length > 0 &&
    (value.framework === undefined || typeof value.framework === 'string') &&
    (value.platform === undefined || typeof value.platform === 'string') &&
    (value.runtime === undefined ||
      value.runtime === 'browser' ||
      value.runtime === 'server' ||
      value.runtime === 'node' ||
      value.runtime === 'edge')
  );
}

export function parsePublicAssetSummary(value: unknown): PublicAssetSummary | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== 'string' ||
    !/^(?:[a-z0-9][a-z0-9._-]*\/){1,2}[a-z0-9][a-z0-9._-]*$/i.test(value.id) ||
    typeof value.publisher !== 'string' ||
    value.publisher.length === 0 ||
    value.publisher.length > 256 ||
    typeof value.name !== 'string' ||
    value.name.length === 0 ||
    typeof value.description !== 'string' ||
    typeof value.version !== 'string' ||
    value.version.length === 0 ||
    typeof value.status !== 'string' ||
    typeof value.license !== 'string' ||
    typeof value.artifactIntegrity !== 'string' ||
    !/^sha256-[A-Za-z0-9+/]{43}=$/.test(value.artifactIntegrity) ||
    !Number.isSafeInteger(value.artifactSize) ||
    (value.artifactSize as number) < 0 ||
    typeof value.publishedAt !== 'string' ||
    Number.isNaN(Date.parse(value.publishedAt)) ||
    !CATEGORIES.has(value.category as PublicAssetCategory) ||
    !Array.isArray(value.targets) ||
    !value.targets.every(isTarget)
  ) {
    return null;
  }

  return {
    id: value.id,
    category: value.category as PublicAssetCategory,
    name: value.name,
    description: value.description,
    version: value.version,
    publisher: value.publisher,
    status: value.status,
    targets: value.targets,
    license: value.license,
    artifactIntegrity: value.artifactIntegrity,
    artifactSize: value.artifactSize as number,
    publishedAt: value.publishedAt,
  };
}
