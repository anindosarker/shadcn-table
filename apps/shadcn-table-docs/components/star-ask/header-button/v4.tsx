'use client';

import { StarIcon } from 'lucide-react';
import { GitHubIcon } from '@/components/github-icon';
import { Button } from '@/components/ui-radix/button';
import {
  STAR_URL,
  formatCount,
  starLabel,
  useAttention,
  useStarAskRow,
} from '@/components/star-ask/shared';

/**
 * "Star 82"; one time, a few seconds after it is on the screen, the star
 * spins in filled with a ring that fades out, then rests. CSS only: the
 * script only says when.
 */
export function HeaderButtonV4() {
  const { count } = useStarAskRow();
  const [ref, active] = useAttention<HTMLAnchorElement>();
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
            {active ? (
              <>
                <StarIcon className="size-3.5 fill-current text-(--docs-accent) motion-safe:animate-in motion-safe:spin-in-[144deg] motion-safe:zoom-in-[1.8] motion-safe:duration-700 motion-safe:ease-out" />
                <StarIcon
                  aria-hidden="true"
                  className="absolute size-3.5 text-(--docs-accent) opacity-0 motion-safe:opacity-100 motion-safe:animate-out motion-safe:zoom-out-[3] motion-safe:fade-out motion-safe:delay-300 motion-safe:duration-700 motion-safe:fill-mode-both"
                />
              </>
            ) : (
              <StarIcon className="size-3.5" />
            )}
          </span>
          {formatCount(count)}
        </span>
      </a>
    </Button>
  );
}
