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

/** The GitHub mark, a star and the count as one button: "Star 82". */
export function HeaderButtonV2() {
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
        <span>Star</span>
        <span className="flex items-center gap-1 border-l ps-2 tabular-nums text-muted-foreground">
          <StarIcon className="size-3.5" />
          {formatCount(count)}
        </span>
      </a>
    </Button>
  );
}
