import Link from 'next/link';

import { DropdownMenu } from '@simplify-dev/ui';

import styles from '../styles/home.module.css';

const categories = [
  {
    id: 'ui',
    title: 'UI components',
    description: 'Accessible primitives with considered defaults and clean APIs.',
    count: '01',
  },
  {
    id: 'blocks',
    title: 'Functional blocks',
    description: 'Complete interface sections with the behavior behind them.',
    count: '02',
  },
  {
    id: 'logic',
    title: 'Reusable logic',
    description: 'State, orchestration and domain behavior without a visual dependency.',
    count: '03',
  },
  {
    id: 'integrations',
    title: 'Integrations',
    description: 'Adapters that connect reusable capabilities to real services.',
    count: '04',
  },
  {
    id: 'recipes',
    title: 'Recipes',
    description: 'Documented compositions of independently installable assets.',
    count: '05',
  },
  {
    id: 'templates',
    title: 'Templates',
    description: 'Strong starting points for applications and substantial features.',
    count: '06',
  },
] as const;

export default function HomePage() {
  return (
    <main id="main" className={styles.page}>
      <div className={styles.ambient} aria-hidden="true" />
      <header className={styles.header} id="top">
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brand} aria-label="Simplify home">
            <span className={styles.brandMark} aria-hidden="true">
              s
            </span>
            <span className={styles.brandName}>
              simplify<span>.dev</span>
            </span>
          </Link>
          <nav className={styles.nav} aria-label="Main navigation">
            <Link href="/explore">Explore</Link>
            <Link href="#how-it-works">How it works</Link>
            <Link href="#asset-types">Asset types</Link>
          </nav>
          <div className={styles.mobileMenu}>
            <DropdownMenu>
              <DropdownMenu.Trigger
                aria-label="Toggle navigation"
                className={styles.mobileMenuTrigger}
              >
                <span className={styles.mobileMenuLabel}>Menu</span>
                <span className={styles.menuGlyph} aria-hidden="true">
                  <i />
                  <i />
                </span>
              </DropdownMenu.Trigger>
              <DropdownMenu.Content
                align="end"
                sideOffset={8}
                className={styles.mobileMenuContent}
              >
                <DropdownMenu.Item asChild className={styles.mobileMenuItem}>
                  <Link href="/explore">Explore the registry</Link>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild className={styles.mobileMenuItem}>
                  <Link href="#how-it-works">How it works</Link>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild className={styles.mobileMenuItem}>
                  <Link href="#asset-types">Asset types</Link>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild className={styles.mobileMenuItem}>
                  <Link href="/sign-in">Studio sign in</Link>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu>
          </div>
          <div className={styles.headerActions}>
            <Link href="/sign-in" className={styles.signIn}>
              Sign in
            </Link>
            <Link href="/explore" className={styles.headerCta}>
              Explore registry <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </header>

      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}>
            <span className={styles.eyebrowDot} />A registry for reusable software
          </div>
          <h1 id="hero-title">
            Build with more than <em>components.</em>
          </h1>
          <p className={styles.heroLead}>
            Discover, inspect, compose and install software that does real work — from interface
            primitives and functional blocks to logic, integrations and complete recipes.
          </p>
          <div className={styles.heroActions}>
            <Link href="/explore" className={styles.primaryButton}>
              Explore the registry <span aria-hidden="true">↗</span>
            </Link>
            <Link href="#how-it-works" className={styles.secondaryButton}>
              See how it works <span aria-hidden="true">↓</span>
            </Link>
          </div>
          <div className={styles.heroFootnote}>
            <span>Open discovery</span>
            <span className={styles.footnoteDivider} />
            <span>GitHub-backed source</span>
            <span className={styles.footnoteDivider} />
            <span>Immutable releases</span>
          </div>
        </div>

        <div
          className={styles.heroVisual}
          aria-label="Illustration of a reusable software asset and its composition"
        >
          <div className={styles.visualGlow} aria-hidden="true" />
          <div className={styles.visualFrame}>
            <div className={styles.visualTopbar}>
              <div className={styles.windowDots} aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
              <span>simplify / asset overview</span>
              <span className={styles.liveMark}>
                <i /> PUBLIC
              </span>
            </div>
            <div className={styles.visualBody}>
              <div className={styles.assetPanel}>
                <div className={styles.assetCrumb}>
                  BLOCKS <span>/</span> AGENT CHAT
                </div>
                <div className={styles.assetHeading}>
                  <div>
                    <div className={styles.assetTitle}>Agent workspace</div>
                    <div className={styles.assetSubtitle}>
                      A complete interface, ready to compose.
                    </div>
                  </div>
                  <span className={styles.versionPill}>v1.4.0</span>
                </div>
                <div className={styles.previewCard}>
                  <div className={styles.previewHead}>
                    <span className={styles.previewAvatar}>A</span>
                    <span>
                      <b>Assistant</b>
                      <small>Conversation layer</small>
                    </span>
                    <span className={styles.previewStatus}>● Ready</span>
                  </div>
                  <div className={styles.chatBubble}>How can I help move this forward?</div>
                  <div className={styles.chatInput}>
                    <span>Write a message…</span>
                    <i>↑</i>
                  </div>
                </div>
                <div className={styles.assetMeta}>
                  <span>
                    <i /> TYPESCRIPT
                  </span>
                  <span>
                    <i /> REACT
                  </span>
                  <span>
                    <i /> SOURCE INSTALL
                  </span>
                </div>
              </div>
            </div>
            <div className={styles.composition}>
              <div className={styles.compositionLabel}>COMPOSED FROM</div>
              <div className={styles.compositionNodes}>
                <div className={styles.compositionNode}>
                  <span className={styles.nodeIcon}>◫</span>
                  <span>
                    <b>Chat block</b>
                    <small>Interface</small>
                  </span>
                </div>
                <span className={styles.nodeConnector} />
                <div className={styles.compositionNode}>
                  <span className={styles.nodeIcon}>⌘</span>
                  <span>
                    <b>Agent logic</b>
                    <small>Behavior</small>
                  </span>
                </div>
                <span className={styles.nodeConnector} />
                <div className={styles.compositionNode}>
                  <span className={styles.nodeIcon}>↗</span>
                  <span>
                    <b>Provider</b>
                    <small>Integration</small>
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className={styles.floatNote}>
            <span className={styles.floatIcon}>✓</span>
            <span>
              <b>One install plan</b>
              <small>Independent assets. Connected capabilities.</small>
            </span>
          </div>
        </div>
      </section>

      <section className={styles.trustStrip} aria-label="Platform principles">
        <div>
          <span>01</span>
          <b>Inspect before install</b>
        </div>
        <div>
          <span>02</span>
          <b>Compose without duplication</b>
        </div>
        <div>
          <span>03</span>
          <b>Keep your source in GitHub</b>
        </div>
        <div>
          <span>04</span>
          <b>Install into real projects</b>
        </div>
      </section>

      <section className={styles.introSection} id="how-it-works">
        <div className={styles.sectionKicker}>THE SIMPLIFY APPROACH</div>
        <div className={styles.introGrid}>
          <h2>
            Reusable software should be <em>understandable</em>, not just downloadable.
          </h2>
          <p>
            Source code alone does not tell you how something fits into your application. Simplify
            makes the important parts explicit: compatibility, dependencies, configuration,
            documentation, previews and the exact version you install.
          </p>
        </div>
        <div className={styles.steps}>
          <article className={styles.stepCard}>
            <span className={styles.stepIndex}>01 / DISCOVER</span>
            <div className={styles.stepSymbol}>⌕</div>
            <h3>Find the right building block</h3>
            <p>Search public assets by capability, category, publisher and supported target.</p>
            <span className={styles.stepArrow}>↗</span>
          </article>
          <article className={styles.stepCard}>
            <span className={styles.stepIndex}>02 / INSPECT</span>
            <div className={styles.stepSymbol}>⌗</div>
            <h3>Understand what you are adding</h3>
            <p>Review implementations, dependencies, documentation, source and version details.</p>
            <span className={styles.stepArrow}>↗</span>
          </article>
          <article className={styles.stepCard}>
            <span className={styles.stepIndex}>03 / INSTALL</span>
            <div className={styles.stepSymbol}>↳</div>
            <h3>Bring it into your project</h3>
            <p>
              Resolve dependencies and apply a reviewable plan with integrity and file protections.
            </p>
            <span className={styles.stepArrow}>↗</span>
          </article>
        </div>
      </section>

      <section className={styles.categorySection} id="asset-types">
        <div className={styles.categoryHeading}>
          <div>
            <div className={styles.sectionKicker}>MORE THAN A COMPONENT LIBRARY</div>
            <h2>Build at the level your work needs.</h2>
          </div>
          <Link href="/explore" className={styles.textLink}>
            Explore all assets <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className={styles.categoryGrid}>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={'/explore?category=' + category.id}
              className={styles.categoryCard}
            >
              <span className={styles.categoryCount}>{category.count}</span>
              <h3>{category.title}</h3>
              <p>{category.description}</p>
              <span className={styles.categoryArrow} aria-hidden="true">
                ↗
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.recipeSection}>
        <div className={styles.recipeCopy}>
          <div className={styles.sectionKicker}>COMPOSABLE BY DESIGN</div>
          <h2>
            A complete capability is a <em>composition</em>.
          </h2>
          <p>
            Recipes connect assets that remain independently reusable. A feature can combine an
            interface, behavior and integrations without copying their implementations into one
            opaque bundle.
          </p>
          <Link href="/explore?category=recipes" className={styles.textLink}>
            Explore recipes <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div
          className={styles.recipeDiagram}
          aria-label="A recipe composing interface, logic and integration assets"
        >
          <div className={styles.recipeCore}>
            <span className={styles.recipeCoreIcon}>◈</span>
            <b>Agent workflow</b>
            <small>RECIPE</small>
          </div>
          <div className={styles.recipeBranches}>
            <div>
              <span>◫</span>
              <b>Chat interface</b>
              <small>UI block</small>
            </div>
            <div>
              <span>⌘</span>
              <b>Durable logic</b>
              <small>Behavior</small>
            </div>
            <div>
              <span>↗</span>
              <b>Model adapter</b>
              <small>Integration</small>
            </div>
          </div>
          <div className={styles.diagramCaption}>
            ONE INSTALL PLAN <i /> THREE INDEPENDENT ASSETS
          </div>
        </div>
      </section>

      <section className={styles.sourceSection}>
        <div className={styles.sourcePanel}>
          <div className={styles.sourceText}>
            <div className={styles.sectionKicker}>YOUR SOURCE. YOUR WORKFLOW.</div>
            <h2>GitHub stays yours. Simplify makes the result reusable.</h2>
            <p>
              Develop and maintain source in your repositories. Select an exact revision when you
              publish. Simplify validates declared manifests, preserves immutable versions and
              serves the selected artifacts.
            </p>
          </div>
          <div className={styles.sourceFlow}>
            <div>
              <span>01</span>
              <b>GitHub repository</b>
              <small>Source of truth</small>
            </div>
            <i>→</i>
            <div>
              <span>02</span>
              <b>Published version</b>
              <small>Immutable artifact</small>
            </div>
            <i>→</i>
            <div>
              <span>03</span>
              <b>Your project</b>
              <small>Safe installation</small>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.finalCta}>
        <div className={styles.ctaGlow} aria-hidden="true" />
        <div className={styles.sectionKicker}>MAKE THE NEXT BUILD COUNT</div>
        <h2>
          Spend your time building what is <em>new</em>.
        </h2>
        <p>Start with software that is already documented, inspectable and ready to compose.</p>
        <Link href="/explore" className={styles.primaryButton}>
          Explore the registry <span aria-hidden="true">↗</span>
        </Link>
      </section>

      <footer className={styles.footer}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">
            s
          </span>
          <span className={styles.brandName}>
            simplify<span>.dev</span>
          </span>
        </Link>
        <p>Reusable software, with the details left in.</p>
        <div className={styles.footerLinks}>
          <Link href="/explore">Explore</Link>
          <Link href="/sign-in">Studio sign in</Link>
          <Link href="#top">Back to top ↑</Link>
        </div>
        <span className={styles.copyright}>© {new Date().getFullYear()} Simplify</span>
      </footer>
    </main>
  );
}
