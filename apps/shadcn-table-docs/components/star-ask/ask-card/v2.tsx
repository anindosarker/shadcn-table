'use client';

import { useId } from 'react';
import { StarIcon, XIcon } from 'lucide-react';
import { GitHubIcon } from '@/components/github-icon';
import { Button } from '@/components/ui-radix/button';
import {
  ASK_TEXT,
  STAR_URL,
  formatCount,
  useAskCard,
  useStarAskRow,
} from '@/components/star-ask/shared';

/**
 * The card of v1; as it comes in, its star pops and fills one time. CSS only.
 */
export function AskCardV2() {
  const { count } = useStarAskRow();
  const { open, dismiss } = useAskCard();
  const textId = useId();
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-labelledby={textId}
      onKeyDown={(event) => {
        if (event.key === 'Escape') dismiss();
      }}
      className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-3 rounded-xl border bg-popover p-4 text-sm text-popover-foreground shadow-lg lg:absolute lg:inset-x-0 lg:bottom-0 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-300"
    >
      <div className="flex items-start gap-3">
        <span className="relative mt-0.5 grid shrink-0 place-items-center text-(--docs-accent)">
          <StarIcon className="size-4" />
          <StarIcon
            aria-hidden="true"
            className="absolute size-4 fill-current motion-safe:animate-in motion-safe:zoom-in-0 motion-safe:spin-in-[72deg] motion-safe:delay-300 motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-safe:fill-mode-backwards"
          />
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
          <a href={STAR_URL} target="_blank" rel="noreferrer" onClick={dismiss}>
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
