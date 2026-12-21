'use client';

import { Component, createRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { PartCopy } from '@/components/page-change/crossfade';

type Crossfade = typeof import('@/components/page-change/crossfade');

type PageChangeProps = { children: ReactNode };

type FrameProps = { pathname: string; children: ReactNode };

/** `null`: no crossfade; empty: the new page only fades in. */
type Snapshot = PartCopy[] | null;

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** The parts a docs page renders as grid items of the fumadocs layout. */
const DOCS_PARTS = ['#nd-page', '#nd-toc', '[data-toc-popover]'];

let crossfade: Crossfade | null = null;
let requested = false;

const isDocsPath = (pathname: string) =>
  pathname === '/docs' || pathname.startsWith('/docs/');

const docsParts = () =>
  DOCS_PARTS.map((selector) =>
    document.querySelector<HTMLElement>(selector),
  ).filter((part) => part !== null);

/** After the load event, when the browser is idle: no first load holds gsap. */
function loadCrossfade() {
  if (requested) return;
  requested = true;
  const load = () =>
    import('@/components/page-change/crossfade')
      .then((module) => {
        module.setUp();
        crossfade = module;
        document.documentElement.dataset.pageChange = 'ready';
      })
      .catch(() => {
        requested = false;
      });
  const whenIdle = () => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(load);
    else setTimeout(load, 0);
  };
  if (document.readyState === 'complete') whenIdle();
  else window.addEventListener('load', whenIdle, { once: true });
}

/** Ends a running crossfade and copies the old parts, unless motion is reduced. */
function snapshotOf(parts: HTMLElement[]): Snapshot {
  if (!crossfade) return null;
  crossfade.end();
  return window.matchMedia(REDUCED_MOTION).matches
    ? []
    : crossfade.snapshot(parts);
}

/**
 * Classes for getSnapshotBeforeUpdate: only it runs after the new page has
 * rendered and before React puts it on the screen, the one moment the old
 * page can still be copied.
 */
class SiteFrame extends Component<FrameProps> {
  private page = createRef<HTMLDivElement>();

  componentDidMount() {
    loadCrossfade();
  }

  getSnapshotBeforeUpdate(previous: FrameProps): Snapshot {
    const { pathname } = this.props;
    const page = this.page.current;
    if (previous.pathname === pathname || !page) return null;
    if (isDocsPath(previous.pathname) && isDocsPath(pathname)) return null;
    return snapshotOf([page]);
  }

  componentDidUpdate(_previous: FrameProps, _state: unknown, copies: Snapshot) {
    const page = this.page.current;
    if (!copies || !page) return;
    crossfade?.play({ parts: [page], copies, anchor: page });
  }

  render() {
    return (
      <div ref={this.page} className="flex flex-1 flex-col">
        {this.props.children}
      </div>
    );
  }
}

class DocsFrame extends Component<FrameProps> {
  getSnapshotBeforeUpdate(previous: FrameProps): Snapshot {
    if (previous.pathname === this.props.pathname) return null;
    return snapshotOf(docsParts());
  }

  componentDidUpdate(_previous: FrameProps, _state: unknown, copies: Snapshot) {
    const anchor = document.querySelector('#nd-page')?.parentElement;
    if (!copies || !anchor) return;
    crossfade?.play({ parts: docsParts(), copies, anchor });
  }

  render() {
    return this.props.children;
  }
}

/** Around `{children}` of app/layout.tsx. Fades the whole page, but not between two docs pages. */
export function SitePageChange({ children }: PageChangeProps) {
  return <SiteFrame pathname={usePathname()}>{children}</SiteFrame>;
}

/** Around `{children}` of app/docs/layout.tsx. Fades the parts of a docs page and renders no box. */
export function DocsPageChange({ children }: PageChangeProps) {
  return <DocsFrame pathname={usePathname()}>{children}</DocsFrame>;
}
