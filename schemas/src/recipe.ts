import type { JsonSchema } from './json-schema.js';

/**
 * Declarative composition metadata for a recipe asset.
 * Referenced assets remain independently published and installed.
 */
export interface RecipeComponent {
  readonly id: string;
  readonly version: string;
  readonly role: string;
  readonly optional?: boolean;
  readonly order: number;
  readonly provides?: readonly string[];
  readonly requires?: readonly string[];
}

export interface RecipeCapabilityBinding {
  readonly capability: string;
  readonly consumer: string;
  readonly provider: string;
}

export interface RecipeConfigurationInput {
  readonly key: string;
  readonly description: string;
  readonly required: boolean;
  readonly secret?: boolean;
  readonly example?: string;
}

export interface RecipeSetupStep {
  readonly id: string;
  readonly title: string;
  readonly order: number;
  readonly kind: 'manual' | 'configuration' | 'package';
  readonly description: string;
}

export interface RecipeComposition {
  readonly purpose: string;
  readonly outcome: string;
  readonly audience: string;
  readonly components: readonly RecipeComponent[];
  readonly bindings: readonly RecipeCapabilityBinding[];
  readonly alternatives: readonly {
    readonly capability: string;
    readonly componentIds: readonly string[];
  }[];
  readonly configuration: readonly RecipeConfigurationInput[];
  readonly setup: readonly RecipeSetupStep[];
}

export interface RecipeDocumentation {
  readonly overview: string;
  readonly architecture: string;
  readonly included: string;
  readonly prerequisites: string;
  readonly installation: string;
  readonly configuration: string;
  readonly interactions: string;
  readonly usage: string;
  readonly customization: string;
  readonly replacement: string;
  readonly troubleshooting: string;
  readonly security: string;
  readonly upgrades: string;
}

const slug = { type: 'string', pattern: '^[a-z][a-z0-9.-]*$' } as const;
const assetReference = {
  type: 'string',
  pattern:
    '^(?:@[a-z0-9](?:[a-z0-9.-]{0,253}[a-z0-9])?/)?(ui|blocks|logic|integrations|recipes|templates)/[a-z0-9][a-z0-9-]*$',
} as const;

export const recipeCompositionSchema = {
  type: 'object',
  additionalProperties: false,
  required: [
    'purpose',
    'outcome',
    'audience',
    'components',
    'bindings',
    'alternatives',
    'configuration',
    'setup',
  ],
  properties: {
    purpose: { type: 'string', minLength: 1 },
    outcome: { type: 'string', minLength: 1 },
    audience: { type: 'string', minLength: 1 },
    components: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'version', 'role', 'order'],
        properties: {
          id: assetReference,
          version: { type: 'string', minLength: 1 },
          role: slug,
          optional: { type: 'boolean' },
          order: { type: 'integer', minimum: 0 },
          provides: { type: 'array', items: slug, uniqueItems: true },
          requires: { type: 'array', items: slug, uniqueItems: true },
        },
      },
    },
    bindings: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['capability', 'consumer', 'provider'],
        properties: {
          capability: slug,
          consumer: assetReference,
          provider: assetReference,
        },
      },
    },
    alternatives: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['capability', 'componentIds'],
        properties: {
          capability: slug,
          componentIds: { type: 'array', minItems: 1, items: assetReference, uniqueItems: true },
        },
      },
    },
    configuration: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['key', 'description', 'required'],
        properties: {
          key: { type: 'string', pattern: '^[A-Z][A-Z0-9_]*$' },
          description: { type: 'string', minLength: 1 },
          required: { type: 'boolean' },
          secret: { type: 'boolean' },
          example: { type: 'string' },
        },
      },
    },
    setup: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'title', 'order', 'kind', 'description'],
        properties: {
          id: slug,
          title: { type: 'string', minLength: 1 },
          order: { type: 'integer', minimum: 0 },
          kind: { type: 'string', enum: ['manual', 'configuration', 'package'] },
          description: { type: 'string', minLength: 1 },
        },
      },
    },
  },
} satisfies JsonSchema;

export const recipeDocumentationSchema = {
  type: 'object',
  additionalProperties: false,
  required: [
    'overview',
    'architecture',
    'included',
    'prerequisites',
    'installation',
    'configuration',
    'interactions',
    'usage',
    'customization',
    'replacement',
    'troubleshooting',
    'security',
    'upgrades',
  ],
  properties: {
    overview: { type: 'string', minLength: 1 },
    architecture: { type: 'string', minLength: 1 },
    included: { type: 'string', minLength: 1 },
    prerequisites: { type: 'string', minLength: 1 },
    installation: { type: 'string', minLength: 1 },
    configuration: { type: 'string', minLength: 1 },
    interactions: { type: 'string', minLength: 1 },
    usage: { type: 'string', minLength: 1 },
    customization: { type: 'string', minLength: 1 },
    replacement: { type: 'string', minLength: 1 },
    troubleshooting: { type: 'string', minLength: 1 },
    security: { type: 'string', minLength: 1 },
    upgrades: { type: 'string', minLength: 1 },
  },
} satisfies JsonSchema;
