'use client';

import { Button } from '@simplify-dev/ui';
import { useEffect, useState } from 'react';

import styles from './auth-showcase.module.css';

const slides = [
  {
    eyebrow: 'A registry built for real work',
    title: 'Find the building block, not another starting point.',
    description:
      'Explore components, functional blocks, reusable logic and integrations with the details needed to make a confident choice.',
    label: '01 / DISCOVER',
    kind: 'discover',
  },
  {
    eyebrow: 'Composition without duplication',
    title: 'Bring independent capabilities together.',
    description:
      'Recipes make the relationships explicit: what each asset does, how capabilities connect and what the complete feature needs.',
    label: '02 / COMPOSE',
    kind: 'compose',
  },
  {
    eyebrow: 'A plan before every change',
    title: 'Understand what enters your project.',
    description:
      'Inspect selected versions, dependencies, file destinations and configuration before the CLI applies an installation.',
    label: '03 / INSTALL',
    kind: 'install',
  },
  {
    eyebrow: 'Publishing with provenance',
    title: 'Every release has a source you can trace.',
    description:
      'Publish from an explicitly selected GitHub revision, validate declared assets and retain immutable version provenance.',
    label: '04 / PUBLISH',
    kind: 'publish',
  },
] as const;

type SlideKind = (typeof slides)[number]['kind'];

function DiscoveryVisual() {
  return (
    <div className={styles.discovery} data-motion="discover" aria-hidden="true">
      <div className={styles.discoveryOrbit} />
      <div className={styles.discoveryCore}>
        <span className={styles.coreGlyph}>s.</span>
        <span>asset registry</span>
      </div>
      <div className={styles.assetNode + ' ' + styles.nodeUi}>
        <span className={styles.nodeIcon}>◈</span>
        <span>
          <b>UI components</b>
          <small>Accessible primitives</small>
        </span>
        <i>12</i>
      </div>
      <div className={styles.assetNode + ' ' + styles.nodeLogic}>
        <span className={styles.nodeIcon}>⌘</span>
        <span>
          <b>Logic</b>
          <small>Reusable behaviour</small>
        </span>
        <i>08</i>
      </div>
      <div className={styles.assetNode + ' ' + styles.nodeIntegration}>
        <span className={styles.nodeIcon}>↗</span>
        <span>
          <b>Integrations</b>
          <small>Service adapters</small>
        </span>
        <i>05</i>
      </div>
      <div className={styles.discoveryTag}>Search · inspect · reuse</div>
    </div>
  );
}

function CompositionVisual() {
  return (
    <div className={styles.composition} data-motion="compose" aria-hidden="true">
      <svg className={styles.connections} viewBox="0 0 560 360" fill="none">
        <path d="M280 180 112 82M280 180 448 82M280 180 112 278M280 180 448 278" />
        <path d="M112 82 448 82M112 278 448 278" className={styles.secondaryPath} />
        <circle cx="280" cy="180" r="5" />
      </svg>
      <div className={styles.recipeCenter}>
        <span className={styles.recipeMark}>✳</span>
        <b>Agent experience</b>
        <small>composed recipe</small>
        <span className={styles.recipeReady}>
          <i /> 5 assets connected
        </span>
      </div>
      <div className={styles.recipeNode + ' ' + styles.recipeChat}>
        <span>◫</span>
        <b>Chat block</b>
        <small>Interface</small>
      </div>
      <div className={styles.recipeNode + ' ' + styles.recipeRuntime}>
        <span>⌘</span>
        <b>Agent logic</b>
        <small>Orchestration</small>
      </div>
      <div className={styles.recipeNode + ' ' + styles.recipeProvider}>
        <span>↗</span>
        <b>Model adapter</b>
        <small>Provider</small>
      </div>
      <div className={styles.recipeNode + ' ' + styles.recipeStorage}>
        <span>▤</span>
        <b>Persistence</b>
        <small>Durable state</small>
      </div>
      <div className={styles.bindingNote}>
        <span>CAPABILITY BINDING</span>
        <b>conversation.store → postgres</b>
      </div>
    </div>
  );
}

