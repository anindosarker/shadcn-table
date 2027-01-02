import { type ReactNode, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui-aria/button';
import {
  type ST_RowData,
  type ST_TableInstance,
} from '@/components/ui-aria/shadcn-table/types';

const readPx = (element: HTMLElement, name: string) =>
  parseFloat(getComputedStyle(element).getPropertyValue(name)) || 0;

// Hidden cues are `invisible`, which also drops them from the accessibility
// tree and from hit testing; the wrapper carries `group/st-scroll`. The press
// keeps the centring: `buttonVariants`' `active:` nudge would replace the
// `-translate-y-1/2` and move the chevron from under the pointer.
const scrollButtonClassName =
  'pointer-events-none invisible absolute top-5 z-5 -translate-y-1/2 bg-card text-muted-foreground opacity-0 transition-[opacity,visibility] duration-200 active:not-aria-[haspopup]:-translate-y-1/2';

// A menu button, its menu open; `true` means `menu` in ARIA.
const openMenuButton =
  ':is([aria-haspopup="menu"], [aria-haspopup="true"])[aria-expanded="true"]';

// The button of a column's filter popover, its popover open; React Aria gives it
// no `aria-haspopup`.
const openFilterButton =
  'thead button[aria-expanded="true"]:not([aria-haspopup])';

/**
 * Calls `onRest` once `box` has kept its scroll position for 20 frames, for a
 * browser with no `scrollend` (Safari before 26.2). Returns its cancel.
 */
const watchRest = (box: HTMLElement, onRest: () => void) => {
  let left = box.scrollLeft;
  let stillFrames = 0;
  const check = () => {
    stillFrames = box.scrollLeft === left ? stillFrames + 1 : 0;
    left = box.scrollLeft;
    if (stillFrames === 20) onRest();
    else frame = requestAnimationFrame(check);
  };
  let frame = requestAnimationFrame(check);
  return () => cancelAnimationFrame(frame);
};

/** Ends the smooth scroll of `box` where it is. */
const endScroll = (box: HTMLElement) => {
  const left = box.scrollLeft;
  const hold = () => box.scrollTo({ behavior: 'instant', left });
  hold();
  // A browser draws a smooth scroll ahead of `scrollLeft` and adds the rest up to two frames after the stop.
  requestAnimationFrame(() => {
    hold();
    requestAnimationFrame(hold);
  });
};

/**
 * Two chevrons centred in the 40 px header row, just inside the pinned
 * columns' inner edges, shown while the table is hovered and that side has
 * hidden columns. A click scrolls 80 percent of the unpinned width. Render
 * inside the wrapper `useST_HorizontalOverflow` writes to.
 */
export const ST_ScrollButtons = <TData extends ST_RowData>({
  table,
}: {
  table: ST_TableInstance<TData>;
}): ReactNode => {
  const {
    options: {
      columnFilterDisplayMode,
      icons: { ChevronLeftIcon, ChevronRightIcon },
      localization,
    },
    refs: { tableContainerRef },
  } = table;

  const stopWatchingRef = useRef<(() => void) | null>(null);
  useEffect(() => () => stopWatchingRef.current?.(), []);

  const openButton =
    columnFilterDisplayMode === 'popover'
      ? `${openMenuButton}, ${openFilterButton}`
      : openMenuButton;

  // React Aria places an open menu once and does not follow a scroll, so a
  // chevron's scroll ends when a menu or a column's filter popover opens from
  // inside the box.
  const endScrollOnMenu = (box: HTMLElement) => {
    stopWatchingRef.current?.();
    const stopWatching = () => {
      menuButtons.disconnect();
      cellMenu.unsubscribe();
      box.removeEventListener('scrollend', stopWatching);
      cancelRest?.();
    };
    const end = () => {
      stopWatching();
      endScroll(box);
    };
    const menuButtons = new MutationObserver((records) => {
      const opened = records.some(
        ({ target }) => target instanceof Element && target.matches(openButton),
      );
      if (opened) end();
    });
    menuButtons.observe(box, {
      attributeFilter: ['aria-expanded'],
      subtree: true,
    });
    // The cell action menu opens on a right click and has no button.
    const cellMenu = table.atoms.actionCell.subscribe((cell) => {
      if (cell) end();
    });
    box.addEventListener('scrollend', stopWatching);
    const cancelRest =
      'onscrollend' in window ? undefined : watchRest(box, stopWatching);
    stopWatchingRef.current = stopWatching;
  };

  const scrollByPage = (direction: -1 | 1) => {
    const box = tableContainerRef.current;
    if (!box) return;
    const pinned = readPx(box, '--st-pin-start') + readPx(box, '--st-pin-end');
    const visible = Math.max(box.clientWidth - pinned, 0);
    const rtl = getComputedStyle(box).direction === 'rtl' ? -1 : 1;
    endScrollOnMenu(box);
    box.scrollBy({ behavior: 'smooth', left: direction * rtl * visible * 0.8 });
  };

  return (
    <>
      <button
        aria-label={localization.scrollLeft}
        className={cn(
          buttonVariants({ size: 'icon-xs', variant: 'ghost' }),
          scrollButtonClassName,
          'inset-s-[calc(var(--st-pin-start)+(--spacing(1)))] group-hover/st-scroll:group-data-overflow-start/st-scroll:pointer-events-auto group-hover/st-scroll:group-data-overflow-start/st-scroll:visible group-hover/st-scroll:group-data-overflow-start/st-scroll:opacity-100',
        )}
        data-slot="button"
        onClick={() => scrollByPage(-1)}
        tabIndex={-1}
        type="button"
      >
        <ChevronLeftIcon className="rtl:rotate-180" />
      </button>
      <button
        aria-label={localization.scrollRight}
        className={cn(
          buttonVariants({ size: 'icon-xs', variant: 'ghost' }),
          scrollButtonClassName,
          'inset-e-[calc(var(--st-pin-end)+var(--st-scrollbar-y)+(--spacing(1)))] group-hover/st-scroll:group-data-overflow-end/st-scroll:pointer-events-auto group-hover/st-scroll:group-data-overflow-end/st-scroll:visible group-hover/st-scroll:group-data-overflow-end/st-scroll:opacity-100',
        )}
        data-slot="button"
        onClick={() => scrollByPage(1)}
        tabIndex={-1}
        type="button"
      >
        <ChevronRightIcon className="rtl:rotate-180" />
      </button>
    </>
  );
};
