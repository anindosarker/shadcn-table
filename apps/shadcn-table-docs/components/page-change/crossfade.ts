import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

/** An element of a copy and the scroll its original had. */
type Scroll = { element: Element; top: number; left: number };

/** The custom properties computed on `<html>`, by name. */
type Tokens = Map<string, string>;

/** A copy of one part of the old page: its box, its scrolls and the tokens of the old page. */
export type PartCopy = {
  copy: HTMLElement;
  box: DOMRect;
  scrolls: Scroll[];
  tokens: Tokens;
};

type PlayOptions = {
  /** The parts of the new page that fade in. */
  parts: HTMLElement[];
  /** The copies of the old parts that fade out; none with reduced motion. */
  copies: PartCopy[];
  /** The copies go before it, so the new parts paint over them. */
  anchor: HTMLElement;
};

type Run = {
  timeline: gsap.core.Timeline;
  parts: HTMLElement[];
  holders: HTMLElement[];
};

/** The timing of the crossfade: the values of the web template. Durations in seconds. */
export const PAGE_CHANGE = {
  enter: { duration: 0.25, ease: '0.22, 1, 0.36, 1' },
  exit: { duration: 0.2, ease: '0.4, 0, 1, 1' },
} as const;

const ENTER_EASE = 'page-change-enter';
const EXIT_EASE = 'page-change-exit';
/** Marks each holder of a copy; the docs E2E reads it. */
const HOLDER_ATTRIBUTE = 'data-page-change-copy';
/** Holds the id an element of a copy had; the mirrored rules match it. */
const COPY_ID_ATTRIBUTE = 'data-page-change-id';
/** An id selector; `\#` is an escaped character of a class name. */
const ID_SELECTOR = /(?<!\\)#(-?[_a-zA-Z][\w-]*)/g;
/** An attribute selector on `id`, such as `[id^='props-']`. */
const ID_ATTRIBUTE = /\[id(?=[\]=~|^$*\s])/g;
const HAS = ':has(';
const CLEARED = 'opacity,transition';

let run: Run | null = null;

/** Registers the eases and the rules that style a copy as its part. */
export function setUp() {
  gsap.registerPlugin(CustomEase);
  CustomEase.create(ENTER_EASE, PAGE_CHANGE.enter.ease);
  CustomEase.create(EXIT_EASE, PAGE_CHANGE.exit.ease);
  mirrorIdRules();
}

/** Copies the parts that are on the screen, before React replaces them. */
export function snapshot(parts: HTMLElement[]): PartCopy[] {
  const tokens = rootTokens();
  return parts
    .filter((part) => part.getClientRects().length > 0)
    .map((part) => ({
      ...copyOf(part),
      box: part.getBoundingClientRect(),
      tokens,
    }));
}

/** Fades the copies out and the new parts in, both from time 0. */
export function play({ parts, copies, anchor }: PlayOptions) {
  end();
  const tokens = copies.length > 0 ? changedTokens(copies[0].tokens) : [];
  const holders = copies.map((copy) => hold(copy, anchor, tokens));
  document.documentElement.dataset.pageChange = 'running';
  // #nd-toc has a CSS transition on its opacity, which would lag every frame of the tween.
  gsap.set(parts, { transition: 'none' });
  const timeline = gsap.timeline({ onComplete: end });
  if (holders.length > 0) {
    timeline.to(
      holders,
      { opacity: 0, duration: PAGE_CHANGE.exit.duration, ease: EXIT_EASE },
      0,
    );
  }
  timeline.fromTo(
    parts,
    { opacity: 0 },
    { opacity: 1, duration: PAGE_CHANGE.enter.duration, ease: ENTER_EASE },
    0,
  );
  run = { timeline, parts, holders };
}

/** Ends the running crossfade: no copy and no inline style of it stays. */
export function end() {
  if (!run) return;
  const { timeline, parts, holders } = run;
  run = null;
  timeline.kill();
  for (const holder of holders) holder.remove();
  gsap.set(parts, { clearProps: CLEARED });
  document.documentElement.dataset.pageChange = 'ready';
}

function copyOf(part: HTMLElement) {
  const copy = part.cloneNode(true) as HTMLElement;
  const targets = [copy, ...copy.querySelectorAll('*')];
  const scrolls = [part, ...part.querySelectorAll('*')].flatMap(
    (source, index): Scroll[] =>
      source.scrollTop || source.scrollLeft
        ? [
            {
              element: targets[index],
              top: source.scrollTop,
              left: source.scrollLeft,
            },
          ]
        : [],
  );
  for (const element of [copy, ...copy.querySelectorAll('[id]')]) {
    if (!element.id) continue;
    element.setAttribute(COPY_ID_ATTRIBUTE, element.id);
    element.removeAttribute('id');
  }
  for (const script of copy.querySelectorAll('script')) script.remove();
  const pictures = part.querySelectorAll('canvas');
  copy.querySelectorAll('canvas').forEach((canvas, index) => {
    try {
      canvas.getContext('2d')?.drawImage(pictures[index], 0, 0);
    } catch {
      // A canvas of zero size cannot be drawn.
    }
  });
  return { copy, scrolls };
}

