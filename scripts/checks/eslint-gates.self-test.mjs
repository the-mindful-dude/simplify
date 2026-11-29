#!/usr/bin/env node
/**
 * Self-test for the F2 ESLint gates (T-022).
 *
 * Lints synthetic snippets at repository-relative paths through the committed
 * flat config. No fixture files are created or modified, and no diagnostic is
 * suppressed: a case passes only when the expected rule reports at error
 * severity (or, for allowed cases, reports no watched rule at all).
 *
 * Usage: node scripts/checks/eslint-gates.self-test.mjs
 */
import { ESLint } from 'eslint';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(scriptPath), '..', '..');
const watchedRules = new Set([
  'no-restricted-imports',
  'no-restricted-syntax',
  'simplify-gates/no-hex-literals',
]);

const cases = [
  {
    name: 'cmdk is rejected outside packages/ui/src',
    filePath: 'apps/web/components/palette.tsx',
    code: "import { Command } from 'cmdk';\nexport { Command };\n",
    expect: 'no-restricted-imports',
  },
  {
    name: 'cmdk subpaths are rejected in modules',
    filePath: 'modules/app/src/palette.ts',
    code: "import { Command } from 'cmdk/dynamic';\nexport { Command };\n",
    expect: 'no-restricted-imports',
  },
  {
    name: 'Radix is rejected outside packages/ui/src',
    filePath: 'modules/registry/src/menu.ts',
    code: "import * as Menu from '@radix-ui/react-context-menu';\nexport { Menu };\n",
    expect: 'no-restricted-imports',
  },
  {
    name: 'lucide icon subpaths are rejected outside packages/ui/src',
    filePath: 'apps/web/components/icon.tsx',
    code: "import { Home } from 'lucide-react/icons/Home';\nexport { Home };\n",
    expect: 'no-restricted-imports',
  },
  {
    name: 'Radix is rejected in packages/ui outside src',
    filePath: 'packages/ui/test/dialog.test.ts',
    code: "import * as Dialog from '@radix-ui/react-dialog';\nexport { Dialog };\n",
    expect: 'no-restricted-imports',
  },
  {
    name: 'framer-motion is rejected in packages/ui/src',
    filePath: 'packages/ui/src/index.ts',
    code: "import { motion } from 'framer-motion';\nexport { motion };\n",
    expect: 'no-restricted-imports',
  },
  {
    name: 'motion subpaths are rejected in packages/ui/src',
    filePath: 'packages/ui/src/animations.ts',
    code: "import { motion } from 'motion/react';\nexport { motion };\n",
    expect: 'no-restricted-imports',
  },
  {
    name: 'native button is rejected in apps/web',
    filePath: 'apps/web/components/card.tsx',
    code: 'export const Card = () => <button>Open</button>;\n',
    expect: 'no-restricted-syntax',
  },
  {
    name: 'native anchor is rejected in modules',
    filePath: 'modules/registry/src/link.tsx',
    code: 'export const Link = () => <a href="/">Home</a>;\n',
    expect: 'no-restricted-syntax',
  },
  {
    name: 'hex literal is rejected in apps/web',
    filePath: 'apps/web/lib/theme.ts',
    code: "export const accent = '#E79A70';\n",
    expect: 'simplify-gates/no-hex-literals',
  },
  {
    name: 'hex literal is rejected in packages/ui/src',
    filePath: 'packages/ui/src/primitives/Button/Button.tsx',
    code: "export const accent = '#E79A70';\n",
    expect: 'simplify-gates/no-hex-literals',
  },
  {
    name: 'cross-package internal import remains rejected in packages/ui/src',
    filePath: 'packages/ui/src/index.ts',
    code: "import { thing } from '@simplify-dev/registry/internal/thing';\nexport { thing };\n",
    expect: 'no-restricted-imports',
  },
  {
    name: 'cmdk is allowed in packages/ui/src',
    filePath: 'packages/ui/src/overlays/CommandPalette/CommandPalette.tsx',
    code: "import { Command } from 'cmdk';\nexport { Command };\n",
    expect: null,
  },
  {
    name: 'Radix is allowed in packages/ui/src',
    filePath: 'packages/ui/src/overlays/Dialog/Dialog.tsx',
    code: "import * as Dialog from '@radix-ui/react-dialog';\nexport { Dialog };\n",
    expect: null,
  },
  {
    name: 'lucide-react is allowed in packages/ui/src',
    filePath: 'packages/ui/src/primitives/Icon/Icon.tsx',
    code: "import { Home } from 'lucide-react';\nexport { Home };\n",
    expect: null,
  },
  {
    name: 'motion is allowed in modules/app',
    filePath: 'modules/app/src/shell.ts',
    code: "import { motion } from 'motion/react';\nexport { motion };\n",
    expect: null,
  },
  {
    name: 'the design-system public entry is allowed in apps/web',
    filePath: 'apps/web/components/card.tsx',
    code: "import { Card } from '@simplify-dev/ui';\nexport { Card };\n",
    expect: null,
  },
];

const eslint = new ESLint({ cwd: repoRoot });

let failures = 0;
for (const testCase of cases) {
  const [result] = await eslint.lintText(testCase.code, {
    filePath: path.join(repoRoot, testCase.filePath),
  });
  const messages = (result?.messages ?? []).filter((message) => watchedRules.has(message.ruleId));
  const matching = messages.filter((message) => message.ruleId === testCase.expect);
  const passed =
    testCase.expect === null
      ? messages.length === 0
      : matching.length > 0 && matching.every((message) => message.severity === 2);

  if (!passed) {
    failures += 1;
  }
  process.stdout.write(
    `${passed ? 'PASS' : 'FAIL'} ${testCase.name} ` +
      `(expected ${testCase.expect ?? 'no watched diagnostic'}, ` +
      `got ${messages.map((message) => `${message.ruleId}@${message.severity}`).join(', ') || 'none'})\n`,
  );
}

process.stdout.write(`eslint-gates self-test: ${cases.length} cases, ${failures} failure(s)\n`);
process.exitCode = failures === 0 ? 0 : 1;
