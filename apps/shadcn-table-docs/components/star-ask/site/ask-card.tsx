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
} from '@/components/star-ask/shared';
import type { StarAskCardProps } from '@/components/star-ask/site/provider';

type Point = { x: number; y: number };

/** Pixels every point of the flight keeps from the window's edges. */
const EDGE_PX = 12;

gsap.registerPlugin(MotionPathPlugin);

const clamp = ({ x, y }: Point): Point => ({
  x: gsap.utils.clamp(EDGE_PX, window.innerWidth - EDGE_PX, x),
  y: gsap.utils.clamp(EDGE_PX, window.innerHeight - EDGE_PX, y),
});

/** The star of a header's star button that is on the screen, if any. */
const headerStar = () =>
  [...document.querySelectorAll<SVGSVGElement>('[data-star-icon]')].find(
    (icon) => {
      const box = icon.getBoundingClientRect();
      return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight;
    },
  );

/**
 * The ask of v14 on the site (D40): the header star fills and empties, a
 * star flies from it on an arch inside the window, and the card of v4 opens
 * where it lands. With no header star on the screen the card opens without
 * the flight.
 */
export function StarAskCard({ count, onAnswer }: StarAskCardProps) {
  const textId = useId();
  const card = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const flyer = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!card.current || !slot.current || !flyer.current) return;
    const box = card.current;
    const target = slot.current;
    const star = flyer.current;
    const icon = headerStar();
    const mark = icon?.querySelector('path');
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const end = target.getBoundingClientRect();
      const to = clamp({
        x: end.left + end.width / 2,
        y: end.top + end.height / 2,
      });
      const local = box.getBoundingClientRect();
      const tl = gsap
        .timeline()
        .set(box, {
          autoAlpha: 0,
          transformOrigin: `${to.x - local.left}px ${to.y - local.top}px`,
        })
        .set(target, { autoAlpha: 0 });
      if (icon && mark) {
        const start = icon.getBoundingClientRect();
        const from = clamp({
          x: start.left + start.width / 2,
          y: start.top + start.height / 2,
        });
        const bend = clamp({
          x: from.x + (to.x - from.x) * 0.15,
          y: from.y + (to.y - from.y) * 0.6,
        });
        tl.to(mark, {
          attr: { 'fill-opacity': 1 },
          scale: 1.3,
          transformOrigin: '50% 50%',
          duration: 0.6,
          ease: 'power2.inOut',
        })
          .to(
            mark,
            {
              attr: { 'fill-opacity': 0 },
              scale: 1,
              duration: 0.6,
              ease: 'power2.inOut',
            },
            '+=0.5',
          )
          .to(mark, {
            rotate: 144,
            transformOrigin: '50% 50%',
            duration: 0.6,
          })
          .set(star, {
            x: from.x,
            y: from.y,
            xPercent: -50,
            yPercent: -50,
            scale: 0.7,
            autoAlpha: 1,
          })
          .to(star, {
            duration: 1,
            ease: 'power2.inOut',
            rotate: 360,
            scale: 1,
            motionPath: { path: [from, bend, to], curviness: 1 },
          });
      }
      tl.fromTo(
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
  }, []);

  return (
    <>
      {createPortal(
        <span
          ref={flyer}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-50 text-(--docs-accent,var(--primary)) opacity-0"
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
          if (event.key === 'Escape') onAnswer('close');
        }}
        className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-3 rounded-xl border bg-popover p-4 text-sm text-popover-foreground shadow-lg xl:left-auto xl:w-full xl:max-w-sm"
      >
        <div className="flex items-start gap-3">
          <span
            ref={slot}
            className="mt-0.5 grid shrink-0 place-items-center text-(--docs-accent,var(--primary))"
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
            onClick={() => onAnswer('close')}
          >
            <XIcon />
          </Button>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onAnswer('not_now')}
          >
            Not now
          </Button>
          <Button asChild size="sm">
            <a
              href={STAR_URL}
              target="_blank"
              rel="noreferrer"
              onClick={() => onAnswer('star')}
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
