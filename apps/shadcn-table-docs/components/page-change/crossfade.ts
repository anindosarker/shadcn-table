import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

/** A copy of one part of the old page and its box on the screen. */
export type PartCopy = { copy: HTMLElement; box: DOMRect };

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
  return parts
    .filter((part) => part.getClientRects().length > 0)
    .map((part) => ({ copy: copyOf(part), box: part.getBoundingClientRect() }));
}

/** Fades the copies out and the new parts in, both from time 0. */
export function play({ parts, copies, anchor }: PlayOptions) {
  end();
  const holders = copies.map((copy) => hold(copy, anchor));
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
  return copy;
}

/** Puts a copy where its part was on the screen, under the new page. */
function hold({ copy, box }: PartCopy, anchor: HTMLElement) {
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
  return holder;
}

/**
 * The docs style the parts by id (`#nd-page .prose`), and a copy has no id:
 * each rule with an id gets a twin that matches the id kept in an attribute.
 */
function mirrorIdRules() {
  const rules: string[] = [];
  for (const sheet of document.styleSheets) {
    try {
      collectIdRules(sheet.cssRules, [], rules);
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

function collectIdRules(list: CSSRuleList, wrappers: string[], out: string[]) {
  for (const rule of list) {
    if (rule instanceof CSSStyleRule) {
      const selector = rule.selectorText;
      // `:has(#id)` would match the new page when the copy has the element.
      if (selector.search(ID_SELECTOR) === -1 || selector.includes(':has(')) {
        continue;
      }
      const mirrored = `${selector.replace(ID_SELECTOR, `[${COPY_ID_ATTRIBUTE}="$1"]`)}{${rule.style.cssText}}`;
      out.push(
        wrappers.reduceRight((inner, at) => `${at}{${inner}}`, mirrored),
      );
    } else if (rule instanceof CSSGroupingRule) {
      const at = rule.cssText.slice(0, rule.cssText.indexOf('{'));
      collectIdRules(rule.cssRules, [...wrappers, at], out);
    }
  }
}