function InstallationVisual() {
  return (
    <div className={styles.installation} data-motion="install" aria-hidden="true">
      <div className={styles.planWindow}>
        <div className={styles.windowBar}>
          <span />
          <span />
          <span />
          <b>Installation plan</b>
          <i>review</i>
        </div>
        <div className={styles.planHeading}>
          <div>
            <small>RECIPE · VERIFIED PLAN</small>
            <b>agent-chat-postgres</b>
          </div>
          <span className={styles.planVersion}>v1.4.2</span>
        </div>
        <div className={styles.planStats}>
          <span>
            <b>05</b>
            <small>assets</small>
          </span>
          <span>
            <b>12</b>
            <small>files</small>
          </span>
          <span>
            <b>03</b>
            <small>packages</small>
          </span>
        </div>
        <div className={styles.planFile}>
          <span className={styles.fileIcon}>TS</span>
          <span>
            <b>agent-chat.tsx</b>
            <small>src/components/</small>
          </span>
          <em>New file</em>
        </div>
        <div className={styles.planFile}>
          <span className={styles.fileIcon}>TS</span>
          <span>
            <b>conversation-store.ts</b>
            <small>src/lib/agent/</small>
          </span>
          <em>New file</em>
        </div>
        <div className={styles.planFile}>
          <span className={styles.fileIcon}>ENV</span>
          <span>
            <b>DATABASE_URL</b>
            <small>Configuration input</small>
          </span>
          <em className={styles.required}>Required</em>
        </div>
        <div className={styles.planFooter}>
          <span>
            <i /> Integrity verified
          </span>
          <b>
            Review changes <span>↗</span>
          </b>
        </div>
      </div>
      <div className={styles.planFloating}>
        <span>LOCKFILE</span>
        <b>Exact versions pinned</b>
        <i>✓</i>
      </div>
    </div>
  );
}

function PublishingVisual() {
  return (
    <div className={styles.publishing} data-motion="publish" aria-hidden="true">
      <div className={styles.publishSource}>
        <div className={styles.githubMark}>⌘</div>
        <span>
          <b>GitHub source</b>
          <small>simplify/agent-kit</small>
        </span>
        <i>main</i>
      </div>
      <div className={styles.publishRail}>
        <span />
        <span />
        <span />
      </div>
      <div className={styles.publishStages}>
        <div>
          <span className={styles.stageIcon}>✓</span>
          <b>Manifest validation</b>
          <small>Schema and file paths</small>
          <em>Passed</em>
        </div>
        <div>
          <span className={styles.stageIcon}>✓</span>
          <b>Source integrity</b>
          <small>SHA-256 verified</small>
          <em>Passed</em>
        </div>
        <div>
          <span className={styles.stageIcon}>✓</span>
          <b>Release artifact</b>
          <small>Immutable version</small>
          <em>Published</em>
        </div>
      </div>
      <div className={styles.releaseSeal}>
        <span>RELEASE PROVENANCE</span>
        <b>
          agent-chat <strong>1.4.2</strong>
        </b>
        <small>commit pinned · 12 files sealed</small>
        <i>Verified release</i>
      </div>
    </div>
  );
}

function SlideVisual({ kind }: { kind: SlideKind }) {
  switch (kind) {
    case 'discover':
      return <DiscoveryVisual />;
    case 'compose':
      return <CompositionVisual />;
    case 'install':
      return <InstallationVisual />;
    case 'publish':
      return <PublishingVisual />;
  }
}

export function AuthShowcase() {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return;
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % slides.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion]);

  const slide = slides[active] ?? slides[0];

  return (
    <section
      className={styles.showcase}
      aria-label="How Simplify works"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
    >
      <div className={styles.showcaseTop}>
        <span className={styles.showcaseBrand}>
          <i /> simplify.dev
        </span>
        <span className={styles.showcaseIndex}>{slide.label}</span>
      </div>
      <div className={styles.visualStage}>
        {slides.map((item, index) => (
          <div
            className={styles.visualLayer}
            data-active={index === active}
            aria-hidden={index !== active}
            key={item.kind}
          >
            <SlideVisual kind={item.kind} />
          </div>
        ))}
      </div>
      <div className={styles.showcaseCopy} aria-live={paused ? 'polite' : 'off'} aria-atomic="true">
        <span className={styles.eyebrow}>{slide.eyebrow}</span>
        <h2>{slide.title}</h2>
        <p>{slide.description}</p>
      </div>
      <div className={styles.showcaseBottom}>
        <div className={styles.progressTrack} aria-hidden="true">
          {slides.map((item, index) => (
            <span className={index === active ? styles.progressActive : ''} key={item.kind} />
          ))}
        </div>
        <div className={styles.slideControls} aria-label="Choose a product demonstration">
          {slides.map((item, index) => (
            <Button
              aria-current={index === active ? 'true' : undefined}
              className={styles.dotButton}
              key={item.kind}
              label={`Show ${item.label.toLowerCase()} demonstration`}
              onClick={() => setActive(index)}
              size="sm"
              variant="icon"
            />
          ))}
        </div>
        <span className={styles.showcaseCount}>
          {String(active + 1).padStart(2, '0')} <i>/</i> 04
        </span>
      </div>
    </section>
  );
}
