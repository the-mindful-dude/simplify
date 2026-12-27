import type { AssetCategory } from '@simplify-dev/schemas';
import { createConfiguredRegistryClient } from './project-context.js';
import type { Command } from './index.js';
import { CliError, info } from '../cli.js';
import { parseOptionalString } from './project-context.js';

const CATEGORIES: readonly AssetCategory[] = [
  'ui',
  'blocks',
  'logic',
  'integrations',
  'recipes',
  'templates',
];

export const searchCommand: Command = {
  name: 'search',
  description: 'Search public assets in the configured Simplify registry.',
  options: [
    { name: 'category', type: 'string', description: 'Filter by asset category.' },
    { name: 'publisher', type: 'string', description: 'Filter by publisher.' },
    { name: 'limit', type: 'string', description: 'Maximum number of results (1–50).' },
  ],
  handler: async (context) => {
    const query = context.args.join(' ').trim();
    if (!query) {
      throw new CliError(
        'Provide a search query. Usage: simplify search <query> [options]',
        'MISSING_ARGUMENT',
      );
    }

    const categoryValue = parseOptionalString(context.options.category);
    if (categoryValue && !CATEGORIES.includes(categoryValue as AssetCategory)) {
      throw new CliError(
        `Invalid category "${categoryValue}". Expected: ${CATEGORIES.join(', ')}.`,
        'INVALID_CATEGORY',
      );
    }
    const publisher = parseOptionalString(context.options.publisher);
    if (
      publisher &&
      (!/^[a-z0-9](?:[a-z0-9.-]{0,254}[a-z0-9])?$/.test(publisher) || publisher.includes('..'))
    ) {
      throw new CliError('Publisher must be a lowercase publisher slug.', 'INVALID_PUBLISHER');
    }
    const rawLimit = parseOptionalString(context.options.limit) ?? '20';
    if (!/^[1-9][0-9]*$/.test(rawLimit) || Number(rawLimit) > 50) {
      throw new CliError('Limit must be an integer between 1 and 50.', 'INVALID_LIMIT');
    }

    const client = createConfiguredRegistryClient();
    const results = await client.searchAssets({
      query,
      ...(categoryValue ? { category: categoryValue as AssetCategory } : {}),
      ...(publisher ? { publisher } : {}),
      limit: Number(rawLimit),
    });

    if (context.json) {
      console.log(JSON.stringify({ query, count: results.length, assets: results }, null, 2));
      return;
    }
    if (results.length === 0) {
      info(`No public assets matched "${query}".`, false);
      return;
    }

    info(`Found ${results.length} public asset(s) for "${query}":`, false);
    for (const asset of results) {
      info(`  @${asset.publisher}/${asset.id}  ${asset.version}  ${asset.status}`, false);
      info(`    ${asset.name} — ${asset.description}`, false);
    }
    info('Install with: simplify add @publisher/category/name', false);
  },
};
