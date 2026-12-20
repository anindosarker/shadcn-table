'use client';

import { useId, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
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

gsap.registerPlugin(SplitText);

/**
 * The card rises with a soft overshoot, the question writes in word by word
 * (SplitText), then the star of the card spins and the star button nudges,
 * one time.
 */
export function AskCardV3() {
  const { count } = useStarAskRow();
  const { open, dismiss } = useAskCard();
  const textId = useId();
  const card = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLParagraphElement>(null);
  const star = useRef<HTMLSpanElement>(null);
  const cta = useRef<HTMLAnchorElement>(null);

  useLayoutEffect(() => {
    if (!open || !card.current || !text.current) return;
    const box = card.current;
    const question = text.current;
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const split = SplitText.create(question, { type: 'words', aria: 'auto' });
      gsap
        .timeline({ onComplete: () => split.revert() })
        .from(box, {
          y: 32,
          autoAlpha: 0,
          scale: 0.96,
          duration: 0.6,
          ease: 'back.out(1.6)',
        })
        .from(
          split.words,
          {
            autoAlpha: 0,
            y: 8,
            filter: 'blur(4px)',
            duration: 0.35,
            stagger: 0.06,
            ease: 'power2.out',
          },
          '-=0.25',
        )
        .from(
          star.current,
          { rotate: -216, scale: 0, duration: 0.7, ease: 'back.out(2)' },
          '-=0.4',
        )
        .to(cta.current, {
          scale: 1.06,
          duration: 0.18,
          yoyo: true,
          repeat: 1,
          ease: 'power1.inOut',
        });
    });
    return () => mm.revert();
  }, [open]);

  if (!open) return null;
  return (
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
          ref={star}
          className="mt-0.5 grid shrink-0 place-items-center text-(--docs-accent)"
        >
          <StarIcon className="size-4 fill-current" />
        </span>
        <p ref={text} id={textId} className="m-0 flex-1">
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
            ref={cta}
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
  );
}
