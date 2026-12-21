'use client';

import { StarIcon } from 'lucide-react';
import { GitHubIcon } from '@/components/github-icon';
import { Button } from '@/components/ui-radix/button';
import {
  STAR_URL,
  formatCount,
  starLabel,
  useStarAskRow,
} from '@/components/star-ask/shared';

/**
 * "Star 82"; on hover and on focus the star fills and the count moves up by
 * one, and back on leave. CSS only.
 */
export function HeaderButtonV3() {
  const { count } = useStarAskRow();
  return (
    <Button asChild variant="outline" size="sm" className="group rounded-full">
      <a
        href={STAR_URL}
        target="_blank"
        rel="noreferrer"
        aria-label={starLabel(count)}
      >
        <GitHubIcon className="size-4" />
        <span>Star</span>
        <span className="flex items-center gap-1 border-l ps-2 tabular-nums text-muted-foreground">
          <StarIcon className="size-3.5 group-hover:fill-current group-hover:text-(--docs-accent) group-focus-visible:fill-current group-focus-visible:text-(--docs-accent) motion-safe:transition-[fill,color,scale] motion-safe:duration-300 motion-safe:group-hover:scale-125 motion-safe:group-focus-visible:scale-125" />
          <span className="grid h-lh overflow-hidden">
            {[count, count + 1].map((value) => (
              <span
                key={value}
                className="col-start-1 row-start-1 not-first:translate-y-full group-hover:-translate-y-full group-hover:not-first:translate-y-0 group-focus-visible:-translate-y-full group-focus-visible:not-first:translate-y-0 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
              >
                {formatCount(value)}
              </span>
            ))}
          </span>
        </span>
      </a>
    </Button>
  );
}
