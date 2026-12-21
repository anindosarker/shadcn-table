'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { GitHubIcon } from '@/components/github-icon';
import { ThemeControls } from '@/components/theme-controls';
import { Button } from '@/components/ui-radix/button';
import {
  GITHUB_PATH,
  MOTION_OK,
  STAR_PATH,
  STAR_URL,
  formatCount,
  readFlag,
  starLabel,
  useStarAskRow,
  writeFlag,
} from '@/components/star-ask/shared';

/** How long the button asks before it goes back to its rest. */
const ASK_MS = 6000;

/** Seconds the pill takes to grow, before the star morphs. */
const GROW_S = 0.5;

gsap.registerPlugin(MorphSVGPlugin);

/**
 * v10 with no word "Star": the header button grows into the pill by itself,
 * and once grown its star morphs into the GitHub mark and back (D37).
 */
export function AskCardV11Button() {
  const { count, copies, forced, storageKey } = useStarAskRow();
  const [asking, setAsking] = useState(false);
  const star = useRef<SVGPathElement>(null);
  const firstCopy = copies > 0;

  useEffect(() => {
    if (!firstCopy || (!forced && readFlag(storageKey))) return;
    writeFlag(storageKey);
    const start = setTimeout(() => setAsking(true), 0);
    const stop = setTimeout(() => setAsking(false), ASK_MS);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, [firstCopy, forced, storageKey]);

  useEffect(() => {
    if (!asking || !star.current) return;
    const path = star.current;
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap
        .timeline({ delay: GROW_S })
        .to(path, {
          morphSVG: GITHUB_PATH,
          attr: { 'fill-opacity': 1, 'stroke-width': 0 },
          duration: 0.6,
          ease: 'power2.inOut',
        })
        .to(
          path,
          {
            morphSVG: STAR_PATH,
            attr: { 'fill-opacity': 0, 'stroke-width': 2 },
            duration: 0.6,
            ease: 'power2.inOut',
          },
          '+=0.5',
        )
        .to(path, { rotate: 144, transformOrigin: '50% 50%', duration: 0.6 });
    });
    return () => mm.revert();
  }, [asking]);

  return (
    <Button
      asChild
      variant={asking ? 'default' : 'outline'}
      size="sm"
      className="rounded-full motion-safe:transition-[background-color,color,border-color] motion-safe:duration-500"
    >
      <a
        href={STAR_URL}
        target="_blank"
        rel="noreferrer"
        aria-label={
          asking
            ? `Useful? Star it on GitHub, ${formatCount(count)} stars`
            : starLabel(count)
        }
        onClick={() => setAsking(false)}
      >
        <span className="flex items-center">
          <GitHubIcon className="size-4" />
          <span
            aria-hidden="true"
            className="grid grid-cols-[0fr] data-asking:grid-cols-[1fr] motion-safe:transition-[grid-template-columns] motion-safe:duration-500 motion-safe:ease-out"
            data-asking={asking || undefined}
          >
            <span className="overflow-hidden whitespace-nowrap ps-2">
              Useful? Star it on GitHub
            </span>
          </span>
        </span>
        <span className="flex items-center gap-1 border-l ps-2 tabular-nums opacity-80">
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="currentColor"
            fillOpacity={0}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-3.5 overflow-visible"
          >
            <path ref={star} d={STAR_PATH} />
          </svg>
          {formatCount(count)}
        </span>
      </a>
    </Button>
  );
}

/** The theme pill of the live header (components/site-nav.tsx), after Discord. */
export function AskCardV11Actions() {
  return (
    <div className="site-nav-desktop">
      <ThemeControls />
    </div>
  );
}
