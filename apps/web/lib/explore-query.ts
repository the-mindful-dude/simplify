import type { PublicAssetCategory } from './public-registry';

export const EXPLORE_CATEGORIES: readonly {
  readonly value: PublicAssetCategory | '';
  readonly label: string;
}[] = [
  { value: '', label: 'All categories' },
  { value: 'ui', label: 'UI components' },
  { value: 'blocks', label: 'Blocks' },
  { value: 'logic', label: 'Logic' },
  { value: 'integrations', label: 'Integrations' },
  { value: 'recipes', label: 'Recipes' },
  { value: 'templates', label: 'Templates' },
];

export interface ExploreQuery {
  readonly query: string;
  readonly publisher: string;
  readonly category: PublicAssetCategory | undefined;
  readonly cursor: string;
}

export type ExploreSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : '';
}

export function parseExploreQuery(params: ExploreSearchParams): ExploreQuery {
  const query = first(params.q).trim().slice(0, 100);
  const publisher = first(params.publisher).trim().slice(0, 256);
  const rawCategory = first(params.category);
  const category = EXPLORE_CATEGORIES.some(
    (item) => item.value !== '' && item.value === rawCategory,
  )
    ? (rawCategory as PublicAssetCategory)
    : undefined;

  return {
    query,
    publisher,
    category,
    cursor: first(params.cursor).slice(0, 2048),
  };
}

export function buildExploreHref(
  filters: Pick<ExploreQuery, 'query' | 'publisher' | 'category'>,
  cursor: string,
): string {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.publisher) params.set('publisher', filters.publisher);
  if (filters.category) params.set('category', filters.category);
  if (cursor) params.set('cursor', cursor);
  const search = params.toString();
  return search ? `/explore?${search}` : '/explore';
}
