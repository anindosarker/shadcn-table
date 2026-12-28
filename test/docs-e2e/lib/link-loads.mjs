/**
 * Link loads (spec 07, v1.1.x D11): a page of the site loads no other page
 * before the reader points at a link, touches it or focuses it. A load is a
 * request with the header `rsc` to an address other than the open page; each
 * case opens its own tab, with the pointer off every link, and counts after
 * a quiet network.
 *
 * - `/docs/api/column-options`: none after the load; the pointer on a sidebar
 *   link loads that page only, and a click on it is a client navigation.
 * - The keyboard focus on a section tab loads that tab's page only.
 * - `/docs/examples/more` and `/`, scrolled to the end: none.
 * - `/docs/api/column-options` at 390 px with the sidebar drawer open: none;
 *   a tap on a drawer link opens its page.
 *
 * The key carries a query so that the route stays api.mjs's; the harness
 * opens it like any page, and the cases run in their own tabs.
 */

import { keepStarAskAway, pageChangeEnd } from './helpers.mjs';

const ROUTE = '/docs/api/column-options';
/** A sidebar link of ROUTE's section that is not ROUTE. */
const SIDEBAR_TARGET = '/docs/api/table-options';
/** A section tab (lib/layout.shared.tsx NAV_LINKS) that is not ROUTE's. */
const TAB_TARGET = '/docs/guides';
/** How long the network must stay without a request to count as quiet. */
const QUIET_MS = 1000;

/**
 * A new tab of `ctx` on `origin + route`, the pointer off every link, with
 * its link loads (`loads`, pathnames of `rsc` requests to another address)
 * and its document requests recorded from before the load.
 */
async function open(ctx, origin, route) {
  const page = await ctx.newPage();
  const loads = [];
  const documents = [];
  let inflight = 0;
  let last = Date.now();
  page.on('request', (request) => {
    inflight++;
    last = Date.now();
    if (request.isNavigationRequest() && request.frame() === page.mainFrame())
      documents.push(request.url());
    if (request.headers()['rsc'] === undefined) return;
    const target = new URL(request.url()).pathname;
    if (target !== new URL(page.url()).pathname) loads.push(target);
  });
  const done = () => {
    inflight = Math.max(0, inflight - 1);
    last = Date.now();
  };
  page.on('requestfinished', done);
  page.on('requestfailed', done);
  await page.mouse.move(0, 0);
  await page.goto(origin + route, { waitUntil: 'networkidle', timeout: 90000 });
  const quiet = async () => {
    // the window starts at the call: with a route on the context, the request
    // of a hover or focus reaches Node after the action resolves
    last = Date.now();
    const end = Date.now() + 20000;
    while (Date.now() < end) {
      if (inflight === 0 && Date.now() - last >= QUIET_MS) return;
      await page.waitForTimeout(100);
    }
  };
  await quiet();
  return { page, loads, documents, quiet };
}

/** Scroll the page to its end a viewport at a time, so every link is seen. */
const scrollToEnd = (page) =>
  page.evaluate(async () => {
    const el = document.scrollingElement ?? document.documentElement;
    for (let y = 0; y < el.scrollHeight; y += window.innerHeight / 2) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
    window.scrollTo(0, el.scrollHeight);
  });

const list = (loads) =>
  `${loads.length}${loads.length ? ': ' + [...new Set(loads)].join(' ').slice(0, 140) : ''}`;

/** Loads of `loads` from index `from` on: one or more, each for `href`. */
const onlyFor = (loads, from, href) => {
  const seen = loads.slice(from);
  return { ok: seen.length > 0 && seen.every((p) => p === href), seen };
};

async function linkLoads({ page, check }) {
  const origin = new URL(page.url()).origin;
  const ctx = page.context();

  const docs = await open(ctx, origin, ROUTE);
  try {
    check(
      `link loads: ${ROUTE} after load: none`,
      docs.loads.length === 0,
      list(docs.loads),
    );
    const link = docs.page
      .locator(`#nd-sidebar a[href="${SIDEBAR_TARGET}"]`)
      .first();
    const from = docs.loads.length;
    await link.hover();
    await docs.quiet();
    const pointed = onlyFor(docs.loads, from, SIDEBAR_TARGET);
    check(
      `link loads: pointer on sidebar ${SIDEBAR_TARGET} loads it only`,
      pointed.ok,
      list(pointed.seen),
    );
    const before = docs.documents.length;
    // a full load would clear the marker; it survives a client navigation
    await docs.page.evaluate(() => (window.__stClientNav = true));
    await link.click();
    await docs.page
      .waitForURL('**' + SIDEBAR_TARGET, { timeout: 30000 })
      .catch(() => {});
    await pageChangeEnd(docs.page);
    check(
      `link loads: click on sidebar ${SIDEBAR_TARGET} is a client navigation`,
      new URL(docs.page.url()).pathname === SIDEBAR_TARGET &&
        docs.documents.length === before &&
        (await docs.page.evaluate(() => window.__stClientNav === true)),
      docs.page.url(),
    );
  } finally {
    await docs.page.close();
  }

  const tabs = await open(ctx, origin, ROUTE);
  try {
    const from = tabs.loads.length;
    await tabs.page
      .locator(`nav[aria-label="Sections"] a[href="${TAB_TARGET}"]`)
      .focus();
    await tabs.quiet();
    const focused = onlyFor(tabs.loads, from, TAB_TARGET);
    check(
      `link loads: focus on section tab ${TAB_TARGET} loads it only`,
      focused.ok,
      list(focused.seen),
    );
  } finally {
    await tabs.page.close();
  }

  for (const route of ['/docs/examples/more', '/']) {
    const long = await open(ctx, origin, route);
    try {
      await scrollToEnd(long.page);
      await long.quiet();
      check(
        `link loads: ${route} scrolled to the end: none`,
        long.loads.length === 0,
        list(long.loads),
      );
    } finally {
      await long.page.close();
    }
  }

  const phone = await ctx.browser().newContext({
    viewport: { width: 390, height: 900 },
    hasTouch: true,
    colorScheme: 'dark',
  });
  await keepStarAskAway(phone);
  try {
    const narrow = await open(phone, origin, ROUTE);
    await narrow.page.locator('button[aria-label="Open sidebar"]').tap();
    const drawer = narrow.page.locator('#nd-sidebar-mobile');
    await drawer.waitFor({ state: 'visible', timeout: 10000 });
    await narrow.quiet();
    check(
      `link loads: ${ROUTE} @390 with the drawer open: none`,
      narrow.loads.length === 0,
      list(narrow.loads),
    );
    await drawer.locator(`a[href="${SIDEBAR_TARGET}"]`).first().tap();
    await narrow.page
      .waitForURL('**' + SIDEBAR_TARGET, { timeout: 30000 })
      .catch(() => {});
    await pageChangeEnd(narrow.page);
    check(
      `link loads: tap on drawer ${SIDEBAR_TARGET} opens it`,
      new URL(narrow.page.url()).pathname === SIDEBAR_TARGET,
      narrow.page.url(),
    );
  } finally {
    await phone.close();
  }
}

export default {
  [`${ROUTE}?link-loads`]: linkLoads,
};
