import type { ReactNode } from 'react';

import styles from '../styles/markdown-document.module.css';

const INLINE_TOKEN =
  /`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s<]+/g;

function renderInline(source: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let offset = 0;
  let tokenIndex = 0;

  for (const match of source.matchAll(INLINE_TOKEN)) {
    const token = match[0];
    const index = match.index ?? 0;
    if (index > offset) nodes.push(source.slice(offset, index));

    if (token.startsWith('`')) {
      nodes.push(<code key={keyPrefix + tokenIndex}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**') || token.startsWith('__')) {
      nodes.push(<strong key={keyPrefix + tokenIndex}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') || token.startsWith('_')) {
      nodes.push(<em key={keyPrefix + tokenIndex}>{token.slice(1, -1)}</em>);
    } else {
      const link = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      const href = link?.[2] ?? token.replace(/[.,;:!?]+$/, '');
      const label = link?.[1] ?? href;
      nodes.push(
        <a
          key={keyPrefix + tokenIndex}
          href={href}
          target="_blank"
          rel="noreferrer noopener"
        >
          {label}
        </a>,
      );
      if (!link && href.length < token.length) nodes.push(token.slice(href.length));
    }

    offset = index + token.length;
    tokenIndex += 1;
  }

  if (offset < source.length) nodes.push(source.slice(offset));
  return nodes;
}

function isBlockStart(line: string): boolean {
  return (
    /^\s*(?:#{1,6}\s|>\\s?|[-*+]\s+|\d+[.)]\s+|\`\`\`|---+\s*$)/.test(line)
  );
}

/**
 * Renders the safe Markdown subset used by published documentation.
 * Raw HTML is always rendered as text; only explicit HTTP(S) links become anchors.
 */
export function MarkdownDocument({ content }: { readonly content: string }) {
  const lines = content.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index]!;
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(/^\s*`{3,}\s*([\w+-]*)\s*$/);
    if (fence) {
      const language = fence[1] || 'text';
      index += 1;
      const code: string[] = [];
      while (index < lines.length && !/^\s*`{3,}\s*$/.test(lines[index]!)) {
        code.push(lines[index]!);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(
        <pre className={styles.codeBlock} key={blocks.length}>
          <code data-language={language}>{code.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (heading) {
      const level = heading[1]!.length;
      const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
      blocks.push(
        <Tag className={styles.heading} key={blocks.length}>
          {renderInline(heading[2]!, `h${blocks.length}-`)}
        </Tag>,
      );
      index += 1;
      continue;
    }

    if (/^\s*(?:---+|\*\*\*|___)\s*$/.test(line)) {
      blocks.push(<hr className={styles.rule} key={blocks.length} />);
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index]!)) {
        quote.push(lines[index]!.replace(/^>\s?/, ''));
        index += 1;
      }
      blocks.push(
        <blockquote className={styles.quote} key={blocks.length}>
          {quote.map((item, itemIndex) => (
            <p key={itemIndex}>{renderInline(item, `q${blocks.length}-${itemIndex}-`)}</p>
          ))}
        </blockquote>,
      );
      continue;
    }

    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      const isOrdered = Boolean(ordered);
      const items: string[] = [];
      while (index < lines.length) {
        const item = lines[index]!.match(
          isOrdered ? /^\s*\d+[.)]\s+(.+)$/ : /^\s*[-*+]\s+(.+)$/,
        );
        if (!item) break;
        items.push(item[1]!);
        index += 1;
      }
      const List = isOrdered ? 'ol' : 'ul';
      blocks.push(
        <List className={styles.list} key={blocks.length}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item, `l${blocks.length}-${itemIndex}-`)}</li>
          ))}
        </List>,
      );
      continue;
    }

    const paragraph: string[] = [line];
    index += 1;
    while (index < lines.length && lines[index]!.trim() && !isBlockStart(lines[index]!)) {
      paragraph.push(lines[index]!);
      index += 1;
    }
    blocks.push(
      <p className={styles.paragraph} key={blocks.length}>
        {renderInline(paragraph.join(' '), `p${blocks.length}-`)}
      </p>,
    );
  }

  return <div className={styles.document}>{blocks}</div>;
}
