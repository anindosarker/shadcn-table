import { gitConfig } from '@/lib/shared';

/** The star count shown when GitHub cannot be read. */
export const STAR_COUNT_FALLBACK = 82;

/** The repository read of the GitHub API, on the server at build and in the browser (D46). */
export const REPO_API_URL = `https://api.github.com/repos/${gitConfig.user}/${gitConfig.repo}`;

/** The star count of the repository, read once on the server and cached with the build. */
export async function getStarCount(): Promise<number> {
  try {
    const response = await fetch(REPO_API_URL, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'force-cache',
    });
    if (response.status !== 200) return STAR_COUNT_FALLBACK;
    const body: unknown = await response.json();
    const count =
      typeof body === 'object' && body !== null && 'stargazers_count' in body
        ? body.stargazers_count
        : undefined;
    return typeof count === 'number' ? count : STAR_COUNT_FALLBACK;
  } catch {
    return STAR_COUNT_FALLBACK;
  }
}
