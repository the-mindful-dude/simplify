import type {
  ConfigurationChange,
  EnvironmentVariable,
  InstallationMode,
  PackageDependency,
  ProjectConfiguration,
  RecipeComponent,
  RecipeComposition,
  SetupStep,
} from '@simplify-dev/schemas';
import type { RegistryClient } from '@simplify-dev/registry';
import type { ProjectDetectionResult } from '../detection/types.js';

export type FileConflictStatus =
  'unchanged' | 'modified' | 'missing' | 'user-owned' | 'new' | 'dependency';

export interface FileChange {
  readonly source: string;
  readonly target: string;
  readonly assetId: string;
  readonly status: FileConflictStatus;
  readonly exists: boolean;
}

export type RecipePlanComponent = RecipeComponent & { readonly resolvedVersion: string };

export interface RecipeInstallationPlan {
  readonly purpose: string;
  readonly outcome: string;
  readonly audience: string;
  readonly components: readonly RecipePlanComponent[];
  readonly bindings: RecipeComposition['bindings'];
  readonly alternatives: RecipeComposition['alternatives'];
  readonly configuration: RecipeComposition['configuration'];
  readonly setup: RecipeComposition['setup'];
}

export interface InstallationPlan {
  readonly assetId: string;
  readonly version: string;
  readonly installationMode: InstallationMode;
  readonly resolvedAssets: readonly {
    readonly id: string;
    readonly version: string;
    readonly category: string;
  }[];
  readonly fileChanges: readonly FileChange[];
  readonly packageDependencies: readonly PackageDependency[];
  readonly environmentVariables: readonly EnvironmentVariable[];
  readonly configurationChanges: readonly ConfigurationChange[];
  readonly setupSteps: readonly SetupStep[];
  /** Present only when the requested root asset is a recipe. */
  readonly recipe?: RecipeInstallationPlan;
  readonly dryRun: boolean;
}

export interface PlannerOptions {
  readonly assetId: string;
  readonly version?: string;
  readonly mode?: InstallationMode;
  readonly dryRun?: boolean;
  readonly targetPath?: string;
  readonly cwd?: string;
  /** Reuse the caller's registry session across planning and artifact retrieval. */
  readonly client?: RegistryClient;
}

export interface PlanSummary {
  readonly assetId: string;
  readonly version: string;
  readonly mode: InstallationMode;
  readonly fileCount: number;
  readonly newFileCount: number;
  readonly conflictCount: number;
  readonly packageCount: number;
  readonly envVarCount: number;
  readonly setupStepCount: number;
  readonly dryRun: boolean;
}

export type { ProjectConfiguration };
export type { ProjectDetectionResult };