/** Puts a copy where its part was on the screen, under the new page. */
function hold(
  { copy, box, scrolls }: PartCopy,
  anchor: HTMLElement,
  tokens: [string, string][],
) {
  const holder = document.createElement('div');
  holder.setAttribute(HOLDER_ATTRIBUTE, '');
  holder.setAttribute('aria-hidden', 'true');
  holder.inert = true;
  Object.assign(holder.style, {
    position: 'fixed',
    zIndex: '0',
    left: '0px',
    top: '0px',
    overflow: 'clip',
    pointerEvents: 'none',
  });
  for (const [name, value] of tokens) holder.style.setProperty(name, value);
  anchor.before(holder);
  const origin = holder.getBoundingClientRect();
  Object.assign(holder.style, {
    left: `${box.left - origin.left}px`,
    top: `${box.top - origin.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
  });
  Object.assign(copy.style, { width: '100%', height: '100%' });
  holder.append(copy);
  for (const { element, top, left } of scrolls) {
    element.scrollTop = top;
    element.scrollLeft = left;
  }
  // A CSS animation starts again in a copy (a toolbar button zooms in): show its end.
  for (const animation of holder.getAnimations({ subtree: true })) {
    try {
      animation.finish();
    } catch {
      animation.cancel();
    }
  }
  return holder;
}

function rootTokens(): Tokens {
  const style = getComputedStyle(document.documentElement);
  const tokens: Tokens = new Map();
  for (const name of Array.from(style)) {
    if (name.startsWith('--')) tokens.set(name, style.getPropertyValue(name));
  }
  return tokens;
}

/**
 * The tokens `<html>` computes differently on the new page (`--font-mono`,
 * `--code-tok-kw`), with their old values; `initial` for a token only the new page has.
 */
function changedTokens(old: Tokens): [string, string][] {
  const changed: [string, string][] = [];
  const now = rootTokens();
  for (const [name, value] of old) {
    if (now.get(name) !== value) changed.push([name, value]);
  }
  for (const name of now.keys()) {
    if (!old.has(name)) changed.push([name, 'initial']);
  }
  return changed;
}

/**
 * The docs style the parts by id (`#nd-page .prose`), and a copy has no id:
 * each rule with an id gets a twin that matches the id kept in an attribute.
 */
function mirrorIdRules() {
  const rules: string[] = [];
  for (const sheet of document.styleSheets) {
    try {
      rules.push(...idRuleTwins(sheet.cssRules, []));
    } catch {
      // The rules of a stylesheet from another origin cannot be read.
    }
  }
  const style = document.createElement('style');
  style.setAttribute(COPY_ID_ATTRIBUTE, '');
  document.head.append(style);
  for (const rule of rules) {
    try {
      style.sheet?.insertRule(rule, style.sheet.cssRules.length);
    } catch {
      // A selector with `#` inside a string cannot be mirrored.
    }
  }
}

function idRuleTwins(list: CSSRuleList, wrappers: string[]): string[] {
  return [...list].flatMap((rule) => {
    if (rule instanceof CSSGroupingRule) {
      const at = rule.cssText.slice(0, rule.cssText.indexOf('{'));
      return idRuleTwins(rule.cssRules, [...wrappers, at]);
    }
    if (!(rule instanceof CSSStyleRule)) return [];
    const twins = complexSelectors(rule.selectorText)
      .map(twinSelector)
      .filter((selector) => selector !== null);
    if (twins.length === 0) return [];
    const twin = `${twins.join(',')}{${rule.style.cssText}}`;
    return [wrappers.reduceRight((inner, at) => `${at}{${inner}}`, twin)];
  });
}

/**
 * The twin of one complex selector, or `null` when it has no id. An id only
 * inside `:has()` (`html:has(#nd-notebook-layout)`) puts the twin on the
 * holder: on `html` it would style the new page while a copy is shown.
 */
function twinSelector(selector: string) {
  const spans = hasSpans(selector);
  const outside = spans.reduceRight(
    (text, [start, end]) => text.slice(0, start) + text.slice(end),
    selector,
  );
  if (hasId(outside)) return swapIds(selector);
  if (!hasId(selector)) return null;
  return swapIds(
    spans.reduceRight(
      (text, [start, end]) =>
        hasId(selector.slice(start, end))
          ? `${text.slice(0, start)} [${HOLDER_ATTRIBUTE}]${text.slice(start)}`
          : text,
      selector,
    ),
  );
}

const hasId = (selector: string) =>
  selector.search(ID_SELECTOR) !== -1 || selector.search(ID_ATTRIBUTE) !== -1;

const swapIds = (selector: string) =>
  selector
    .replace(ID_SELECTOR, `[${COPY_ID_ATTRIBUTE}="$1"]`)
    .replace(ID_ATTRIBUTE, `[${COPY_ID_ATTRIBUTE}`);

/** Splits a selector list at its commas outside `( )`. */
function complexSelectors(list: string) {
  const selectors: string[] = [];
  let start = 0;
  eachCharacter(list, (index, depth) => {
    if (list[index] !== ',' || depth > 0) return;
    selectors.push(list.slice(start, index));
    start = index + 1;
  });
  return [...selectors, list.slice(start)].map((selector) => selector.trim());
}

/** The `:has(...)` parts of a selector, each as its start and its end. */
function hasSpans(selector: string) {
  const spans: [number, number][] = [];
  let open: { start: number; depth: number } | null = null;
  eachCharacter(selector, (index, depth) => {
    if (!open && selector.startsWith(HAS, index))
      open = { start: index, depth };
    else if (open && selector[index] === ')' && depth === open.depth) {
      spans.push([open.start, index + 1]);
      open = null;
    }
  });
  return spans;
}

/**
 * Calls `visit` with each character of a selector outside an escape or a
 * string, and the depth of `( )` it is at; a `(` and its `)` share a depth.
 */
function eachCharacter(
  selector: string,
  visit: (index: number, depth: number) => void,
) {
  let depth = 0;
  for (let index = 0; index < selector.length; index++) {
    const character = selector[index];
    if (character === '\\') {
      index++;
      continue;
    }
    if (character === '"' || character === "'") {
      const close = selector.indexOf(character, index + 1);
      if (close === -1) return;
      index = close;
      continue;
    }
    if (character === ')') depth--;
    visit(index, depth);
    if (character === '(') depth++;
  }
}
