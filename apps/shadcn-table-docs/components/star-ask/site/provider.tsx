'use client';

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import { readFlag, writeFlag } from '@/components/star-ask/shared';
import { readLiveStarCount } from '@/components/star-ask/site/live-count';
import { STAR_ASK_KEY } from '@/components/star-ask/site/storage-key.mjs';
import { trackStarAsk } from '@/lib/analytics';

/** How the visitor closed the card. */
export type StarAskAnswer = 'star' | 'not_now' | 'close';

/** What the card of components/star-ask/site/ask-card.tsx takes. */
export type StarAskCardProps = {
  count: number;
  onAnswer: (answer: StarAskAnswer) => void;
};

type StarAsk = {
  /** The star count: the count of the build, then the one GitHub has now (D46). */
  count: number;
  /** Stores the key and closes the card: the visitor went to the repository. */
  dismiss: () => void;
};

type StarAskProviderProps = { count: number; children: ReactNode };

/** Visible time of the first page before the ask comes up. */
const ASK_DELAY_MS = 3000;

const StarAskContext = createContext<StarAsk | null>(null);

/** The star count and the dismiss of the site's star ask. */
export const useStarAsk = (): StarAsk => {
  const ask = use(StarAskContext);
  if (!ask) throw new Error('useStarAsk must be used inside StarAskProvider');
  return ask;
};

const isPreviewPath = (pathname: string) =>
  pathname === '/dev' || pathname.startsWith('/dev/');

/**
 * The star ask of the live site (D40): about 3 seconds of visible time after
 * the first page of a visit, the card of v14 comes up once, unless the
 * visitor closed it or clicked a star button before. In the root layout, so
 * a change of page neither restarts the wait nor closes the card.
 */
export function StarAskProvider({
  count: buildCount,
  children,
}: StarAskProviderProps) {
  const preview = isPreviewPath(usePathname());
  const [count, setCount] = useState(buildCount);
  const [Card, setCard] = useState<ComponentType<StarAskCardProps> | null>(
    null,
  );
  const [closed, setClosed] = useState(false);
  const started = Card !== null;

  useEffect(() => {
    let active = true;
    void readLiveStarCount().then((live) => {
      if (active && live !== undefined) setCount(live);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (preview || started || closed || readFlag(STAR_ASK_KEY)) return;
    let left = ASK_DELAY_MS;
    let since: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    const fire = () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (readFlag(STAR_ASK_KEY)) return;
      void import('@/components/star-ask/site/ask-card')
        .then((module) => {
          if (cancelled) return;
          setCard(() => module.StarAskCard);
          trackStarAsk({ action: 'shown' });
        })
        .catch(() => {});
    };
    const run = () => {
      since = performance.now();
      timer = setTimeout(fire, left);
    };
    const pause = () => {
      clearTimeout(timer);
      if (since !== undefined) left -= performance.now() - since;
      since = undefined;
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') run();
      else pause();
    };
    document.addEventListener('visibilitychange', onVisibility);
    if (document.visibilityState === 'visible') run();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [preview, started, closed]);

  const dismiss = useCallback(() => {
    writeFlag(STAR_ASK_KEY);
    setClosed(true);
  }, []);

  const answer = useCallback(
    (action: StarAskAnswer) => {
      dismiss();
      trackStarAsk({ action });
    },
    [dismiss],
  );

  const value = useMemo(() => ({ count, dismiss }), [count, dismiss]);

  return (
    <StarAskContext value={value}>
      {children}
      {Card && !closed && <Card count={count} onAnswer={answer} />}
    </StarAskContext>
  );
}
