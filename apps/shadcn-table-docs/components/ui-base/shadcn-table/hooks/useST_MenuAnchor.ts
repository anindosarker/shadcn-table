import {
  type CSSProperties,
  type MouseEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';

export interface ST_MenuAnchorOptions {
  /** The element the menu opens from; `null` while closed. */
  anchorEl: HTMLElement | null;
  /** Sets or clears the anchor; the hook calls it on open, close and toggle. */
  setAnchorEl: (anchor: HTMLElement | null) => void;
}

export interface ST_MenuAnchor {
  /** Menu root `onOpenChange`: clears the anchor on close. */
  readonly onOpenChange: (open: boolean) => void;
  /** Opener click handler: closes when open from this anchor, opens otherwise. */
  readonly toggle: (anchor: HTMLElement) => void;
  /** The anchor's box this render, re-measured on resize, scroll and the end or cancel of an ancestor's animation or transition while open; the last box after close. */
  readonly rect: DOMRect | undefined;
  /** Spread on the visible opener: aria-haspopup, aria-expanded, onClick toggle. */
  readonly openerProps: {
    'aria-haspopup': 'menu';
    'aria-expanded': boolean;
    onClick: (event: MouseEvent<HTMLElement>) => void;
  };
  /** Spread on the invisible trigger span: fixed box over the anchor, hidden from the tree. */
  readonly spanProps: {
    style: CSSProperties;
    'aria-hidden': true;
    tabIndex: -1;
    inert: true;
  };
  /** Focuses the last anchor the menu opened from, read through a ref. */
  readonly focusAnchor: () => void;
  /** The last anchor the menu opened from; kept after close for focus return. */
  readonly anchorRef: RefObject<HTMLElement | null>;
}

const openMeasures = new Set<() => void>();
// One flush, as two hooks can share an anchor. React Aria places the menu in
// its own resize listener, which must find the anchor moved.
const measureOnResize = () =>
  flushSync(() => openMeasures.forEach((measure) => measure()));

const isSameBox = (a: DOMRect, b: DOMRect) =>
  a.left === b.left &&
  a.top === b.top &&
  a.width === b.width &&
  a.height === b.height;

/**
 * Menus open from an invisible span placed over the anchor, not from a button.
 * The menu restores focus after the anchor is cleared, so the last anchor is
 * kept in a ref and focused instead of the invisible trigger. A press on the
 * open menu's opener closes it as an outside press before the opener's click
 * arrives, so that click must not open the menu again.
 */
export const useST_MenuAnchor = ({
  anchorEl,
  setAnchorEl,
}: ST_MenuAnchorOptions): ST_MenuAnchor => {
  const lastAnchorRef = useRef<HTMLElement | null>(null);
  // The anchor a press landed on while its menu was open, until the next press.
  const pressedAnchorRef = useRef<HTMLElement | null>(null);
  const [measured, setMeasured] = useState<{
    anchor: HTMLElement | null;
    rect: DOMRect | undefined;
    // React Aria places an open menu again when the content box of its anchor
    // changes size, not when the anchor moves: a flip does that and keeps `rect`.
    hasPadding: boolean;
  }>({ anchor: null, rect: undefined, hasPadding: false });

  // On close the last box is kept, so the exit animation plays at the anchor.
  if (measured.anchor !== anchorEl) {
    setMeasured({
      ...measured,
      anchor: anchorEl,
      rect: anchorEl ? anchorEl.getBoundingClientRect() : measured.rect,
    });
  }

  useEffect(() => {
    if (!anchorEl) return;
    lastAnchorRef.current = anchorEl;
    let lastRect = measured.rect;
    const moveAnchor = (isPlacedAgain: boolean) => {
      const rect = anchorEl.getBoundingClientRect();
      // Tested outside the state update: React can render once more for an
      // update that changes nothing.
      if (lastRect && isSameBox(lastRect, rect)) return;
      lastRect = rect;
      setMeasured((last) => ({
        anchor: anchorEl,
        rect,
        hasPadding: last.hasPadding !== isPlacedAgain,
      }));
    };
    const measure = () => moveAnchor(false);
    const notePress = (event: PointerEvent) => {
      pressedAnchorRef.current =
        event.target instanceof Node && anchorEl.contains(event.target)
          ? anchorEl
          : null;
    };
    const forgetPress = () => {
      pressedAnchorRef.current = null;
    };
    // An anchor inside an animating popover moves until the animation ends.
    const measureAfterAnimation = (event: AnimationEvent) => {
      if (event.target instanceof Node && event.target.contains(anchorEl)) {
        measure();
      }
    };
    // A cancel can come from hiding the anchor, which then has no box to read.
    const measureAfterCancel = (event: AnimationEvent) => {
      if (anchorEl.getClientRects().length > 0) measureAfterAnimation(event);
    };
    // An anchor inside a popover moves after the first measure of a resize: at
    // once when the popover has no transition, else until its transition ends.
    const measureAfterResize = () => moveAnchor(true);
    const measureAfterTransition = (event: TransitionEvent) => {
      if (
        event.target instanceof Node &&
        event.target.contains(anchorEl) &&
        anchorEl.getClientRects().length > 0
      ) {
        moveAnchor(true);
      }
    };
    openMeasures.add(measure);
    window.addEventListener('resize', measureOnResize, true);
    window.addEventListener('resize', measureAfterResize);
    window.addEventListener('scroll', measure, true);
    document.addEventListener('animationend', measureAfterAnimation, true);
    document.addEventListener('animationcancel', measureAfterCancel, true);
    document.addEventListener('transitionend', measureAfterTransition, true);
    document.addEventListener('transitioncancel', measureAfterTransition, true);
    document.addEventListener('pointerdown', notePress, true);
    return () => {
      openMeasures.delete(measure);
      if (openMeasures.size === 0) {
        window.removeEventListener('resize', measureOnResize, true);
      }
      window.removeEventListener('resize', measureAfterResize);
      window.removeEventListener('scroll', measure, true);
      document.removeEventListener('animationend', measureAfterAnimation, true);
      document.removeEventListener('animationcancel', measureAfterCancel, true);
      document.removeEventListener(
        'transitionend',
        measureAfterTransition,
        true,
      );
      document.removeEventListener(
        'transitioncancel',
        measureAfterTransition,
        true,
      );
      document.removeEventListener('pointerdown', notePress, true);
      // Added during the closing press, so only the next press runs it.
      document.addEventListener('pointerdown', forgetPress, {
        capture: true,
        once: true,
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the box is read once per opener; `lastRect` follows it from there
  }, [anchorEl]);

  const rect = measured.anchor === anchorEl ? measured.rect : undefined;

  const toggle = (anchor: HTMLElement) => {
    const pressedWhileOpen = pressedAnchorRef.current === anchor;
    pressedAnchorRef.current = null;
    if (anchorEl === anchor) {
      setAnchorEl(null);
      return;
    }
    if (pressedWhileOpen) return;
    lastAnchorRef.current = anchor;
    setAnchorEl(anchor);
  };

  return {
    onOpenChange: (open) => {
      if (!open) setAnchorEl(null);
    },
    toggle,
    rect,
    openerProps: {
      'aria-haspopup': 'menu',
      'aria-expanded': !!anchorEl,
      onClick: (event) => toggle(event.currentTarget),
    },
    spanProps: {
      style: {
        position: 'fixed',
        left: rect?.left ?? 0,
        top: rect?.top ?? 0,
        width: rect?.width ?? 0,
        height: rect?.height ?? 0,
        boxSizing: 'border-box',
        paddingLeft: measured.hasPadding ? (rect?.width ?? 0) : 0,
        pointerEvents: 'none',
      },
      'aria-hidden': true,
      tabIndex: -1,
      inert: true,
    },
    focusAnchor: () => lastAnchorRef.current?.focus(),
    anchorRef: lastAnchorRef,
  };
};
