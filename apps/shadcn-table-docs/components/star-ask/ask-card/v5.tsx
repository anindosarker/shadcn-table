'use client';

import { useEffect, useState } from 'react';
import { StarIcon } from 'lucide-react';
import { GitHubIcon } from '@/components/github-icon';
import { Button } from '@/components/ui-radix/button';
import {
  STAR_URL,
  formatCount,
  readFlag,
  starLabel,
  useStarAskRow,
  writeFlag,
} from '@/components/star-ask/shared';

/** How long the button asks before it goes back to "Star 82". */
const ASK_MS = 6000;

/**
 * No card: after the first copy the header button grows into a pill that
 * reads "Useful? Star it on GitHub" for some seconds, then goes back to
 * "Star 82". The flag is stored when it asks, so it asks one time.
 */
export function AskCardV5Button() {
  const { count, copies, forced, storageKey } = useStarAskRow();
  const [asking, setAsking] = useState(false);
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
        <GitHubIcon className="size-4" />
        <span className="flex">
          <span
            aria-hidden="true"
            className="grid grid-cols-[0fr] data-asking:grid-cols-[1fr] motion-safe:transition-[grid-template-columns] motion-safe:duration-500 motion-safe:ease-out"
            data-asking={asking || undefined}
          >
            <span className="overflow-hidden whitespace-nowrap">
              Useful? Star it on GitHub
            </span>
          </span>
          <span
            aria-hidden="true"
            className="grid grid-cols-[1fr] data-asking:grid-cols-[0fr] motion-safe:transition-[grid-template-columns] motion-safe:duration-500 motion-safe:ease-out"
            data-asking={asking || undefined}
          >
            <span className="overflow-hidden">Star</span>
          </span>
        </span>
        <span className="flex items-center gap-1 border-l ps-2 tabular-nums opacity-80">
          <StarIcon className="size-3.5" />
          {formatCount(count)}
        </span>
      </a>
    </Button>
  );
}
