/**
 * Page change (v1.1.x spec 20, D41): a change of page crossfades a copy of
 * the old page out and the new page in. Each case opens its own tab and
 * waits for `data-page-change="ready"` on `<html>` first; a fact of a run is
 * recorded in the page by a MutationObserver set before the click.
 *
 * - A first load runs none, and no chunk with gsap loads before the load
 *   event (the check of task 17-08, changed by spec 20).
 * - A sidebar link crossfades the parts of a docs page: one copy of the
 *   article, inert and hidden, with no id and no script; the top bar and the
 *   sidebar get no style. The run leaves nothing, and the new page takes
 *   clicks during it.
 * - Home to docs fades the whole page, from the site frame only.
 * - Docs to home keeps the copy of the docs page where the page was: the
 *   top bar, the article and the sidebar in their boxes, the sidebar list at
 *   its scroll, the code of the article in the fonts it had.
 * - Reduced motion makes no copy and fades the new page in.
 * - A heading link changes the hash and runs none.
 *
 * The route carries a query, so it is not the route of guides.mjs; the
 * harness opens it like any page, and the cases run in their own tabs.
 */

import { keepStarAskAway, pageChangeEnd } from './helpers.mjs';

/** A long guide whose sidebar links SIDEBAR_TARGET. */
const START = '/docs/guides/column-filtering';
const SIDEBAR_TARGET = '/docs/guides/column-hiding';
const HOME_TARGET = '/docs/getting-started/introduction';
const ROUTE = `${START}?page-change`;
const READY_WAIT_MS = 20000;
/** Any of these in a script marks the chunk that holds gsap. */
const GSAP_MARKS = ['gsapVersions', 'GreenSock'];

/**
 * Records in `window.__pageChange` what each run does, from before the next
 * click: runs started, the copies with their facts, the first inline opacity
 * of the new article and any style set on the top bar or the sidebar.
 */
function recordRuns() {
  const log = {
    runs: 0,
    copies: [],
    pageOpacity: null,
    chromeStyled: false,
    centre: null,
  };
  window.__pageChange = log;
  const root = document.documentElement;
  new MutationObserver((records) => {
    for (const record of records) {
      if (
        record.target === root &&
        record.attributeName === 'data-page-change' &&
        root.dataset.pageChange === 'running'
      ) {
        log.runs += 1;
        const article = document.querySelector('#nd-page');
        if (article && !log.centre) {
          const box = article.getBoundingClientRect();
          const at = document.elementFromPoint(
            box.left + box.width / 2,
            Math.min(box.top + box.height / 2, innerHeight / 2),
          );
          log.centre = {
            inArticle: article.contains(at),
            pointerEvents: at ? getComputedStyle(at).pointerEvents : 'none',
          };
        }
      }
      if (
        record.attributeName === 'style' &&
        record.target instanceof Element &&
        record.target.matches('#nd-sidebar, #nd-subnav')
      ) {
        log.chromeStyled = true;
      }
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (!node.hasAttribute('data-page-change-copy')) continue;
        const copy = node.firstElementChild;
        log.copies.push({
          part: copy?.getAttribute('data-page-change-id') ?? '',
          inert: node.inert,
          ariaHidden: node.getAttribute('aria-hidden'),
          ids: node.querySelectorAll('[id]').length + (copy?.id ? 1 : 0),
          scripts: node.querySelectorAll('script').length,
          homeNav: !!node.querySelector('nav[aria-label="Primary"]'),
        });
      }
    }
    const article = document.querySelector('#nd-page');
    if (log.pageOpacity === null && article?.style.opacity) {
      log.pageOpacity = Number(article.style.opacity);
    }
  }).observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-page-change', 'style'],
  });
}

const ready = (page) =>
  page
    .waitForFunction(
      () => document.documentElement.dataset.pageChange === 'ready',
      null,
      { timeout: READY_WAIT_MS },
    )
    .then(() => true)
    .catch(() => false);

const runs = (page) => page.evaluate(() => window.__pageChange);

/** The parts of the docs layout whose place docs to home compares. */
const LAYOUT_IDS = ['nd-subnav', 'nd-page', 'nd-sidebar'];

/**
 * Records in `window.__pageChangePlace` the boxes of `ids`, the scrolls of
 * the sidebar and the fonts of the code in the article, before the next click
 * and in the copy when it is added.
 */
