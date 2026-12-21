'use client';

import { useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { StarIcon, XIcon } from 'lucide-react';
import { GitHubIcon } from '@/components/github-icon';
import { Button } from '@/components/ui-radix/button';
import {
  ASK_TEXT,
  MOTION_OK,
  STAR_URL,
  formatCount,
  starLabel,
  useAskCard,
  useStarAskRow,
} from '@/components/star-ask/shared';

type Point = { x: number; y: number };

/** Pixels the star rises out of the header icon. */
const RISE_PX = 16;

/** Pixels every point of the flight keeps from the window's edges. */
const EDGE_PX = 12;

gsap.registerPlugin(MotionPathPlugin);

const clamp = ({ x, y }: Point): Point => ({
  x: gsap.utils.clamp(EDGE_PX, window.innerWidth - EDGE_PX, x),
  y: gsap.utils.clamp(EDGE_PX, window.innerHeight - EDGE_PX, y),
});

/**
 * v9 with a flight that stays in the window: the star rises a little out of
 * the header's star icon, then curves down and left into the page to where
 * the card opens (D39).
 */
export function AskCardV12() {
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
    const icon = header?.querySelector<SVGElement>('.lucide-star') ?? null;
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

/** The header button of v12, with no word "Star": the GitHub mark, a star and the count. */
export function AskCardV12Button() {
  const { count } = useStarAskRow();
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
          <StarIcon className="size-3.5" />
          {formatCount(count)}
        </span>
      </a>
    </Button>
  );
}
