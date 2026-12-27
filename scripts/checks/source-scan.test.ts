import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  collectSourceFiles,
  evaluateFile,
  exitCodeForFindings,
  isEnforcedRule,
} from './boundaries.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

describe('F2 source scan', () => {
  it('reports no enforced forbidden edges in repository source', () => {
    const enforced = collectSourceFiles().flatMap((sourcePath) =>
      evaluateFile({
        sourcePath,
        text: readFileSync(path.join(repoRoot, sourcePath), 'utf8'),
      })
        .filter((finding) => isEnforcedRule(finding.rule))
        .map((finding) => `${sourcePath}:${finding.line} ${finding.rule} -> ${finding.specifier}`),
    );

    expect(enforced).toEqual([]);
  });

  it('treats F2 findings as errors and legacy findings as report-only', () => {
    expect(isEnforcedRule('f2-ui-engine-import')).toBe(true);
    expect(isEnforcedRule('f2-token-framework-import')).toBe(true);
    expect(isEnforcedRule('packages-to-modules')).toBe(false);
    expect(exitCodeForFindings([{ rule: 'packages-to-modules' }])).toBe(0);
    expect(exitCodeForFindings([{ rule: 'f2-ui-engine-import' }])).toBe(1);
  });
});
