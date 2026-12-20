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
  useAskCard,
  useStarAskRow,
} from '@/components/star-ask/shared';

gsap.registerPlugin(MotionPathPlugin);

/**
 * A star leaves the copy button that was pressed, flies on a curve to the
 * corner (MotionPath), the card opens around the place it lands, and the
 * star settles into the card, one time.
 */
export function AskCardV4() {
  const { count, source } = useStarAskRow();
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
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const end = target.getBoundingClientRect();
      const start = source?.isConnected ? source.getBoundingClientRect() : end;
      const from = {
        x: start.left + start.width / 2,
        y: start.top + start.height / 2,
      };
      const to = { x: end.left + end.width / 2, y: end.top + end.height / 2 };
      const lift = Math.max(Math.abs(to.x - from.x) * 0.35, 80);
      const local = box.getBoundingClientRect();
      gsap
        .timeline()
        .set(box, {
          autoAlpha: 0,
          transformOrigin: `${to.x - local.left}px ${to.y - local.top}px`,
        })
        .set(target, { autoAlpha: 0 })
        .fromTo(
          star,
          { x: from.x, y: from.y, xPercent: -50, yPercent: -50, autoAlpha: 1 },
          {
            duration: 0.9,
            ease: 'power2.inOut',
            rotate: 360,
            motionPath: {
              path: [
                from,
                { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - lift },
                to,
              ],
              curviness: 1.2,
            },
          },
        )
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
  }, [open, source]);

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
