/**
 * Shared assertions for test/docs-e2e/lib/<cluster>.mjs. Every helper takes
 * the Playwright `page` and the `check(name, ok, extra?)` reporter the runner
 * passes to each page check.
 */
import {
  DEFAULT_BASE,
  BASE_LABELS,
  BASES,
} from '../../../tools/registry/bases.mjs';
import {
  STAR_ASK_KEY,
  STAR_COUNT_KEY,
} from '../../../apps/shadcn-table-docs/components/star-ask/site/storage-key.mjs';

/**
 * Stores the key of the star ask (spec 17, D40) in every page of `ctx` before
 * it loads, so that no card comes up over the page checks, and a kept star
 * count read now with no count (spec 21, D46), so that no page asks GitHub
 * and the button keeps the count of the build.
 */
export const keepStarAskAway = (ctx) =>
  ctx.addInitScript(
    ([askKey, countKey]) => {
      localStorage.setItem(askKey, '1');
      localStorage.setItem(countKey, JSON.stringify({ at: Date.now() }));
    },
    [STAR_ASK_KEY, STAR_COUNT_KEY],
  );

/** Longer than the crossfade of a page change (spec 20, 250 ms). */
const PAGE_CHANGE_WAIT_MS = 5000;

/**
 * Resolves when no page change crossfade runs (spec 20, D41). Called after a
 * client navigation, before a check reads the new page: during a run a copy
 * of the old page is in the DOM, and a CSS locator can match its text.
 */
export const pageChangeEnd = (page) =>
  page
    .waitForFunction(
      () => document.documentElement.dataset.pageChange !== 'running',
      null,
      { timeout: PAGE_CHANGE_WAIT_MS },
    )
    .then(() => {})
    .catch(() => {});

/** How long a copy button may take to write the clipboard and read "Copied". */
const COPY_WAIT_MS = 5000;

/**
 * Empties the clipboard stub of test/docs-e2e/test.mjs, runs `copy`, then
 * polls until the stub holds text and returns it ('' when nothing came).
 */
export async function copyAndRead(page, copy) {
  await page.evaluate(() => {
    window.__stClipboard = '';
  });
  await copy();
  await page
    .waitForFunction(() => (window.__stClipboard ?? '').length > 0, null, {
      timeout: COPY_WAIT_MS,
    })
    .catch(() => {});
  return page.evaluate(() => window.__stClipboard ?? '');
}

/** True when exactly one button of `locator` shows within the copy wait. */
export const copiedShown = (locator) =>
  locator.waitFor({ timeout: COPY_WAIT_MS }).then(
    async () => (await locator.count()) === 1,
    () => false,
  );

/** Prop-table option names (3rd cell; detail-panel rows have no cells). */
export async function names(page, tableId) {
  const cells = page.locator(`${tableId} table tbody tr td:nth-child(3)`);
  await cells
    .first()
    .waitFor({ timeout: 30000 })
    .catch(() => {});
  return (await cells.allTextContents()).map((t) => t.trim()).filter(Boolean);
}

/** Prop table renders at least one data row. Returns the option names. */
export async function propTable(page, tableId, check) {
  const list = await names(page, tableId);
  check(`${tableId}: rows`, list.length > 0, `rows=${list.length}`);
  return list;
}

/**
 * Example playground `#example-<id>` (or `#guide-example-<id>` in a guide's
 * Example section) or prop-table source toggle `#props-<id>` for a bare
 * example or table id. All carry a prefix so a heading whose slug equals
 * the id cannot resolve the locator to two nodes.
 */
export function panelOf(page, id) {
  return page
    .locator(
      `[id="guide-example-${id}"], [id="example-${id}"], [id="props-${id}"]`,
    )
    .first();
}

/**
 * The first mount of example `<id>` on the page. The id follows the mount's
 * place (components/example-playground.tsx, D113): `guide-example-<id>` in
 * a guide's Example section, `example-<id>` inline and on example and story
 * pages, so a guide's Example section resolves first.
 */
export const examplePanel = (page, id) =>
  page.locator(`[id="guide-example-${id}"], [id="example-${id}"]`).first();

/**
 * Live example playground: panel `#example-<id>` present, table with rows.
 * The table stays mounted in every view mode, so rows resolve even after
 * the Code toggle. Returns the panel locator.
 */
export async function example(page, id, check) {
  const panel = examplePanel(page, id);
  check(`${id}: panel`, (await panel.count()) === 1);
  const rows = panel.locator('table tbody tr');
  await rows
    .first()
    .waitFor({ timeout: 30000 })
    .catch(() => {});
  const n = await rows.count();
  check(`${id}: table rows`, n > 0, `rows=${n}`);
  return panel;
}

/**
 * No header label in example panel `w` is truncated: every `.truncate` label
 * inside `thead th` (the column menu button or the plain label span) fits its
 * box, `scrollWidth <= clientWidth`. Popover filter mode adds a funnel beside
 * the chevron, so an example sized for the inline mode clips its labels (F38).
 */
export async function headerLabelsFit(w, id, check) {
  // Text widths depend on the web font (Inter through next/font): measure
  // only once it is loaded, else the fallback font (wider on Linux) is
  // measured instead.
  await w.evaluate(() => document.fonts.ready.then(() => true));
  const clipped = await w
    .locator('thead th .truncate')
    .evaluateAll((els) =>
      els
        .filter((el) => el.scrollWidth > el.clientWidth)
        .map(
          (el) =>
            `${el.textContent?.trim()}(${el.scrollWidth}>${el.clientWidth})`,
        ),
    );
  check(
    `${id}: header labels not truncated`,
    clipped.length === 0,
    clipped.join(' '),
  );
}