function recordPlace(ids) {
  const box = (element) => {
    if (!element) return null;
    const { left, top, width, height } = element.getBoundingClientRect();
    return [left, top, width, height].map(Math.round);
  };
  const scrolls = (sidebar) =>
    sidebar
      ? [...sidebar.querySelectorAll('*')]
          .map((element) => element.scrollTop)
          .filter((top) => top > 0)
      : [];
  const codeFonts = (article) => [
    ...new Set(
      [...(article?.querySelectorAll('code, kbd, pre') ?? [])].map(
        (code) => getComputedStyle(code).fontFamily,
      ),
    ),
  ];
  const place = {
    before: {
      boxes: ids.map((id) => box(document.getElementById(id))),
      scrolls: scrolls(document.getElementById('nd-sidebar')),
      codeFonts: codeFonts(document.getElementById('nd-page')),
    },
    copy: null,
  };
  window.__pageChangePlace = place;
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (!node.hasAttribute('data-page-change-copy')) continue;
        const inCopy = (id) =>
          node.querySelector(`[data-page-change-id="${id}"]`);
        place.copy = {
          boxes: ids.map((id) => box(inCopy(id))),
          scrolls: scrolls(inCopy('nd-sidebar')),
          codeFonts: codeFonts(inCopy('nd-page')),
        };
        observer.disconnect();
        return;
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

/** What a run left: copies in the DOM and inline styles on the parts. */
const leftovers = (page) =>
  page.evaluate(() => ({
    copies: document.querySelectorAll('[data-page-change-copy]').length,
    styled: [
      ...document.querySelectorAll(
        '#nd-page, #nd-toc, [data-toc-popover], body > div.flex-1',
      ),
    ].filter((part) =>
      ['opacity', 'transition', 'position', 'pointer-events'].some(
        (name) => part.style.getPropertyValue(name) !== '',
      ),
    ).length,
  }));

/** A new tab of `ctx` on `origin + path`, ready to crossfade. */
async function openTab(ctx, origin, path) {
  const tab = await ctx.newPage();
  await tab.goto(origin + path, { waitUntil: 'networkidle', timeout: 90000 });
  return { tab, ready: await ready(tab) };
}

/** Clicks `link`, a link to `href`, and waits for the run to end. */
async function follow(tab, link, href) {
  await tab.evaluate(recordRuns);
  await tab.locator(link).first().click({ timeout: 10000 });
  await tab.waitForURL('**' + href, { timeout: 30000 }).catch(() => {});
  await pageChangeEnd(tab);
  return runs(tab);
}

async function firstLoad(ctx, origin, check) {
  const tab = await ctx.newPage();
  try {
    await tab.addInitScript(recordRuns);
    const scripts = [];
    let loaded = false;
    tab.on('load', () => {
      loaded = true;
    });
    tab.on('response', (response) => {
      if (!loaded && response.request().resourceType() === 'script') {
        scripts.push(response);
      }
    });
    await tab.goto(origin + START, { waitUntil: 'load', timeout: 90000 });
    const early = await Promise.all(
      scripts.map((response) => response.text().catch(() => '')),
    );
    check(
      'page change: no chunk with gsap before the load event',
      loaded &&
        scripts.length > 0 &&
        !early.some((text) => GSAP_MARKS.some((mark) => text.includes(mark))),
      `scripts=${scripts.length}`,
    );
    const isReady = await ready(tab);
    const log = await runs(tab);
    const left = await leftovers(tab);
    check(
      'page change: a first load runs none',
      isReady && log.runs === 0 && left.copies === 0,
      `ready=${isReady} runs=${log.runs} copies=${left.copies}`,
    );
  } finally {
    await tab.close();
  }
}

async function sidebarLink(ctx, origin, check) {
  const { tab, ready: isReady } = await openTab(ctx, origin, START);
  try {
    await tab.evaluate(() =>
      window.scrollTo(0, document.body.scrollHeight / 3),
    );
    const log = await follow(
      tab,
      `#nd-sidebar a[href="${SIDEBAR_TARGET}"]`,
      SIDEBAR_TARGET,
    );
    const articles = log.copies.filter((copy) => copy.part === 'nd-page');
    check(
      'page change: a sidebar link crossfades the page parts',
      isReady &&
        log.runs === 1 &&
        articles.length === 1 &&
        log.copies.every(
          (copy) =>
            copy.inert &&
            copy.ariaHidden === 'true' &&
            copy.ids === 0 &&
            copy.scripts === 0,
        ) &&
        log.pageOpacity !== null &&
        log.pageOpacity < 1 &&
        !log.chromeStyled,
      JSON.stringify({ ...log, centre: undefined }).slice(0, 200),
    );
    check(
      'page change: the new page takes clicks',
      log.centre?.inArticle === true && log.centre.pointerEvents !== 'none',
      JSON.stringify(log.centre),
    );
    const left = await leftovers(tab);
    check(
      'page change: the run leaves nothing',
      left.copies === 0 && left.styled === 0,
      JSON.stringify(left),
    );
    await tab.evaluate(recordRuns);
    const heading = tab.locator('#nd-page h2 a[href^="#"]').first();
    const hash = await heading.getAttribute('href').catch(() => null);
    await heading.click({ timeout: 10000 }).catch(() => {});
    await tab.waitForTimeout(500);
    const after = await runs(tab);
    check(
      'page change: a heading link runs none',
      hash !== null &&
        new URL(tab.url()).hash === hash &&
        new URL(tab.url()).pathname === SIDEBAR_TARGET &&
        after.runs === 0,
      `hash=${hash} url=${tab.url()} runs=${after.runs}`,
    );
  } finally {
    await tab.close();
  }
}

async function homeToDocs(ctx, origin, check) {
  const { tab, ready: isReady } = await openTab(ctx, origin, '/');
  try {
    const log = await follow(
      tab,
      `a[href="${HOME_TARGET}"]:visible`,
      HOME_TARGET,
    );
    check(
      'page change: home to docs fades the whole page',
      isReady &&
        log.runs === 1 &&
        log.copies.length === 1 &&
        log.copies[0].homeNav &&
        !log.copies.some((copy) => copy.part === 'nd-page'),
      JSON.stringify(log).slice(0, 200),
    );
  } finally {
    await tab.close();
  }
}

async function docsToHome(ctx, origin, check) {
  const { tab, ready: isReady } = await openTab(ctx, origin, START);
  try {
    await tab.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight / 3);
      const list = [...document.querySelectorAll('#nd-sidebar *')].find(
        (element) => element.scrollHeight > element.clientHeight + 100,
      );
      if (list) list.scrollTop = 100;
    });
    await tab.evaluate(recordPlace, LAYOUT_IDS);
    await follow(tab, 'a[href="/"]:visible', '/');
    const place = await tab.evaluate(() => window.__pageChangePlace);
    const before = JSON.stringify(place.before);
    check(
      'page change: docs to home keeps the old page in place',
      isReady &&
        place.before.boxes.every((box) => box !== null) &&
        place.before.scrolls.length > 0 &&
        place.before.codeFonts.length > 0 &&
        JSON.stringify(place.copy) === before,
      `before=${before} copy=${JSON.stringify(place.copy)}`.slice(0, 400),
    );
  } finally {
    await tab.close();
  }
}

async function reducedMotion(page, origin, check) {
  const ctx = await page
    .context()
    .browser()
    .newContext({
      viewport: { width: 1440, height: 900 },
      colorScheme: 'dark',
      reducedMotion: 'reduce',
    });
  await keepStarAskAway(ctx);
  try {
    const { tab, ready: isReady } = await openTab(ctx, origin, START);
    const log = await follow(
      tab,
      `#nd-sidebar a[href="${SIDEBAR_TARGET}"]`,
      SIDEBAR_TARGET,
    );
    check(
      'page change: reduced motion fades in only',
      isReady &&
        log.runs === 1 &&
        log.copies.length === 0 &&
        log.pageOpacity !== null &&
        log.pageOpacity < 1,
      JSON.stringify(log).slice(0, 200),
    );
  } finally {
    await ctx.close();
  }
}

const checks = {
  [ROUTE]: async ({ page, check }) => {
    const origin = new URL(page.url()).origin;
    const ctx = page.context();
    await firstLoad(ctx, origin, check);
    await sidebarLink(ctx, origin, check);
    await homeToDocs(ctx, origin, check);
    await docsToHome(ctx, origin, check);
    await reducedMotion(page, origin, check);
  },
};

export default checks;
