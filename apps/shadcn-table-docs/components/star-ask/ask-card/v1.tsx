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

/** The ask card slides in at the lower corner after the first copy. */
export function AskCardV1() {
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
        <StarIcon className="mt-0.5 size-4 shrink-0 text-(--docs-accent)" />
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
