'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { Physics2DPlugin } from 'gsap/Physics2DPlugin';
import { GitHubIcon } from '@/components/github-icon';
import { Button } from '@/components/ui-radix/button';
import {
  MOTION_OK,
  STAR_PATH,
  STAR_URL,
  formatCount,
  starLabel,
  useAttention,
  useStarAskRow,
} from '@/components/star-ask/shared';

const SPARKS = 8;

gsap.registerPlugin(DrawSVGPlugin, Physics2DPlugin);

/**
 * "Star 82"; one time the star draws its outline (DrawSVG), fills, and
 * throws sparks that fall away under gravity (Physics2D), then rests.
 */
export function HeaderButtonV5() {
  const { count } = useStarAskRow();
  const [ref, active] = useAttention<HTMLAnchorElement>();
  const star = useRef<SVGPathElement>(null);
  const sparks = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!active || !star.current || !sparks.current) return;
    const path = star.current;
    const dots = sparks.current.children;
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap
        .timeline()
        .fromTo(
          path,
          { drawSVG: '0%' },
          { drawSVG: '100%', duration: 0.9, ease: 'power2.inOut' },
        )
        .to(path, { fillOpacity: 1, duration: 0.25 })
        .fromTo(
          path,
          { scale: 1 },
          {
            scale: 1.5,
            duration: 0.18,
            yoyo: true,
            repeat: 1,
            transformOrigin: '50% 50%',
            ease: 'power1.out',
          },
          '<',
        )
        .fromTo(
          dots,
          { x: 0, y: 0, opacity: 1, scale: 1 },
          {
            duration: 0.9,
            opacity: 0,
            scale: 0.3,
            physics2D: {
              velocity: 'random(40, 90)',
              angle: (i: number) => -90 + (360 / SPARKS) * i,
              gravity: 220,
            },
          },
          '<',
        )
        .to(path, { fillOpacity: 0, duration: 0.6 }, '+=0.6');
    });
    return () => mm.revert();
  }, [active]);

  return (
    <Button asChild variant="outline" size="sm" className="rounded-full">
      <a
        ref={ref}
        href={STAR_URL}
        target="_blank"
        rel="noreferrer"
        aria-label={starLabel(count)}
      >
        <GitHubIcon className="size-4" />
        <span>Star</span>
        <span className="flex items-center gap-1 border-l ps-2 tabular-nums text-muted-foreground">
          <span className="relative grid place-items-center">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-3.5 overflow-visible"
            >
              <path
                ref={star}
                d={STAR_PATH}
                className="fill-(--docs-accent)"
                fillOpacity={0}
                stroke="currentColor"
                strokeWidth={2}
                strokeLinejoin="round"
              />
            </svg>
            <span
              ref={sparks}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid place-items-center text-(--docs-accent)"
            >
              {Array.from({ length: SPARKS }, (_, i) => (
                <span
                  key={i}
                  className="col-start-1 row-start-1 size-1 rounded-full bg-current opacity-0"
                />
              ))}
            </span>
          </span>
          {formatCount(count)}
        </span>
      </a>
    </Button>
  );
}
