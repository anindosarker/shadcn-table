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

const menuOpener =
  ':is([aria-haspopup="menu"], [aria-haspopup="true"]):not(:disabled)';
const menuKeys = ['Enter', ' ', 'ArrowDown', 'ArrowUp'];

/** Whether a press, click or key is one that opens a menu from its button. */
const opensMenu = (event: Event) => {
  if (event instanceof KeyboardEvent && !menuKeys.includes(event.key)) {
    return false;
  }
  if (event instanceof MouseEvent && event.button !== 0) return false;
  return event.target instanceof Element && !!event.target.closest(menuOpener);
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
      icons: { ChevronLeftIcon, ChevronRightIcon },
      localization,
    },
    refs: { tableContainerRef },
  } = table;

  const scrollWatchRef = useRef<AbortController | null>(null);
  useEffect(() => () => scrollWatchRef.current?.abort(), []);

  // React Aria places an open menu once and does not follow a scroll, so a
  // chevron's scroll ends when a menu opens from inside the box.
  const endScrollOnMenu = (box: HTMLElement) => {
    scrollWatchRef.current?.abort();
    const watch = new AbortController();
    const { signal } = watch;
    scrollWatchRef.current = watch;
    const end = () => {
      watch.abort();
      endScroll(box);
    };
    for (const type of ['pointerdown', 'keydown', 'click']) {
      box.addEventListener(type, (event) => opensMenu(event) && end(), {
        capture: true,
        signal,
      });
    }
    const cellMenu = table.atoms.actionCell.subscribe((cell) => cell && end());
    signal.addEventListener('abort', () => cellMenu.unsubscribe());
    box.addEventListener('scrollend', () => watch.abort(), { signal });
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
