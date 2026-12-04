/**
 * `/docs` has no page: next.config.mjs redirects it to DOCS_ENTRY_URL, and
 * the "Docs" breadcrumb (components/docs-breadcrumb.tsx) links that page
 * itself, so a click never goes through the redirect (v1.1.x D3).
 *
 * Plain ESM so next.config.mjs can import it.
 */

/** The first docs page, where `/docs` leads. */
export const DOCS_ENTRY_URL = '/docs/getting-started/introduction';
