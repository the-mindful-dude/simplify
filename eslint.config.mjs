import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import noHexLiterals from './scripts/checks/eslint/no-hex-literals.mjs';

// ADR-014: native controls belong in @simplify-dev/ui, not app/module source.
// packages/ui/src is deliberately outside these file patterns.
const restrictedIntrinsicSelectors = [
  'select',
  'option',
  'input',
  'textarea',
  'button',
  'a',
  'dialog',
  'details',
  'summary',
].map((tag) => ({
  selector: `JSXOpeningElement[name.name='${tag}']`,
  message: `Use the @simplify-dev/ui component instead of the native <${tag}> element (ADR-014).`,
}));

// Cross-package internal paths are always forbidden, including inside packages/ui/src.
const baseRestrictedImportPatterns = [
  {
    // Only package-qualified specifiers cross a package boundary; a relative
    // `../internal/...` import stays inside its own package and is that
    // package's private implementation detail. ESLint matches `group` with
    // gitignore semantics (`allowRelativePaths`), which cannot reliably
    // distinguish `./` and `../` from package names, so anchor on the raw
    // specifier with a regex instead.
    regex: '^(?!\\.{1,2}/)(?:@[^/]+/[^/]+/|[^./][^/]*/)internal/',
    message: 'Do not import another package internal path. Use its public entry point.',
  },
];

// ADR-014 / DECISION-F2-UI: third-party UI engines are confined to packages/ui/src/**.
// Regexes cover bare specifiers and every subpath (including icon/dynamic entries).
const thirdPartyUiImportPatterns = [
  {
    regex: '^cmdk(?:/|$)',
    message: 'cmdk imports are confined to packages/ui/src/**; consume @simplify-dev/ui instead.',
  },
  {
    regex: '^@radix-ui/',
    message: 'Radix imports are confined to packages/ui/src/**; consume @simplify-dev/ui instead.',
  },
  {
    regex: '^lucide-react(?:/|$)',
    message:
      'lucide-react imports are confined to packages/ui/src/**; consume @simplify-dev/ui instead.',
  },
];

// ADR-009: Motion for React belongs to modules/app only; packages/ui uses CSS transitions.
const motionImportPatterns = [
  {
    regex: '^(?:framer-motion|motion)(?:/|$)',
    message:
      'Motion imports are reserved for modules/app (ADR-009); packages/ui must not import Motion.',
  },
];

export default tseslint.config(
  {
    ignores: [
      '**/.next/**',
      '**/.turbo/**',
      '**/coverage/**',
      '**/dist/**',
      '**/node_modules/**',
      '**/next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...baseRestrictedImportPatterns,
            ...thirdPartyUiImportPatterns,
            ...motionImportPatterns,
          ],
        },
      ],
    },
  },
  {
    // ADR-014: the only files allowed to import third-party UI engines.
    // The internal-path ban and the Motion ban are preserved at error severity.
    files: ['packages/ui/src/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [...baseRestrictedImportPatterns, ...motionImportPatterns],
        },
      ],
    },
  },
  {
    // ADR-009: modules/app is the only approved Motion consumer.
    files: ['modules/app/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [...baseRestrictedImportPatterns, ...thirdPartyUiImportPatterns],
        },
      ],
    },
  },
  {
    // ADR-014: design-system-only controls, enforced since T-022.
    files: ['apps/web/**/*.{js,jsx,ts,tsx}', 'modules/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...restrictedIntrinsicSelectors],
    },
  },
  {
    // ADR-003: raw hex colours; token sources are not matched. Enforced since T-022.
    files: ['apps/web/**/*.{ts,tsx}', 'modules/**/*.{ts,tsx}', 'packages/ui/src/**/*.{ts,tsx}'],
    plugins: {
      'simplify-gates': {
        rules: { 'no-hex-literals': noHexLiterals },
      },
    },
    rules: {
      'simplify-gates/no-hex-literals': 'error',
    },
  },
  prettier,
);
