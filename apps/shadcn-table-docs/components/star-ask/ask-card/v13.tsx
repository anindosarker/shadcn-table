'use client';

import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { gsap } from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { StarIcon, XIcon } from 'lucide-react';
import { GitHubIcon } from '@/components/github-icon';
import { Button } from '@/components/ui-radix/button';
import {
  ASK_TEXT,
  GITHUB_PATH,
  MOTION_OK,
  STAR_PATH,
  STAR_URL,
  formatCount,
  starLabel,
  useAskCard,
  useStarAskRow,
} from '@/components/star-ask/shared';

export { AskCardV11Actions as AskCardV13Actions } from '@/components/star-ask/ask-card/v11';

type Point = { x: number; y: number };

/** Pixels the star rises out of the header icon. */
const RISE_PX = 16;

/** Pixels every point of the flight keeps from the window's edges. */
const EDGE_PX = 12;

/** Seconds from the open of the card to the morph of the header star, after the flight. */
const MORPH_DELAY_S = 2;

gsap.registerPlugin(MorphSVGPlugin, MotionPathPlugin);

const clamp = ({ x, y }: Point): Point => ({
  x: gsap.utils.clamp(EDGE_PX, window.innerWidth - EDGE_PX, x),
  y: gsap.utils.clamp(EDGE_PX, window.innerHeight - EDGE_PX, y),
});

/**
 * v9 with the in-window flight of v12: the star rises a little out of the
 * star icon of the header button, curves down and left into the page, and
 * the card of v4 opens where it lands.
 */
export function AskCardV13() {
  const { count, header } = useStarAskRow();
  const { open, dismiss } = useAskCard();
  const textId = useId();
  const card = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const flyer = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!open || !card.current || !slot.current || !flyer.current) return;
    const box = card.current;
    const target = slot.current;
    const star = flyer.current;
    const icon = header?.querySelector<SVGElement>('[data-star-icon]') ?? null;
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const end = target.getBoundingClientRect();
      const start = (icon ?? header)?.getBoundingClientRect() ?? end;
      const from = clamp({
        x: start.left + start.width / 2,
        y: start.top + start.height / 2,
      });
      const rise = clamp({ x: from.x, y: from.y - RISE_PX });
      const to = clamp({
        x: end.left + end.width / 2,
        y: end.top + end.height / 2,
      });
      const bend = clamp({
        x: rise.x + (to.x - rise.x) * 0.15,
        y: rise.y + (to.y - rise.y) * 0.6,
      });
      const local = box.getBoundingClientRect();
      const tl = gsap
        .timeline()
        .set(box, {
          autoAlpha: 0,
          transformOrigin: `${to.x - local.left}px ${to.y - local.top}px`,
        })
        .set(target, { autoAlpha: 0 })
        .set(star, {
          x: from.x,
          y: from.y,
          xPercent: -50,
          yPercent: -50,
          scale: 0.6,
          autoAlpha: 1,
        });
      if (icon) {
        tl.to(icon, {
          scale: 1.5,
          duration: 0.18,
          ease: 'power2.out',
          transformOrigin: '50% 50%',
        }).to(icon, {
          scale: 1,
          duration: 0.4,
          ease: 'elastic.out(1, 0.45)',
        });
      }
      tl.to(
        star,
        { y: rise.y, scale: 1.5, duration: 0.4, ease: 'back.out(2.2)' },
        icon ? '<-0.25' : 0,
      )
        .to(star, {
          duration: 1,
          ease: 'power2.inOut',
          rotate: 360,
          scale: 1,
          motionPath: {
            path: [rise, bend, to],
            curviness: 1,
          },
        })
        .fromTo(
          box,
          { autoAlpha: 0, scale: 0.2 },
          { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(1.4)' },
        )
        .set(star, { autoAlpha: 0 }, '<')
        .fromTo(
          target,
          { autoAlpha: 1, scale: 1.8 },
          { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' },
          '<',
        );
    });
    return () => mm.revert();
  }, [open, header]);

  if (!open) return null;
  return (
    <>
      {createPortal(
        <span
          ref={flyer}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-50 text-(--docs-accent) opacity-0"
        >
          <StarIcon className="size-5 fill-current" />
        </span>,
        document.body,
      )}
      <div
        ref={card}
        role="dialog"
        aria-labelledby={textId}
        onKeyDown={(event) => {
          if (event.key === 'Escape') dismiss();
        }}
        className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-3 rounded-xl border bg-popover p-4 text-sm text-popover-foreground shadow-lg lg:absolute lg:inset-x-0 lg:bottom-0"
      >
        <div className="flex items-start gap-3">
          <span
            ref={slot}
            className="mt-0.5 grid shrink-0 place-items-center text-(--docs-accent)"
          >
            <StarIcon className="size-4 fill-current" />
          </span>
          <p id={textId} className="m-0 flex-1">
            {ASK_TEXT}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Close"
            onClick={dismiss}
          >
            <XIcon />
          </Button>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={dismiss}>
            Not now
          </Button>
          <Button asChild size="sm">
            <a
              href={STAR_URL}
              target="_blank"
              rel="noreferrer"
              onClick={dismiss}
            >
              <GitHubIcon className="size-4" />
              Star on GitHub
              <span className="tabular-nums opacity-80">
                {formatCount(count)}
              </span>
            </a>
          </Button>
        </div>
      </div>
    </>
  );
}

/**
 * The header button of v13, with no word "Star": the GitHub mark, a star and
 * the count. Once the card is up, the star morphs into the GitHub mark and
 * back, with the motion of header-button/v6.
 */
export function AskCardV13Button() {
  const { count } = useStarAskRow();
  const { open } = useAskCard();
  const star = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (!open || !star.current) return;
    const path = star.current;
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      gsap
        .timeline({ delay: MORPH_DELAY_S })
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
  }, [open]);

  return (
    <Button asChild variant="outline" size="sm" className="rounded-full">
      <a
        href={STAR_URL}
        target="_blank"
        rel="noreferrer"
        aria-label={starLabel(count)}
      >
        <GitHubIcon className="size-4" />
        <span className="flex items-center gap-1 border-l ps-2 tabular-nums text-muted-foreground">
          <svg
            data-star-icon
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
