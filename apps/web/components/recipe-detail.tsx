import Link from 'next/link';

import { MarkdownDocument } from './markdown-document';
import styles from '../styles/recipe-detail.module.css';

type RecordValue = Record<string, unknown>;

function record(value: unknown): RecordValue | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as RecordValue)
    : undefined;
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function records(value: unknown): RecordValue[] {
  return Array.isArray(value)
    ? value.map(record).filter((item): item is RecordValue => Boolean(item))
    : [];
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function componentHref(id: string, fallbackPublisher: string): string | undefined {
  let publisher = fallbackPublisher;
  let assetId = id;
  if (id.startsWith('@')) {
    const separator = id.indexOf('/');
    if (separator < 2) return undefined;
    publisher = id.slice(1, separator);
    assetId = id.slice(separator + 1);
  }
  const segments = assetId.split('/');
  if (
    !publisher ||
    segments.length < 2 ||
    segments.some((part) => !/^[a-z0-9][a-z0-9-]*$/i.test(part))
  ) {
    return undefined;
  }
  return `/assets/${encodeURIComponent(publisher)}/${segments
    .map(encodeURIComponent)
    .join('/')}`;
}

const DOCUMENTATION_SECTIONS = [
  ['overview', 'Overview'],
  ['architecture', 'Architecture'],
  ['included', 'Included assets'],
  ['prerequisites', 'Prerequisites'],
  ['installation', 'Installation'],
  ['configuration', 'Configuration'],
  ['interactions', 'Interactions'],
  ['usage', 'Usage'],
  ['customization', 'Customization'],
  ['replacement', 'Replacement'],
  ['troubleshooting', 'Troubleshooting'],
  ['security', 'Security'],
  ['upgrades', 'Upgrades'],
] as const;

/** Public, version-bound rendering of recipe documentation and its composition graph. */
export function RecipeDetail({
  publisher,
  manifest,
}: {
  readonly publisher: string;
  readonly manifest: RecordValue;
}) {
  const composition = record(manifest.composition);
  const documentation = record(manifest.recipeDocumentation);
  if (!composition || !documentation) return null;

  const components = records(composition.components).sort(
    (left, right) => Number(left.order ?? 0) - Number(right.order ?? 0),
  );
  const bindings = records(composition.bindings);
  const alternatives = records(composition.alternatives);
  const configuration = records(composition.configuration);
  const setup = records(composition.setup).sort(
    (left, right) => Number(left.order ?? 0) - Number(right.order ?? 0),
  );
  const componentNames = new Map(
    components.flatMap((item) => {
      const id = stringValue(item.id);
      return id ? [[id, id.split('/').at(-1) ?? id] as const] : [];
    }),
  );
  const purpose = stringValue(composition.purpose);
  const outcome = stringValue(composition.outcome);
  const audience = stringValue(composition.audience);

  return (
    <div className={styles.recipe}>
      <section className={styles.section} aria-labelledby="recipe-composition-title">
        <div className={styles.sectionHeading}>
          <div>
            <div className={styles.kicker}>RECIPE COMPOSITION</div>
            <h2 id="recipe-composition-title">How the capability is assembled</h2>
          </div>
          <span>{components.length} components</span>
        </div>
        {purpose ? <p className={styles.purpose}>{purpose}</p> : null}
        {outcome ? (
          <div className={styles.outcome}>
            <span>DELIVERED OUTCOME</span>
            <p>{outcome}</p>
          </div>
        ) : null}
        {audience ? <p className={styles.audience}>Designed for {audience}.</p> : null}
        <ol className={styles.componentList}>
          {components.map((component, index) => {
            const id = stringValue(component.id);
            if (!id) return null;
            const role = stringValue(component.role) ?? 'component';
            const href = componentHref(id, publisher);
            const provides = strings(component.provides);
            const requires = strings(component.requires);
            return (
              <li className={styles.component} key={id}>
                <span className={styles.order}>{String(index + 1).padStart(2, '0')}</span>
                <div className={styles.componentBody}>
                  <div className={styles.componentTitle}>
                    {href ? <Link href={href}>{id}</Link> : <code>{id}</code>}
                    <span>{role}</span>
                  </div>
                  <p>
                    Version constraint:{' '}
                    <code>{stringValue(component.version) ?? 'Not specified'}</code>
                  </p>
                  {provides.length > 0 || requires.length > 0 ? (
                    <div className={styles.capabilities}>
                      {provides.map((capability) => (
                        <span key={`provides-${capability}`}>
                          Provides · {capability}
                        </span>
                      ))}
                      {requires.map((capability) => (
                        <span key={`requires-${capability}`}>
                          Requires · {capability}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {component.optional === true ? <small>Optional component</small> : null}
                </div>
              </li>
            );
          })}
        </ol>
        {bindings.length > 0 ? (
          <div className={styles.relationships}>
            <h3>Capability bindings</h3>
            {bindings.map((binding, index) => {
              const consumer = stringValue(binding.consumer) ?? 'Unknown consumer';
              const provider = stringValue(binding.provider) ?? 'Unknown provider';
              return (
                <div className={styles.binding} key={`${String(binding.capability)}-${index}`}>
                  <span>{stringValue(binding.capability) ?? 'Capability'}</span>
                  <b>{componentNames.get(consumer) ?? consumer}</b>
                  <span aria-hidden="true">→</span>
                  <b>{componentNames.get(provider) ?? provider}</b>
                </div>
              );
            })}
          </div>
        ) : null}
        {alternatives.length > 0 ? (
          <div className={styles.relationships}>
            <h3>Supported alternatives</h3>
            {alternatives.map((alternative, index) => (
              <div
                className={styles.alternative}
                key={`${String(alternative.capability)}-${index}`}
              >
                <b>{stringValue(alternative.capability) ?? 'Capability'}</b>
                <span>
                  {strings(alternative.componentIds)
                    .map((id) => componentNames.get(id) ?? id)
                    .join(' · ')}
                </span>
              </div>
            ))}
          </div>
        ) : null}
        {configuration.length > 0 ? (
          <div className={styles.relationships}>
            <h3>Configuration inputs</h3>
            {configuration.map((input, index) => {
              const key = stringValue(input.key) ?? `input-${index + 1}`;
              return (
                <div className={styles.configuration} key={key}>
                  <div>
                    <code>{key}</code>
                    <span>{input.required === true ? 'Required' : 'Optional'}</span>
                    {input.secret === true ? <span>Secret</span> : null}
                  </div>
                  <p>{stringValue(input.description) ?? 'No description provided.'}</p>
                  {input.secret !== true && stringValue(input.example) ? (
                    <small>Example: <code>{stringValue(input.example)}</code></small>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}
        {setup.length > 0 ? (
          <div className={styles.relationships}>
            <h3>Setup sequence</h3>
            <ol className={styles.setupList}>
              {setup.map((step, index) => (
                <li key={stringValue(step.id) ?? index}>
                  <div>
                    <b>{stringValue(step.title) ?? 'Setup step'}</b>
                    <span>{stringValue(step.kind) ?? 'manual'}</span>
                  </div>
                  <p>{stringValue(step.description) ?? 'No instructions provided.'}</p>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </section>

      <section className={styles.section} aria-labelledby="recipe-documentation-title">
        <div className={styles.sectionHeading}>
          <div>
            <div className={styles.kicker}>STRUCTURED DOCUMENTATION</div>
            <h2 id="recipe-documentation-title">Using this recipe</h2>
          </div>
          <span>{DOCUMENTATION_SECTIONS.length} sections</span>
        </div>
        <div className={styles.documentation}>
          {DOCUMENTATION_SECTIONS.map(([key, title]) => {
            const content = stringValue(documentation[key]);
            return (
              <section key={key} aria-labelledby={`recipe-doc-${key}`}>
                <h3 id={`recipe-doc-${key}`}>{title}</h3>
                {content ? (
                  <MarkdownDocument content={content} />
                ) : (
                  <p className={styles.missing}>
                    No {title.toLowerCase()} documentation was provided.
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}
