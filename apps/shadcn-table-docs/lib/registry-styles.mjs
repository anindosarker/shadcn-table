// The hosted registry's bases. A shadcn style (`radix-nova`, `base-sera`,
// `aria-nova`, ...) names its base first, and /r/<style>/<name>.json is the
// plain file /r/<base>/<name>.json. next.config.mjs rewrites with this list,
// custom-worker.mjs answers with it on Cloudflare (D23).
export const REGISTRY_BASES = ['radix', 'base', 'aria'];

export const REGISTRY_STYLE_REWRITES = REGISTRY_BASES.map((base) => ({
  source: `/r/:style(${base}-.*)/:name.json`,
  destination: `/r/${base}/:name.json`,
}));

// Case-insensitive and the style may span segments, as Next matches the rewrites above.
const STYLE_PATH = new RegExp(
  `^/r/(${REGISTRY_BASES.join('|')})-.*/([^/]+?)\\.json$`,
  'i',
);

/** @param {string} pathname */
export function plainRegistryPath(pathname) {
  const match = STYLE_PATH.exec(pathname);
  return match ? `/r/${match[1].toLowerCase()}/${match[2]}.json` : undefined;
}
