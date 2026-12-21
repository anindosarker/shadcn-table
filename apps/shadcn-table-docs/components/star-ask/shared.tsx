'use client';

import { createContext, use, useEffect, useRef, useState } from 'react';
import { GITHUB_URL } from '@/lib/layout.shared';

/** What one preview row hands to its variant. */
export type StarAskRow = {
  /** The star count of the repository. */
  count: number;
  /** How many times the docs piece of the row was copied since the last Reset. */
  copies: number;
  /** The copy button of the last copy, where a card may start its motion. */
  source: HTMLElement | null;
  /** Times Replay was pressed: above 0 a variant runs at once, without its delay. */
  replays: number;
  /** The localStorage key of the variant, removed by Reset. */
  storageKey: string;
  /** The last open came from Replay, which shows a card the visitor closed before. */
  forced: boolean;
  /** The action area of the row's header, where the star button sits. */
  header: HTMLElement | null;
};

/** The repository the star buttons open. */
export const STAR_URL = GITHUB_URL;

/** The question of the ask card (D32), word for word. */
export const ASK_TEXT =
  'Is the table useful to you? A star on GitHub helps other people find it.';

/** Seconds a look-at-me waits once its variant is on the screen. */
export const ATTENTION_DELAY_S = 2;

/** The star of lucide-react, as a path a variant can draw or morph. */
export const STAR_PATH =
  'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z';

/** The GitHub mark of components/github-icon.tsx, as a path to morph. */
export const GITHUB_PATH =
  'M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.82 1.19 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z';

/** The gsap.matchMedia condition under which a GSAP variant moves. */
export const MOTION_OK = '(prefers-reduced-motion: no-preference)';

const COMPACT = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

export const StarAskRowContext = createContext<StarAskRow | null>(null);

/** The row a variant renders in. */
export const useStarAskRow = (): StarAskRow => {
  const row = use(StarAskRowContext);
  if (!row) throw new Error('useStarAskRow must be used inside a preview row');
  return row;
};

/** "82", "1.2K". */
export const formatCount = (count: number) => COMPACT.format(count);

/** The accessible name of a star button. */
export const starLabel = (count: number) =>
  `Star shadcn-table on GitHub, ${formatCount(count)} stars`;

export const readFlag = (key: string): boolean => {
  try {
    return window.localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
};

export const writeFlag = (key: string) => {
  try {
    window.localStorage.setItem(key, '1');
  } catch {
    // Storage blocked: the state of the page still closes it.
  }
};

export const removeFlag = (key: string) => {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Storage blocked: nothing was stored.
  }
};

/**
 * True once the element was half on the screen and `delay` seconds passed;
 * a Replay starts it at once.
 */
export const useAttention = <T extends Element>() => {
  const { replays } = useStarAskRow();
  const ref = useRef<T>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A Replay runs at once; waiting for the observer again left it idle.
    if (replays > 0) {
      timer = setTimeout(() => setActive(true), 0);
      return () => clearTimeout(timer);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        timer = setTimeout(
          () => setActive(true),
          replays > 0 ? 0 : ATTENTION_DELAY_S * 1000,
        );
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [replays]);

  return [ref, active] as const;
};

/**
 * The ask card state: open from the first copy (or the row's own timer) until
 * the visitor closes it or clicks the star; a stored flag keeps it closed
 * after a reload, and a Replay shows it again.
 */
export const useAskCard = () => {
  const { copies, forced, storageKey } = useStarAskRow();
  const [closed, setClosed] = useState(false);

  const dismiss = () => {
    writeFlag(storageKey);
    setClosed(true);
  };

  // A copy happens in the browser only, so the server never reads storage.
  return {
    open: copies > 0 && !closed && (forced || !readFlag(storageKey)),
    dismiss,
  };
};
