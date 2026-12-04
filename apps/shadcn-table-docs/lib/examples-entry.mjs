/**
 * The Examples section has no index page (docs-layout L13). Every Examples
 * link of the site (section tabs, top nav, home page link, footer, 404 page)
 * targets FIRST_EXAMPLE_URL, the first example in
 * content/docs/examples/meta.json order, so a click never goes through a
 * redirect; the section tab stays active on every example page by its
 * `/docs/examples` prefix. `/docs/examples` redirects (next.config.mjs) to
 * the same page, for links from other sites and for bookmarks (v1.1.x D1).
 *
 * Plain ESM so next.config.mjs can import it; tsconfig has `allowJs`, so the
 * app imports it with types from the JSDoc.
 */
import meta from '../content/docs/examples/meta.json' with { type: 'json' };

/** The section's URL; it has no page of its own. */
export const EXAMPLES_URL = '/docs/examples';

/**
 * The entry of a section without an index page: `<url>/<first slug>`, the
 * first page in its meta.json, skipping "---Label---" separators.
 * @param {string} url the section's URL, e.g. `/docs/examples`
 * @param {{ pages: string[] }} sectionMeta its meta.json
 */
export function sectionEntryUrl(url, sectionMeta) {
  const slug = sectionMeta.pages.find((entry) => /^[a-z0-9-]+$/.test(entry));
  if (!slug) throw new Error(`${url}: meta.json lists no page`);
  return `${url}/${slug}`;
}

/** The first example page, `/docs/examples/<slug>`. */
export const FIRST_EXAMPLE_URL = sectionEntryUrl(EXAMPLES_URL, meta);

/**
 * Preview-only comparison pages: `<slug>-new-format.mdx` and
 * `<slug>-new-format-<n>.mdx` show rewrites of `<slug>.mdx` next to it in the
 * sidebar. True for such a page slug.
 */
export const isPreviewPage = (/** @type {string} */ slug) =>
  /-new-format(-\d+)?$/.test(slug);
