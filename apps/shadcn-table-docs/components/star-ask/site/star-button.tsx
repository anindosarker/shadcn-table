'use client';

import { GitHubIcon } from '@/components/github-icon';
import { Button } from '@/components/ui-radix/button';
import {
  STAR_PATH,
  formatCount,
  starLabel,
} from '@/components/star-ask/shared';
import { useStarAsk } from '@/components/star-ask/site/provider';
import { trackOutboundClicked, type Surface } from '@/lib/analytics';
import { cn } from '@/lib/cn';

type StarButtonProps = {
  /** The repository address the header linked before (D40 keeps it). */
  href: string;
  surface: Surface;
  /** Below `sm` only the star shows, in the size of a header icon. */
  compact?: boolean;
  className?: string;
};

/**
 * The header button of ask card v14 (D40): the GitHub mark, a star and the
 * count, with no word. The ask's timeline fills and empties the star; a
 * click keeps the ask away for good.
 */
export function StarButton({
  href,
  surface,
  compact = false,
  className,
}: StarButtonProps) {
  const { count, dismiss } = useStarAsk();
  return (
    <Button
      asChild
      variant="outline"
      size="sm"
      className={cn(
        'rounded-full',
        compact && 'max-sm:size-8 max-sm:px-0',
        className,
      )}
    >
      <a
        href={href}
        aria-label={starLabel(count)}
        onClick={() => {
          dismiss();
          trackOutboundClicked({ target: 'github', surface });
        }}
      >
        <GitHubIcon className={cn('size-4', compact && 'max-sm:hidden')} />
        <span
          className={cn(
            'flex items-center gap-1 border-l ps-2 tabular-nums text-muted-foreground',
            compact && 'max-sm:border-0 max-sm:ps-0',
          )}
        >
          <svg
            data-star-icon
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="currentColor"
            fillOpacity={0}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-3.5 overflow-visible"
          >
            <path d={STAR_PATH} />
          </svg>
          <span className={cn(compact && 'max-sm:hidden')}>
            {formatCount(count)}
          </span>
        </span>
      </a>
    </Button>
  );
}
