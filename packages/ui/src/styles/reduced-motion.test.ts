import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

function readCss(relativePath: string): string {
  return readFileSync(resolve(process.cwd(), 'src', relativePath), 'utf8');
}

function reducedMotionBlock(css: string): string {
  const match = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/);
  expect(match, 'expected a prefers-reduced-motion reduce block').not.toBeNull();
  return match?.[1] ?? '';
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extract the declaration block for a selector inside a reduced-motion media block.
 * Supports selectors that appear alone or in a comma-separated selector list.
 */
function ruleBlockForSelector(mediaBlock: string, selector: string): string {
  const selectorPattern = escapeRegExp(selector);
  // Match a rule whose selector list contains the selector, then capture its body.
  // Example: "  .a,\n  .b {\n    animation: none;\n  }"
  const rulePattern = new RegExp(
    `(^|\\n)\\s*([^{}]*?${selectorPattern}[^{}]*?)\\s*\\{([\\s\\S]*?)\\}`,
    'm',
  );
  const match = mediaBlock.match(rulePattern);
  expect(match, `expected selector rule block for ${selector}`).not.toBeNull();
  const selectorList = match?.[2] ?? '';
  // Ensure we matched the actual selector token, not a partial string.
  const listed = selectorList
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  expect(listed, `selector ${selector} not present as its own selector`).toContain(selector);
  return match?.[3] ?? '';
}

describe('R2 reduced-motion overrides', () => {
  it('overrides motion for animated primitives with concrete declarations per selector', () => {
    const cases: Array<{
      file: string;
      rules: Array<{
        selector: string;
        declarations: string[];
      }>;
    }> = [
      {
        file: 'primitives/Button/Button.module.css',
        rules: [
          {
            selector: '.root',
            declarations: ['transition-duration: var(--sd-motion-duration-instant);'],
          },
        ],
      },
      {
        file: 'primitives/Select/Select.module.css',
        rules: [
          {
            selector: '.trigger',
            declarations: ['transition-duration: var(--sd-motion-duration-instant);'],
          },
          { selector: '.content', declarations: ['animation: none;'] },
        ],
      },
      {
        file: 'overlays/Drawer/Drawer.module.css',
        rules: [{ selector: '.content', declarations: ['animation: none;'] }],
      },
      {
        file: 'overlays/Toast/Toast.module.css',
        rules: [
          { selector: ".root[data-state='open']", declarations: ['animation: none;'] },
          { selector: ".root[data-state='closed']", declarations: ['animation: none;'] },
          { selector: ".root[data-swipe='end']", declarations: ['animation: none;'] },
          {
            selector: ".root[data-swipe='cancel']",
            declarations: ['transition-duration: var(--sd-motion-duration-instant);'],
          },
        ],
      },
      {
        file: 'primitives/Collapsible/Collapsible.module.css',
        rules: [
          { selector: ".content[data-state='open']", declarations: ['animation: none;'] },
          { selector: ".content[data-state='closed']", declarations: ['animation: none;'] },
        ],
      },
      {
        file: 'overlays/Dialog/Dialog.module.css',
        rules: [
          { selector: '.overlay', declarations: ['animation: none;'] },
          { selector: '.content', declarations: ['animation: none;'] },
        ],
      },
      {
        file: 'overlays/Tooltip/Tooltip.module.css',
        rules: [{ selector: '.content', declarations: ['animation: none;'] }],
      },
      {
        file: 'overlays/Popover/Popover.module.css',
        rules: [{ selector: '.content', declarations: ['animation: none;'] }],
      },
      {
        file: 'overlays/ContextMenu/ContextMenu.module.css',
        rules: [{ selector: '.content', declarations: ['animation: none;'] }],
      },
      {
        file: 'overlays/DropdownMenu/DropdownMenu.module.css',
        rules: [{ selector: '.content', declarations: ['animation: none;'] }],
      },
      {
        file: 'overlays/CommandPalette/CommandPalette.module.css',
        rules: [
          { selector: '.overlay', declarations: ['animation: none;'] },
          { selector: '.content', declarations: ['animation: none;'] },
        ],
      },
      {
        file: 'navigation/Tabs/Tabs.module.css',
        rules: [
          {
            selector: '.trigger',
            declarations: ['transition-duration: var(--sd-motion-duration-instant);'],
          },
        ],
      },
      {
        file: 'primitives/Skeleton/Skeleton.module.css',
        rules: [
          {
            selector: '.shape',
            declarations: ['animation: none;', 'opacity: var(--sd-opacity-disabled);'],
          },
        ],
      },
      {
        file: 'primitives/Spinner/Spinner.module.css',
        rules: [{ selector: '.root', declarations: ['animation: none;'] }],
      },
      {
        file: 'primitives/InputField/InputField.module.css',
        rules: [
          {
            selector: '.control',
            declarations: ['transition-duration: var(--sd-motion-duration-instant);'],
          },
        ],
      },
      {
        file: 'navigation/Link/Link.module.css',
        rules: [
          {
            selector: '.nav:not([data-variant])',
            declarations: ['transition-duration: var(--sd-motion-duration-instant);'],
          },
        ],
      },
      {
        file: 'layouts/Card/Card.module.css',
        rules: [
          {
            selector: '.interactive',
            declarations: ['transition-duration: var(--sd-motion-duration-instant);'],
          },
        ],
      },
      {
        file: 'primitives/ScrollArea/ScrollArea.module.css',
        rules: [
          {
            selector: '.scrollbar',
            declarations: ['transition-duration: var(--sd-motion-duration-instant);'],
          },
        ],
      },
    ];

    for (const item of cases) {
      const css = readCss(item.file);
      const block = reducedMotionBlock(css);
      for (const rule of item.rules) {
        const selectorBlock = ruleBlockForSelector(block, rule.selector);
        for (const declaration of rule.declarations) {
          expect(
            selectorBlock,
            `${item.file} selector ${rule.selector} missing declaration ${declaration}`,
          ).toContain(declaration);
        }
        // Ensure this is a real override, not a token-only mention.
        expect(selectorBlock).not.toMatch(/--sd-motion-[a-z-]+;\s*$/m);
      }
    }
  });
});
