import { STAR_COUNT_KEY } from '@/components/star-ask/site/storage-key.mjs';
import { REPO_API_URL } from '@/lib/github-stars';

type KeptCount = { count?: number; at: number };

/** How long the browser keeps a star count before it asks GitHub again. */
export const STAR_COUNT_MAX_AGE_MS = 60 * 60 * 1000;

let pending: Promise<number | undefined> | undefined;

const readKept = (): KeptCount | undefined => {
  try {
    const raw = window.localStorage.getItem(STAR_COUNT_KEY);
    const kept: unknown = raw === null ? undefined : JSON.parse(raw);
    if (typeof kept !== 'object' || kept === null || !('at' in kept)) {
      return undefined;
    }
    const { at } = kept;
    const count = 'count' in kept ? kept.count : undefined;
    if (typeof at !== 'number') return undefined;
    return typeof count === 'number' ? { count, at } : { at };
  } catch {
    return undefined;
  }
};

const writeKept = (kept: KeptCount) => {
  try {
    window.localStorage.setItem(STAR_COUNT_KEY, JSON.stringify(kept));
  } catch {
    // Storage blocked or full: the count still shows for this page load.
  }
};

const fetchCount = async (): Promise<number | undefined> => {
  try {
    const response = await fetch(REPO_API_URL, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (response.status !== 200) return undefined;
    const body: unknown = await response.json();
    const count =
      typeof body === 'object' && body !== null && 'stargazers_count' in body
        ? body.stargazers_count
        : undefined;
    return typeof count === 'number' ? count : undefined;
  } catch {
    return undefined;
  }
};

const read = async (): Promise<number | undefined> => {
  const kept = readKept();
  const age = kept ? Date.now() - kept.at : Infinity;
  if (kept && age >= 0 && age < STAR_COUNT_MAX_AGE_MS) return kept.count;
  const at = Date.now();
  const count = await fetchCount();
  if (count === undefined) {
    writeKept({ count: kept?.count, at });
    return kept?.count;
  }
  writeKept({ count, at });
  return count;
};

/**
 * The star count for this visit: the kept count when it is younger than one
 * hour, else one read of GitHub. Resolves with `undefined` when there is no
 * count to show. Never rejects. One read per page load, however often the
 * provider mounts.
 */
export function readLiveStarCount(): Promise<number | undefined> {
  pending ??= read();
  return pending;
}
