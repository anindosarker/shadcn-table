// validate-production: the deployed site after a release. First the HTTP
// checks (Node fetch; every check runs, one PASS or FAIL line each), then
// nothing else (D92: the PR already ran Docs E2E on this commit). `--url`
// names the site, default https://www.shadcn-table.com; Storybook is
// storybook.shadcn-table.com.
// The HTTP checks:
//   /r/<base>/shadcn-table.json for every base (BASES in
//     tools/registry/lib.mjs): 200, `dependencies` carries lucide-react (the
//     Lucide icon set item) and `registryDependencies` names the core item
//   /r/<base>/shadcn-table-core.json for every base: 200, `dependencies`
//     carries the @tanstack/react-table pin of packages/shadcn-table/package.json
//   /r/<base>/registry.json for every base: the item names are exactly
//     the ones hosted.mjs derives from the committed catalogs (the main item as
//     shadcn-table, the core item as shadcn-table-core, the icon sets as
//     shadcn-table-<library>, its locales as shadcn-table-locale-<code>, the
//     base's example items of the docs app as example-<slug>)
//   Storybook /<base>/ for every base: 200 HTML, the canonical
//     https://storybook.shadcn-table.com/<base>/ and a title that holds the
//     base label (D1); / redirects 308 to /<DEFAULT_BASE>/ with the query kept
//     (packages/shadcn-table/storybook-worker.js)
//   /SKILL.md: 200, names every base (BASE_LABELS)
//   /llms.txt: 200
// Summary `http pass`.
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_BASE,
  BASE_LABELS,
  BASES,
  baseExampleItems,
  baseItems,
} from '../../tools/registry/lib.mjs';
import { run as exec } from '../lib/exec.mjs';

const DEFAULT_SITE = 'https://www.shadcn-table.com';
const STORYBOOK = 'https://storybook.shadcn-table.com';
const HOSTED_NAME = 'shadcn-table';
const CORE_NAME = `${HOSTED_NAME}-core`;
const ICON_SETS = ['tabler', 'phosphor', 'hugeicons', 'remixicon'];
const DOCS_PACKAGE_NAME = 'shadcn-table-docs';
const LABELS = BASES.map((base) => BASE_LABELS[base]);