/**
 * The chips filter flow of example `w` (filters in chips mode): the toolbar
 * Filter button opens the column picker, picking `column` adds its chip and
 * opens the editor in place; closing it and clicking the chip opens the
 * editor from the chip, where `control` (a selector inside the open popover)
 * must render. Returns the open editor popover, closed again by the caller
 * through `closeChipEditor`.
 */
export async function chipFilter(page, w, id, column, control, check) {
  const editor = page.locator('[data-slot="popover-content"]:visible');
  try {
    await w.locator('button[aria-label="Filter"]').first().click();
    await editor
      .getByRole('option', { name: column, exact: true })
      .first()
      .click({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await editor.first().waitFor({ state: 'hidden', timeout: 5000 });
  } catch (e) {
    check(
      `${id}: ${column} chip added`,
      false,
      String(e.message).split('\n')[0],
    );
    return editor;
  }
  const chip = w.locator('[data-filter-chip]', { hasText: column });
  check(`${id}: ${column} chip`, (await chip.count()) === 1);
  if (!(await chip.count())) return editor;
  await chip.first().click();
  await editor
    .first()
    .waitFor({ timeout: 5000 })
    .catch(() => {});
  const n = await editor.locator(control).count();
  check(`${id}: ${column} editor opens from the chip`, n > 0, `controls=${n}`);
  return editor;
}

/** Closes the open chip editor. */
export async function closeChipEditor(page, editor) {
  await page.keyboard.press('Escape');
  await editor
    .first()
    .waitFor({ state: 'hidden', timeout: 5000 })
    .catch(() => {});
}

export async function paginationControls(wrapper, id, check) {
  const n =
    (await wrapper.locator('nav, [data-slot="pagination"]').count()) +
    (await wrapper
      .locator(
        'button[aria-label*="page" i], a[aria-label*="page" i], [data-slot="pagination-link"]',
      )
      .count());
  check(`${id}: pagination controls`, n > 0, `found=${n}`);
}

/**
 * Code toggle of `#example-<id>` or `#props-<id>`: an example playground (Preview | Code | Both,
 * a code explorer with a file tree and a path bar copy button) or a prop
 * table's source toggle (code block copy button). Clicking Code must show
 * the highlighted source containing `needle` with its copy button, then switches a playground back to Preview. A playground
 * also gets its explorer checked (the entry file `TS.tsx` shown, a file tree
 * with two or more entries when the example has several files, clicking the
 * second entry swaps the shown source, the path bar copy button copies the
 * shown file), plus its full screen toggle, the "Copy prompt" split button
 * (it must write the install command for `example-<id>` through the
 * clipboard stub test/docs-e2e/test.mjs installs) and its caret menu
 * (copy install command, Open in GitHub). The panel is located
 * by id.
 */
export async function codeToggle(page, id, needle, check) {
  const panel = panelOf(page, id);
  const btn = panel.locator('button', { hasText: /^Code$/ });
  check(`${id}: Code button`, (await btn.count()) === 1);
  if (!(await btn.count())) return;
  await btn.first().click();
  const pre = panel.locator('pre');
  await pre
    .first()
    .waitFor({ timeout: 15000 })
    .catch(() => {});
  const txt =
    (await pre
      .first()
      .textContent()
      .catch(() => '')) ?? '';
  check(`${id}: source shown`, txt.includes(needle), `len=${txt.length}`);
  const isPlayground = (await panel.getAttribute('data-mode')) !== null;
  const explorer = panel.locator('[data-slot="code-explorer"]');
  check(
    `${id}: copy button`,
    (await (
      isPlayground
        ? explorer.locator('button[aria-label^="Copy"]')
        : panel.locator('figure button')
    ).count()) >= 1,
  );
  if (isPlayground) {
    check(`${id}: code explorer`, (await explorer.count()) === 1);
    // The explorer opens on the entry file. With two or more files it has a
    // file tree (sm and up) whose rows swap the shown source; the path bar's
    // copy button writes the shown file through the clipboard stub.
    const copyBtn = explorer.locator('button[aria-label^="Copy"]').first();
    const shownPath = async () =>
      ((await copyBtn.getAttribute('aria-label').catch(() => '')) ?? '')
        .replace(/^Copy /, '')
        .trim();
    const tree = explorer.locator('nav[aria-label="Source files"]');
    const rows = tree.locator('[data-tree-row]:not([data-folder])');
    const hasTree = (await tree.count()) === 1;
    const fileRows = await rows.count();
    check(
      `${id}: file tree`,
      hasTree ? fileRows >= 2 : fileRows === 0,
      `tree=${hasTree} files=${fileRows}`,
    );
    check(
      `${id}: entry file shown`,
      (await shownPath()) === 'TS.tsx',
      `shown=${await shownPath()}`,
    );
    const shownSource = async () =>
      (await pre
        .first()
        .textContent()
        .catch(() => '')) ?? '';
    // Whitespace is dropped entirely: once the client-side highlight has
    // rendered, textContent of the line spans carries no newlines.
    const norm = (s) => s.replace(/\s+/g, '');
    if (hasTree && (await tree.isVisible().catch(() => false))) {
      const second = rows.nth(1);
      const target = (await second.getAttribute('title')) ?? '';
      await second.click();
      // The path bar updates at once; the code pane keeps the previous file
      // until DynamicCodeBlock has highlighted the new one. Poll the pane.
      await page
        .waitForFunction(
          ([sel, prev]) => {
            const pre = document.querySelector(sel)?.querySelector('pre');
            return !!pre && pre.textContent.replace(/\s+/g, '') !== prev;
          },
          [`[id="guide-example-${id}"], [id="example-${id}"]`, norm(txt)],
          { timeout: 5000 },
        )
        .catch(() => {});
      const swapped = await shownSource();
      check(
        `${id}: file swap`,
        target !== 'TS.tsx' &&
          (await shownPath()) === target &&
          norm(swapped) !== norm(txt),
        `target=${target} shown=${await shownPath()} len=${swapped.length}`,
      );
      check(
        `${id}: active row`,
        (await tree
          .locator('[data-tree-row][aria-current="true"]')
          .getAttribute('title')
          .catch(() => null)) === target,
      );
    }
    const copied = await copyAndRead(page, () => copyBtn.click());
    const shown = await shownSource();
    check(
      `${id}: file copied`,
      copied.length > 0 && norm(copied) === norm(shown),
      `clip=${copied.length} shown=${shown.length}`,
    );
    check(
      `${id}: copy copied state`,
      await copiedShown(explorer.locator('button[aria-label="Copied"]')),
    );
    // Back to Preview so later steps can interact with the table.
    await panel
      .locator('button', { hasText: /^Preview$/ })
      .first()
      .click();
    // Example pages carry the page switcher in the panel header; guides do
    // not, since switching there would leave the guide.
    const onExamplePage = new URL(page.url()).pathname.startsWith(
      '/docs/examples/',
    );
    const switchers = await panel.locator('header [role="combobox"]').count();
    check(
      `${id}: panel switcher ${onExamplePage ? 'present' : 'absent'}`,
      switchers === (onExamplePage ? 1 : 0),
      `combobox=${switchers}`,
    );
    // Full screen (same button as the table toolbar's) toggles aria-pressed
    // and Escape leaves it again.
    const full = fullscreenButton(panel);
    check(`${id}: full screen button`, (await full.count()) === 1);
    if (await full.count()) {
      await full.first().click();
      check(
        `${id}: full screen on`,
        (await full.getAttribute('aria-pressed').catch(() => null)) === 'true',
      );
      await page.keyboard.press('Escape');
      check(
        `${id}: full screen off`,
        (await full.getAttribute('aria-pressed').catch(() => null)) === 'false',
      );
    }
    // Split button: Copy prompt leads and reads "Copied" after a click.
    const copyPrompt = panel
      .locator('header [aria-label="Open example"]')
      .getByRole('button', { name: 'Copy prompt' });
    check(`${id}: copy prompt button`, (await copyPrompt.count()) === 1);
    if (await copyPrompt.count()) {
      const text = await copyAndRead(page, () => copyPrompt.click());
      check(
        `${id}: prompt copied`,
        text.includes('shadcn@latest add') && text.includes(`example-${id}`),
        `len=${text.length}`,
      );
      check(
        `${id}: copied state`,
        await copiedShown(
          panel
            .locator('header [aria-label="Open example"]')
            .getByRole('button', { name: 'Copied' }),
        ),
      );
    }
    // Caret menu: copy install command, then the open-in items. The menu is
    // portaled, so its items are looked up on the page.
    const caret = moreActions(panel);
    check(`${id}: caret button`, (await caret.count()) === 1);
    if (await caret.count()) {
      await caret.first().click();
      const menu = page.locator('[role="menu"]');
      await menu.waitFor({ timeout: 5000 }).catch(() => {});
      const copyInstall = menu.getByRole('menuitem', {
        name: 'Copy install command',
      });
      const github = menu.getByRole('menuitem', { name: 'Open in GitHub' });
      check(`${id}: copy install item`, (await copyInstall.count()) === 1);
      check(
        `${id}: open in GitHub item`,
        (await github.count()) === 1 &&
          /github\.com/.test((await github.getAttribute('href')) ?? ''),
      );
      if (await copyInstall.count()) {
        const text = await copyAndRead(page, () => copyInstall.click());
        check(
          `${id}: install command copied`,
          text.includes('shadcn@latest add') && text.includes(`example-${id}`),
          `len=${text.length}`,
        );
      }
      await page.keyboard.press('Escape');
      await menu.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    }
  }
}

/** The phone width of site.mjs, also the phone of spec 74 (D156). */
const PHONE = { width: 390, height: 844 };

/** The full screen button of a panel's header (hidden on a phone, spec 74). */
export const fullscreenButton = (panel) =>
  panel.locator('header button[aria-label="Toggle full screen"]');

/**
 * The More actions button of a panel's header: one trigger at every width,
 * the arrow of the "Open example" group from `sm` up and the More button at
 * the end of row 2 on a phone (spec 74).
 */
export const moreActions = (panel) =>
  panel.locator('header button[aria-label="More actions"]');

/** Runs `run` at viewport `width`, then restores the page's viewport. */
async function atWidth({ page, width, run }) {
  const viewport = page.viewportSize() ?? { width: 1440, height: 900 };
  const height = width === PHONE.width ? PHONE.height : viewport.height;
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(300);
  try {
    return await run();
  } finally {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(300);
  }
}

/**
 * The visible controls (buttons and links) of a panel's header grouped into
 * rows by their vertical centre, each row left to right, with the header's
 * content right edge. A control's label is its aria-label or text; the name
 * select reads `select`, the step buttons `Previous` and `Next`.
 */
const toolbarRows = (panel) =>
  panel
    .locator('header')
    .first()
    .evaluate((header) => {
      const style = getComputedStyle(header);
      const box = header.getBoundingClientRect();
      const right =
        box.right -
        parseFloat(style.borderRightWidth) -
        parseFloat(style.paddingRight);
      const rows = [];
      for (const el of header.querySelectorAll('button, a')) {
        const r = el.getBoundingClientRect();
        if (!el.getClientRects().length || r.width < 2) continue;
        const label =
          el.getAttribute('role') === 'combobox'
            ? 'select'
            : (el.getAttribute('aria-label') ?? el.textContent ?? '')
                .trim()
                .replace(/^(Previous|Next)\b.*/, '$1')
                .replace(/^Copy prompt.*/, 'Copy prompt');
        const mid = (r.top + r.bottom) / 2;
        let row = rows.find((x) => Math.abs(x.mid - mid) < 8);
        if (!row) rows.push((row = { mid, controls: [] }));
        row.controls.push({ label, left: r.left, right: r.right });
      }
      rows.sort((a, b) => a.mid - b.mid);
      for (const row of rows) row.controls.sort((a, b) => a.left - b.left);
      return { right, rows: rows.map((row) => row.controls) };
    });

const labels = (row = []) => row.map((c) => c.label).join(' ');
const signature = (rows) => rows.map((row) => labels(row)).join(' / ');

/**
 * Opens the panel's More actions menu and reads its visible entries in
 * order, a separator as `---` and without the "soon" tag; the menu stays
 * open.
 */
async function openMoreMenu(page, panel) {
  await moreActions(panel)
    .click({ timeout: 5000 })
    .catch(() => {});
  const menu = page.locator('[role="menu"]');
  await menu.waitFor({ timeout: 5000 }).catch(() => {});
  return menu
    .evaluate((m) =>
      [...m.querySelectorAll('[role="menuitem"], [role="separator"]')]
        .filter((el) => el.getClientRects().length > 0)
        .map((el) =>
          el.getAttribute('role') === 'separator'
            ? '---'
            : (el.textContent ?? '').trim().replace(/soon$/, '').trim(),
        ),
    )
    .catch(() => []);
}

async function closeMenu(page) {
  await page.keyboard.press('Escape');
  await page
    .locator('[role="menu"]')
    .waitFor({ state: 'hidden', timeout: 5000 })
    .catch(() => {});
}

/** The menu's entries after the separator: today's Open in entries. */
const OPEN_IN = ['Open in GitHub', 'Open in StackBlitz', 'Open in CodeSandbox'];

/**
 * Spec 74 (D156): the toolbar of example or story panel `panel` at the phone
 * width. Two rows: previous, the name select stretched to next, next; then
 * Preview, Code, Both, the base switcher and the More button at the right
 * end. The More menu reads Open in Storybook, Copy prompt, Copy install
 * command, Fullscreen, then today's entries after a separator (a story page,
 * `story`, has no Copy prompt and no install command); the header shows no
 * Storybook, Copy prompt or full screen button. The Fullscreen entry sets
 * `data-fullscreen` on the panel, then reads Exit fullscreen and removes it.
 */
export async function phoneToolbar({ page, panel, check, story = false }) {
  await atWidth({
    page,
    width: PHONE.width,
    run: async () => {
      const { right, rows } = await toolbarRows(panel);
      const [one = [], two = []] = rows;
      const find = (row, label) => row.find((c) => c.label === label);
      const select = find(one, 'select');
      const next = find(one, 'Next');
      const more = find(two, 'More actions');
      check(
        'phone toolbar: two rows',
        rows.length === 2 &&
          labels(one) === 'Previous select Next' &&
          labels(two) === 'Preview Code Both Base More actions' &&
          next.left - select.right <= 12 &&
          next.right >= right - 2 &&
          more.right >= right - 2,
        signature(rows),
      );
      const entries = await openMoreMenu(page, panel);
      await closeMenu(page);
      const expected = [
        'Open in Storybook',
        ...(story ? [] : ['Copy prompt', 'Copy install command']),
        'Fullscreen',
        '---',
        ...OPEN_IN,
      ];
      const shown = rows
        .flat()
        .map((c) => c.label)
        .filter((l) =>
          ['Storybook', 'Copy prompt', 'Toggle full screen'].includes(l),
        );
      check(
        'phone toolbar: More menu',
        entries.join(',') === expected.join(',') && shown.length === 0,
        `${entries.join(',')} | header: ${shown.join(',')}`,
      );
      const isFull = async () =>
        (await panel.getAttribute('data-fullscreen')) !== null;
      const pick = async (name) => {
        await openMoreMenu(page, panel);
        const item = page.getByRole('menuitem', { name, exact: true });
        if (!(await item.count())) {
          await closeMenu(page);
          return false;
        }
        await item.click();
        await page.waitForTimeout(300);
        return true;
      };
      const entered = (await pick('Fullscreen')) && (await isFull());
      const left = entered && (await pick('Exit fullscreen'));
      const off = !(await isFull());
      if (!off) await page.keyboard.press('Escape');
      check(
        'phone toolbar: Fullscreen entry',
        entered && left && off,
        `on=${entered} exit=${left} off=${off}`,
      );
    },
  });
}

/**
 * Spec 74 (D156): the toolbar of guide panel `panel` at the phone width. Its
 * row 2 is Preview, Code, Both, the base switcher and the More button at the
 * right end, and the More menu opens.
 */
export async function phoneGuideToolbar({ page, panel, check }) {
  await atWidth({
    page,
    width: PHONE.width,
    run: async () => {
      const { right, rows } = await toolbarRows(panel);
      const row =
        rows.find((r) => r.some((c) => c.label === 'More actions')) ?? [];
      const more = row.at(-1);
      const entries = await openMoreMenu(page, panel);
      await closeMenu(page);
      check(
        'phone toolbar: guide panel',
        labels(row) === 'Preview Code Both Base More actions' &&
          more.right >= right - 2 &&
          entries.length > 0,
        `${signature(rows)} | menu: ${entries.join(',')}`,
      );
    },
  });
}

/**
 * Spec 74 (D156): from `sm` up the toolbar of panel `panel` is today's, at
 * viewport `width`: the Storybook link, Copy prompt, the arrow and the full
 * screen button are visible in the header,
 * the controls sit in the rows `rows` (signature, ` / ` between rows) and the
 * menu holds today's entries only.
 */
export async function desktopToolbar({
  page,
  panel,
  check,
  width,
  rows: expectedRows,
}) {
  await atWidth({
    page,
    width,
    run: async () => {
      const { rows } = await toolbarRows(panel);
      const shown = rows.flat().map((c) => c.label);
      const visible = [
        'Storybook',
        'Copy prompt',
        'More actions',
        'Toggle full screen',
      ].every((l) => shown.includes(l));
      const arrow = await moreActions(panel)
        .locator('svg.lucide-chevron-down')
        .isVisible()
        .catch(() => false);
      const entries = await openMoreMenu(page, panel);
      await closeMenu(page);
      const expected = ['Copy install command', '---', ...OPEN_IN];
      check(
        `toolbar: desktop unchanged at ${width}`,
        visible &&
          arrow &&
          signature(rows) === expectedRows &&
          entries.join(',') === expected.join(','),
        `${signature(rows)} | menu: ${entries.join(',')}`,
      );
    },
  });
}

/**
 * Example group (shadcn Tabs): clicks every tab in order and asserts each
 * example renders a table with rows. `tabs` lists [label, exampleId].
 */
export async function exampleGroup(page, tabs, check) {
  for (const [label, id] of tabs) {
    const tab = page.locator('[role="tab"]', { hasText: label }).first();
    check(`${id}: tab "${label}"`, (await tab.count()) === 1);
    if (!(await tab.count())) continue;
    await tab.click();
    await page.waitForTimeout(300);
    await example(page, id, check);
  }
}

/**
 * The docs header's base select (BaseSwitch, components/base-selector.tsx): a
 * button labelled "Base" that shows the current base and opens a radio menu
 * over the bases.
 */
export const headerBase = (page) =>
  page.locator('#nd-subnav button[aria-label="Base"]');

/** The base the header select shows. */
export const headerBaseLabel = async (page) =>
  ((await headerBase(page).textContent()) ?? '').trim();

/** Opens the header select's menu; returns its radio items. */
export const openHeaderBaseMenu = async (page) => {
  await headerBase(page).click();
  const items = page.getByRole('menuitemradio');
  await items
    .first()
    .waitFor({ timeout: 5000 })
    .catch(() => {});
  return items;
};

/**
 * Picks a base by label through the header select, then waits for the menu to
 * close. The current base is left alone: the menu has nothing to change then.
 */
export const pickHeaderBase = async (page, label) => {
  if ((await headerBaseLabel(page)) === label) return;
  const items = await openHeaderBaseMenu(page);
  await items.filter({ hasText: label }).click();
  await items
    .first()
    .waitFor({ state: 'detached', timeout: 5000 })
    .catch(() => {});
};

/**
 * The header select lists every base in BASES order (Base UI, Radix UI, React
 * Aria), the current one checked; the menu is closed again after.
 */
export async function headerBaseMenu(page, check, current) {
  const items = await openHeaderBaseMenu(page);
  const labels = (await items.allTextContents()).map((t) => t.trim());
  check(
    'header base menu lists the bases in order',
    labels.join(',') === BASES.map((e) => BASE_LABELS[e]).join(','),
    labels.join(', '),
  );
  const checked = page.locator('[role="menuitemradio"][aria-checked="true"]');
  check(
    'header base menu checks the current base',
    (await checked.count()) === 1 &&
      ((await checked.textContent()) ?? '').trim() === current,
  );
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
}

/** The base select in the toolbar of example `#example-<id>`. */
export const toolbarBase = (page, id) =>
  examplePanel(page, id).locator('header button[aria-label="Base"]');

/**
 * Picks a base by label through the toolbar select of example `#example-<id>`,
 * then waits for the menu to close. Same menu as the header select.
 */
export const pickToolbarBase = async (page, id, label) => {
  const button = toolbarBase(page, id);
  if (((await button.textContent()) ?? '').trim() === label) return;
  await button.click();
  const items = page.getByRole('menuitemradio');
  await items
    .first()
    .waitFor({ timeout: 5000 })
    .catch(() => {});
  await items.filter({ hasText: label }).click();
  await items
    .first()
    .waitFor({ state: 'detached', timeout: 5000 })
    .catch(() => {});
};

/**
 * Site-wide base switch (the header select above, or with `via: 'toolbar'`
 * the example's own toolbar select, which writes the same store and must
 * move the header select with it): Base UI re-renders example
 * `#example-<id>` (rows again, Base UI markup: Base UI collapsibles set
 * data-open/data-closed, Radix's set data-state), then React Aria does (rows
 * again, React Aria markup: React Aria Components set data-rac on what they
 * render, Radix and Base UI never do), while the Code view keeps showing the
 * base-neutral source, with `@/components/ui/shadcn-table` imports and no
 * `ui-radix`, `ui-base` or `ui-aria`; then Radix again, same source. The page
 * opens on the default base (Base UI) or the runner's --base, so the loop
 * starts by picking Radix UI. No console errors is asserted by the runner. The
 * explorer highlights the active file in the browser, so the code view's text
 * is read only once a `code` element is in the explorer.
 */
export async function baseSwitch(page, id, check, { via = 'header' } = {}) {
  const panel = examplePanel(page, id);
  const header = headerBase(page);
  check('base switch in header', (await header.count()) === 1);
  if (!(await header.count())) return;
  const toolbar = via === 'toolbar';
  if (toolbar) {
    check(
      `${id}: base switch in toolbar`,
      (await toolbarBase(page, id).count()) === 1,
    );
    if (!(await toolbarBase(page, id).count())) return;
  }
  const pickBase = async (label) => {
    if (!toolbar) return pickHeaderBase(page, label);
    await pickToolbarBase(page, id, label);
    check(
      `${id}: header follows toolbar to ${label}`,
      (await headerBaseLabel(page)) === label,
      await headerBaseLabel(page),
    );
  };
  const rows = panel.locator('table tbody tr');
  const code = panel.locator('[data-slot="code-explorer"] code');
  const source = async () => {
    await code
      .first()
      .waitFor({ timeout: 15000 })
      .catch(() => {});
    return (
      (await panel
        .locator('pre')
        .first()
        .textContent()
        .catch(() => '')) ?? ''
    );
  };
  const showCode = async () => {
    await panel
      .locator('button', { hasText: /^Code$/ })
      .first()
      .click();
    await page.waitForTimeout(200);
  };
  const showPreview = async () => {
    await panel
      .locator('button', { hasText: /^Preview$/ })
      .first()
      .click();
    await rows
      .first()
      .waitFor({ timeout: 60000 })
      .catch(() => {});
  };
  const pick = async (label) => {
    await pickBase(label);
    await rows
      .first()
      .waitFor({ timeout: 60000 })
      .catch(() => {});
  };
  const baseMarkup = () => panel.locator('[data-open], [data-closed]').count();
  const ariaMarkup = () => panel.locator('[data-rac]').count();
  const neutral = (text) =>
    text.includes("'@/components/ui/shadcn-table'") &&
    !text.includes('ui-radix') &&
    !text.includes('ui-base') &&
    !text.includes('ui-aria');
  await pick('Radix UI');
  check(`${id}: radix markup`, (await baseMarkup()) === 0);
  check(
    `${id}: radix markup, no react aria`,
    (await ariaMarkup()) === 0,
    `rac=${await ariaMarkup()}`,
  );
  await pick('Base UI');
  check(
    `${id}: base ui rows`,
    (await rows.count()) > 0,
    `rows=${await rows.count()}`,
  );
  check(
    `${id}: base ui markup`,
    (await baseMarkup()) > 0,
    `base=${await baseMarkup()}`,
  );
  check(
    `${id}: base ui markup, no react aria`,
    (await ariaMarkup()) === 0,
    `rac=${await ariaMarkup()}`,
  );
  await showCode();
  const baseSource = await source();
  check(
    `${id}: base ui source`,
    neutral(baseSource),
    `len=${baseSource.length}`,
  );
  await showPreview();
  await pick('React Aria');
  check(
    `${id}: react aria rows`,
    (await rows.count()) > 0,
    `rows=${await rows.count()}`,
  );
  check(
    `${id}: react aria markup`,
    (await ariaMarkup()) > 0,
    `rac=${await ariaMarkup()}`,
  );
  await showCode();
  const ariaSource = await source();
  check(
    `${id}: react aria source`,
    neutral(ariaSource),
    `len=${ariaSource.length}`,
  );
  await pickBase('Radix UI');
  await page.waitForTimeout(200);
  const radixSource = await source();
  check(
    `${id}: radix source again`,
    neutral(radixSource),
    `len=${radixSource.length}`,
  );
  await showPreview();
  check(`${id}: radix rows again`, (await rows.count()) > 0);
  check(
    `${id}: radix markup again`,
    (await baseMarkup()) === 0 && (await ariaMarkup()) === 0,
    `base=${await baseMarkup()} rac=${await ariaMarkup()}`,
  );
}

const DEMO_LAST = 'Now showing: View settings';
const DEMO_MIN_HOLD_MS = 15000;
// the six steps play their interactions before their state lands (F33), so
// the loop reaches the last step about 26 s after it starts
const DEMO_TIMEOUT_MS = 45000;

/**
 * Holds the home page through the full live demo loop on every base. The demo
 * (components/dev-home/v12/signal-demo.tsx) plays only while its toolbar has
 * room for its popovers below it, so it is scrolled into view centred; each
 * hold waits until its aria-live status reads the last step and lasts at
 * least DEMO_MIN_HOLD_MS. The first hold runs on the
 * base the page opened on (the default, Base UI, or the runner's --base); the
 * next two pick the other bases through the agent bar's base menu and reload. A
 * render loop or crash that needs time or the demo's step changes to surface
 * fails here (v0.3.0 died with React error #185 about 9.6 s after load, when
 * the demo's replay edit effect re-ran on every render): the runner's pageerror
 * and console listeners stay attached across the reload, and a renderer crash
 * fails `demo: no renderer crash`.
 */
export async function demoLoop({ page, check, base }) {
  const opened = BASE_LABELS[base] ?? BASE_LABELS[DEFAULT_BASE];
  let crashed = false;
  page.once('crash', () => {
    crashed = true;
  });
  const hold = async () => {
    const start = Date.now();
    const status = page.locator('[aria-label="Demo items"] [aria-live]');
    // the whole demo in view: it plays only while its toolbar has room for
    // the popovers below it (F48, D63)
    await page
      .locator('.v5-demo')
      .first()
      .waitFor({ timeout: DEMO_TIMEOUT_MS });
    await page.evaluate(() =>
      document.querySelector('.v5-demo')?.scrollIntoView({ block: 'center' }),
    );
    await status
      .filter({ hasText: DEMO_LAST })
      .first()
      .waitFor({ timeout: DEMO_TIMEOUT_MS });
    const rest = DEMO_MIN_HOLD_MS - (Date.now() - start);
    if (rest > 0) await page.waitForTimeout(rest);
    return Date.now() - start;
  };
  const run = async (name, before) => {
    try {
      if (before) await before();
      const ms = await hold();
      check(name, !crashed, `held=${ms}ms`);
    } catch (e) {
      check(name, false, String(e.message).split('\n')[0].slice(0, 160));
    }
  };
  /** Picks a base through the agent bar's menu, reloads, and asserts it kept. */
  const choose = (label) => async () => {
    const bar = page.locator('[data-slot="agent-bar"]');
    await bar.getByRole('button', { name: 'Choose base' }).click();
    const item = page.getByRole('menuitemradio', {
      name: label,
      exact: true,
    });
    await item.waitFor({ timeout: 5000 });
    await item.click();
    await page.reload({ waitUntil: 'networkidle', timeout: 90000 });
    const tab =
      (await bar
        .getByRole('radio', { name: /^command/i })
        .textContent()
        .catch(() => '')) ?? '';
    if (!tab.toLowerCase().includes(label.toLowerCase()))
      throw new Error(`base not kept after reload: ${tab.trim()}`);
  };
  await run(`demo: ${opened.toLowerCase()} reaches View settings`);
  for (const label of Object.values(BASE_LABELS).filter((l) => l !== opened)) {
    const name = `demo: ${label.toLowerCase()} reaches View settings`;
    if (crashed) check(name, false, 'skipped after crash');
    else await run(name, choose(label));
  }
  check('demo: no renderer crash', !crashed);
}

/**
 * The live-demo example (D78, D84) in panel `w`: each non-text filter (select,
 * range, date, multi-select) is added from the toolbar Filter button, its
 * chip editor opens, a value is set and the table shows the expected rows.
 * Each case starts from a fresh load, so no filter carries over. The rows
 * are fixed (examples/<base>/live-demo/makeData.ts), 10 per page. Before the
 * cases: the ten columns of D84 in order, and the table scrolls sideways at
 * a 1280 px viewport.
 */
export async function liveDemoFilters(page, w, check) {
  const editor = page.locator('[data-slot="popover-content"]:visible');
  const rows = w.locator('tbody tr');
  const headers = [
    'First Name',
    'Last Name',
    'Email',
    'City',
    'State',
    'Department',
    'Age',
    'Salary',
    'Joined',
    'Status',
  ];
  const texts = (await w.locator('thead th').allInnerTexts()).map((t) =>
    t.replace(/\s+/g, ' ').trim(),
  );
  check(
    'live-demo: ten columns in order',
    texts.length === headers.length && headers.every((h, i) => texts[i] === h),
    texts.join(' | '),
  );
  const size = page.viewportSize();
  await page.setViewportSize({ width: 1280, height: size?.height ?? 900 });
  // The nearest ancestor of the table that scrolls sideways.
  const scroll = await w
    .locator('table')
    .first()
    .evaluate((table) => {
      for (let el = table.parentElement; el; el = el.parentElement) {
        if (/auto|scroll/.test(getComputedStyle(el).overflowX))
          return { inner: el.scrollWidth, outer: el.clientWidth };
      }
      return null;
    });
  check(
    'live-demo: scrolls sideways at 1280 px',
    !!scroll && scroll.inner > scroll.outer,
    scroll ? `scrollWidth=${scroll.inner} clientWidth=${scroll.outer}` : '',
  );
  if (size) await page.setViewportSize(size);
  const settle = async (n) =>
    rows
      .nth(n)
      .waitFor({ state: 'detached', timeout: 5000 })
      .catch(() => {});
  const pick = async (name) => {
    await page
      .getByRole('option', { name, exact: true })
      .first()
      .click({ timeout: 5000 });
  };
  const cases = [
    {
      column: 'State',
      variant: 'select',
      expected: 3,
      set: async () => {
        await editor.getByLabel('Filter by State').first().click();
        await pick('Ohio');
      },
    },
    {
      column: 'Department',
      variant: 'select',
      expected: 6,
      set: async () => {
        await editor.getByLabel('Filter by Department').first().click();
        await pick('Engineering');
      },
    },
    {
      column: 'Age',
      variant: 'range',
      expected: 6,
      set: async () => {
        await editor.getByLabel('Min', { exact: true }).first().fill('30');
        await editor.getByLabel('Max', { exact: true }).first().fill('40');
      },
    },
    {
      column: 'Salary',
      variant: 'range',
      expected: 8,
      set: async () => {
        await editor.getByLabel('Min', { exact: true }).first().fill('70000');
        await editor.getByLabel('Max', { exact: true }).first().fill('100000');
      },
    },
    {
      column: 'Joined',
      variant: 'date',
      expected: 6,
      set: async () => {
        // The date picker's box: a typed date applies on Enter.
        const box = editor.locator('input[type="date"]').first();
        await box.fill('2023-01-01');
        await box.press('Enter');
      },
    },
    {
      column: 'Status',
      variant: 'multi-select',
      expected: 4,
      set: async () => {
        // React Aria labels the chip list too: target the input.
        await editor
          .getByRole('combobox', { name: 'Filter by Status' })
          .first()
          .click();
        await pick('Suspended');
      },
    },
  ];
  for (const [i, { column, variant, expected, set }] of cases.entries()) {
    const label = `live-demo: ${variant} filter (${column})`;
    try {
      if (i > 0) {
        await page.reload({ waitUntil: 'networkidle' });
        await rows.nth(9).waitFor({ timeout: 30000 });
      }
      await w.locator('button[aria-label="Filter"]').first().click();
      await editor
        .getByRole('option', { name: column, exact: true })
        .first()
        .click({ timeout: 5000 });
      await editor.first().waitFor({ timeout: 5000 });
      check(`${label} opens`, (await editor.count()) > 0);
      await set();
      await settle(expected);
      const n = await rows.count();
      check(`${label} filters rows`, n === expected, `rows=${n}`);
    } catch (e) {
      check(label, false, String(e.message).split('\n')[0].slice(0, 160));
    }
  }
  // Leave the page unfiltered for the checks that follow.
  await page.reload({ waitUntil: 'networkidle' });
  await rows
    .nth(9)
    .waitFor({ timeout: 30000 })
    .catch(() => {});
}

/**
 * The docs frame (D101, D102): the section tab row lists Get Started,
 * Examples, Guides, API in that order and marks `section` active; with
 * `toggle`, the hide button leads the row, hides the sidebar, keeps it
 * hidden over a reload and brings it back.
 */
export async function sectionFrame(
  page,
  check,
  section,
  { toggle = false } = {},
) {
  const row = page.locator('nav[aria-label="Sections"]');
  const tabs = (await row.locator('a').allTextContents()).map((t) => t.trim());
  check(
    'frame: tab order',
    tabs.join(',') === 'Get Started,Examples,Guides,API',
    tabs.join(','),
  );
  const active = (await row.locator('a[data-active]').allTextContents()).map(
    (t) => t.trim(),
  );
  check(
    `frame: ${section} tab active`,
    active.join(',') === section,
    active.join(','),
  );
  if (!toggle) return;
  // Q130: every tab has the same padding on both sides, so its label sits
  // centred over the underline; a hovered tab, active or not, takes the
  // page bar's hover fill, and the active tab keeps its accent colour.
  const style = (tab) =>
    tab.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        bg: s.backgroundColor,
        color: s.color,
        start: s.paddingInlineStart,
        end: s.paddingInlineEnd,
      };
    });
  for (const name of tabs) {
    const { start, end } = await style(row.locator('a', { hasText: name }));
    check(
      `frame: ${name} tab label is centred`,
      start === end && start !== '0px',
      `${start} / ${end}`,
    );
  }
  for (const name of [section, tabs.find((t) => t !== section)]) {
    const tab = row.locator('a', { hasText: name });
    const rest = await style(tab);
    await tab.hover();
    await page.waitForTimeout(300);
    const { bg, color } = await style(tab);
    check(
      `frame: hovered ${name} tab shows the hover fill`,
      bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent',
      bg,
    );
    if (name === section) {
      check(
        `frame: hovered ${name} tab keeps its colour`,
        color === rest.color,
        `${rest.color} -> ${color}`,
      );
    }
  }
  await page.mouse.move(0, 0);
  const rowStart = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Sections"]');
    const first = nav?.parentElement?.querySelector('button');
    return first?.getAttribute('aria-label') ?? '';
  });
  check(
    'frame: hide button leads the row',
    rowStart === 'Hide sidebar',
    rowStart,
  );
  const sidebarShown = () =>
    page.evaluate(() => {
      const box = document
        .querySelector('#nd-sidebar')
        ?.getBoundingClientRect();
      return !!box && box.width > 0 && box.right > 1;
    });
  check('frame: sidebar shown', await sidebarShown());
  await page.getByRole('button', { name: 'Hide sidebar' }).click();
  await page.waitForTimeout(600);
  check('frame: hide hides the sidebar', !(await sidebarShown()));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const show = page.getByRole('button', { name: 'Show sidebar' });
  check(
    'frame: hidden over a reload',
    (await show.count()) === 1 && !(await sidebarShown()),
  );
  await show.click();
  await page.waitForTimeout(600);
  check('frame: show brings it back', await sidebarShown());
}
