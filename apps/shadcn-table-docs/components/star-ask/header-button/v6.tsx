'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { StarIcon } from 'lucide-react';
import { Button } from '@/components/ui-radix/button';
import {
  GITHUB_PATH,
  MOTION_OK,
  STAR_PATH,
  STAR_URL,
  formatCount,
  starLabel,
  useAttention,
  useStarAskRow,
} from '@/components/star-ask/shared';

/** A reel of one digit: the digit, the nine after it, and the digit again. */
const reel = (digit: number) =>
  Array.from({ length: 11 }, (_, i) => (digit + i) % 10);

gsap.registerPlugin(MorphSVGPlugin);

/**
 * "Star 82"; one time the GitHub mark morphs into a star and back
 * (MorphSVG) while each digit of the count rolls once round like a counter,
 * then rests.
 */
export function HeaderButtonV6() {
  const { count } = useStarAskRow();
  const [ref, active] = useAttention<HTMLAnchorElement>();
  const mark = useRef<SVGPathElement>(null);
  const reels = useRef<HTMLSpanElement>(null);
  const label = formatCount(count);

  useEffect(() => {
    if (!active || !mark.current || !reels.current) return;
    const path = mark.current;
    const columns = Array.from(
      reels.current.querySelectorAll<HTMLElement>('[data-reel]'),
    );
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const tl = gsap.timeline();
      tl.to(path, {
        morphSVG: STAR_PATH,
        duration: 0.6,
        ease: 'power2.inOut',
      })
        .to(path, { rotate: 144, transformOrigin: '50% 50%', duration: 0.6 })
        .to(path, { morphSVG: GITHUB_PATH, rotate: 0, duration: 0.6 }, '+=0.5');
      tl.fromTo(
        columns,
        { yPercent: 0 },
        {
          yPercent: (-100 * 10) / 11,
          duration: 1.2,
          ease: 'power3.inOut',
          stagger: 0.15,
        },
        0,
      );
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
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="currentColor"
          className="size-4 overflow-visible"
        >
          <path ref={mark} d={GITHUB_PATH} />
        </svg>
        <span>Star</span>
        <span className="flex items-center gap-1 border-l ps-2 tabular-nums text-muted-foreground">
          <StarIcon className="size-3.5" />
          <span ref={reels} aria-hidden="true" className="flex">
            {[...label].map((char, i) =>
              /\d/.test(char) ? (
                <span key={i} className="h-lh overflow-hidden">
                  <span data-reel className="flex flex-col">
                    {reel(Number(char)).map((d, j) => (
                      <span key={j}>{d}</span>
                    ))}
                  </span>
                </span>
              ) : (
                <span key={i}>{char}</span>
              ),
            )}
          </span>
        </span>
      </a>
    </Button>
  );
}