/** The HTTP checks against `SITE`: the PASS and FAIL lines. */
const httpChecks = async (ROOT, SITE) => {
  const readJson = (rel) =>
    JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

  /** The docs app folder, found by package name so a folder rename does not matter. */
  const docsDir = () => {
    for (const dir of fs.readdirSync(path.join(ROOT, 'apps'))) {
      const pkg = path.join('apps', dir, 'package.json');
      if (!fs.existsSync(path.join(ROOT, pkg))) continue;
      if (readJson(pkg).name === DOCS_PACKAGE_NAME)
        return path.join('apps', dir);
    }
    throw new Error(`no apps/*/package.json named ${DOCS_PACKAGE_NAME}`);
  };

  const libraryPackage = readJson('packages/shadcn-table/package.json');
  const library = readJson('packages/shadcn-table/registry.json');
  const examples = readJson(path.join(docsDir(), 'registry.json'));
  const tanstackPin = `@tanstack/react-table@${libraryPackage.dependencies['@tanstack/react-table']}`;

  /** The item names hosted.mjs writes into /r/<base>/registry.json. */
  const expectedItems = (base) => {
    const { main, locales: committed } = baseItems(library, base);
    const localePrefix = `${main?.name}-locale-`;
    const locales = committed.map(
      (item) => `${HOSTED_NAME}-locale-${item.name.slice(localePrefix.length)}`,
    );
    return [
      HOSTED_NAME,
      CORE_NAME,
      ...ICON_SETS.map((library) => `${HOSTED_NAME}-${library}`),
      ...locales,
      ...baseExampleItems(examples, base).map((item) => item.name),
    ];
  };

  const results = [];
  const check = (name, ok, extra = '') => {
    results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ` ${extra}` : ''}`);
  };

  /** GET once; a thrown fetch error becomes a failed check, not a crash. */
  const get = async (url) => {
    try {
      const res = await fetch(url, { redirect: 'follow' });
      return { res, text: await res.text() };
    } catch (error) {
      return { res: null, text: '', error: String(error?.cause ?? error) };
    }
  };

  const parseJson = (text) => {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  };

  const checkStatus = (name, { res, error }, expectedType) => {
    const type = res?.headers.get('content-type') ?? '';
    const ok =
      res?.status === 200 && (!expectedType || type.includes(expectedType));
    check(
      name,
      ok,
      res ? `status=${res.status} type=${type}` : `error=${error}`,
    );
    return ok;
  };

  /** Sorted-list difference, both ways, for the catalog check. */
  const diff = (expected, actual) => {
    const missing = expected.filter((n) => !actual.includes(n));
    const extra = actual.filter((n) => !expected.includes(n));
    return [
      missing.length ? `missing=${missing.join(',')}` : '',
      extra.length ? `extra=${extra.join(',')}` : '',
    ]
      .filter(Boolean)
      .join(' ');
  };

  for (const base of BASES) {
    const itemUrl = `${SITE}/r/${base}/${HOSTED_NAME}.json`;
    const item = await get(itemUrl);
    if (checkStatus(`${itemUrl} 200 JSON`, item, 'json')) {
      const parsed = parseJson(item.text);
      const deps = parsed?.dependencies ?? [];
      const registryDeps = parsed?.registryDependencies ?? [];
      check(
        `${itemUrl} dependencies carry lucide-react`,
        deps.includes('lucide-react'),
        `dependencies=${deps.join(' ')}`,
      );
      check(
        `${itemUrl} registryDependencies name ${CORE_NAME}`,
        registryDeps.some((dep) => dep.endsWith(`/${CORE_NAME}.json`)),
        `registryDependencies=${registryDeps.join(' ')}`,
      );
    }

    const coreUrl = `${SITE}/r/${base}/${CORE_NAME}.json`;
    const core = await get(coreUrl);
    if (checkStatus(`${coreUrl} 200 JSON`, core, 'json')) {
      const deps = parseJson(core.text)?.dependencies ?? [];
      check(
        `${coreUrl} dependencies pin ${tanstackPin}`,
        deps.includes(tanstackPin),
        `dependencies=${deps.join(' ')}`,
      );
    }

    const catalogUrl = `${SITE}/r/${base}/registry.json`;
    const catalog = await get(catalogUrl);
    if (checkStatus(`${catalogUrl} 200 JSON`, catalog, 'json')) {
      const expected = expectedItems(base).sort();
      const actual = (parseJson(catalog.text)?.items ?? [])
        .map((i) => i.name)
        .sort();
      const same =
        expected.length === actual.length &&
        expected.every((n, i) => n === actual[i]);
      check(
        `${catalogUrl} lists the ${expected.length} committed items`,
        same,
        same ? '' : `actual=${actual.length} ${diff(expected, actual)}`,
      );
    }
  }

  // Every base under /<base>/ with its own head (D1); the root redirects
  // permanently to the default base (storybook-worker.js), query string included.
  for (const base of BASES) {
    const url = `${STORYBOOK}/${base}/`;
    const page = await get(url);
    if (!checkStatus(`${url} 200 HTML`, page, 'text/html')) continue;
    const canonical = /<link\b[^>]*\brel="canonical"[^>]*>/i
      .exec(page.text)?.[0]
      ?.match(/\bhref="([^"]*)"/i)?.[1];
    check(`${url} canonical is itself`, canonical === url, `href=${canonical}`);
    const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(page.text)?.[1];
    check(
      `${url} title names ${BASE_LABELS[base]}`,
      title?.includes(BASE_LABELS[base]) ?? false,
      `title=${title}`,
    );
  }
  {
    const query = '?path=/story/x';
    const url = `${STORYBOOK}/${query}`;
    try {
      const res = await fetch(url, { redirect: 'manual' });
      const location = new URL(res.headers.get('location') ?? '', STORYBOOK);
      check(
        `${url} redirects to /${DEFAULT_BASE}/${query}`,
        res.status === 308 &&
          location.pathname === `/${DEFAULT_BASE}/` &&
          // The decoded parameter is compared, so a host that percent-encodes
          // the query value (`?path=%2Fstory%2Fx`, as Vercel did) passes too.
          location.searchParams.get('path') === '/story/x',
        `status=${res.status} location=${location.href}`,
      );
    } catch (error) {
      check(
        `${url} redirects to /${DEFAULT_BASE}/${query}`,
        false,
        `error=${String(error?.cause ?? error)}`,
      );
    }
  }

  const skillUrl = `${SITE}/SKILL.md`;
  const skill = await get(skillUrl);
  if (checkStatus(`${skillUrl} 200`, skill)) {
    const missing = LABELS.filter((label) => !skill.text.includes(label));
    check(
      `${skillUrl} names ${LABELS.join(', ')}`,
      missing.length === 0,
      missing.length ? `missing=${missing.join(',')}` : '',
    );
  }

  checkStatus(`${SITE}/llms.txt 200`, await get(`${SITE}/llms.txt`));

  return results;
};

export const run = async (ctx) => {
  const i = ctx.flags.indexOf('--url');
  const site = (i === -1 ? DEFAULT_SITE : ctx.flags[i + 1]).replace(/\/$/, '');
  const errors = [];
  let results;
  try {
    results = await httpChecks(ctx.root, site);
  } catch (error) {
    results = [`FAIL http checks threw ${error.message}`];
  }
  ctx.log(results.join('\n'));
  const httpFailed = results.filter((r) => r.startsWith('FAIL'));
  ctx.log(
    `http: ${results.length - httpFailed.length} passed, ${httpFailed.length} failed`,
  );
  errors.push(...httpFailed);

  const summary = `http ${httpFailed.length ? `${httpFailed.length} failed` : 'pass'}`;
  return {
    status: errors.length ? 'fail' : 'pass',
    summary,
    details: {
      site,
      http: results.length,
      httpFailed: httpFailed.length,
    },
    ...(errors.length ? { errors } : {}),
  };
};
