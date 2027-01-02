import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSelector } from '@tanstack/react-store';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { useST_Rows } from '@/components/ui-radix/shadcn-table/hooks/useST_Rows';
import { useST_RowVirtualizer } from '@/components/ui-radix/shadcn-table/hooks/useST_RowVirtualizer';
import { useST_RowFlip } from '@/components/ui-radix/shadcn-table/hooks/useST_RowFlip';
import {
  type ST_ColumnVirtualizer,
  type ST_Row,
  type ST_RowData,
  type ST_TableInstance,
  type ST_VirtualItem,
  type TableBodyProps,
} from '@/components/ui-radix/shadcn-table/types';
import { parseFromValuesOrFunc } from '@/components/ui-radix/shadcn-table/shared/utils/utils';
import { getPinnedStackOverflows } from '@/components/ui-radix/shadcn-table/shared/utils/virtualization.utils';
import { ST_OverflowTooltipProvider } from '@/components/ui-radix/shadcn-table/components/body/ST_OverflowText';
import { ST_TableBodyRow } from '@/components/ui-radix/shadcn-table/components/body/ST_TableBodyRow';
import { useSTContext } from '@/components/ui-radix/shadcn-table/context/ST_TableContext';

export interface ST_TableBodyProps extends TableBodyProps {
  columnVirtualizer?: ST_ColumnVirtualizer;
}

// While the root waits for a stored view (`data-st-view-pending`), every
// cell hides its content and shows a skeleton bar.
const tableBodyVariants = cva(
  "group-data-st-view-pending/st:[&_td]:text-transparent group-data-st-view-pending/st:[&_td>*]:invisible group-data-st-view-pending/st:[&_td]:before:absolute group-data-st-view-pending/st:[&_td]:before:inset-s-2 group-data-st-view-pending/st:[&_td]:before:top-1/2 group-data-st-view-pending/st:[&_td]:before:h-4 group-data-st-view-pending/st:[&_td]:before:w-3/5 group-data-st-view-pending/st:[&_td]:before:-translate-y-1/2 group-data-st-view-pending/st:[&_td]:before:rounded group-data-st-view-pending/st:[&_td]:before:bg-muted group-data-st-view-pending/st:[&_td]:before:content-['']",
  {
    variants: {
      layout: { grid: 'grid', semantic: '' },
    },
  },
);

// Pinned rows that do not fit in the table box are loose (not sticky), and the
// ResizeObserver covers the height changes that do not render the body.
const useLoosePinnedRows = <TData extends ST_RowData>(
  table: ST_TableInstance<TData>,
  {
    hasBottomBody,
    hasStickyRows,
    hasTopBody,
  }: { hasBottomBody: boolean; hasStickyRows: boolean; hasTopBody: boolean },
) => {
  const {
    options: { enableRowVirtualization },
    refs: { tableContainerRef, tableRef },
  } = table;
  const [isLoose, setIsLoose] = useState(false);
  const [topHeight, setTopHeight] = useState(0);
  const measuredRef = useRef({ isLoose, topHeight });

  const measure = useCallback(() => {
    const bodies = tableRef.current?.tBodies;
    if (!bodies) return;
    const top = hasTopBody ? bodies[0].offsetHeight : 0;
    let pinnedHeight =
      top + (hasBottomBody ? bodies[bodies.length - 1].offsetHeight : 0);
    if (hasStickyRows) {
      const density = table.atoms.density.get();
      const densityHeight =
        density === 'compact' ? 40 : density === 'comfortable' ? 48 : 56;
      for (const row of bodies[0].rows) {
        if (!row.hasAttribute('data-pinned')) continue;
        // A sticky row takes at least the step that its insets are made of.
        pinnedHeight += Math.max(
          row.offsetHeight,
          parseInt(row.style.height, 10) || densityHeight,
        );
      }
    }
    const overflows = getPinnedStackOverflows({ pinnedHeight, table });
    const looseTopHeight = overflows && enableRowVirtualization ? top : 0;
    // Setting an unchanged state here would still render the body once more.
    if (
      overflows === measuredRef.current.isLoose &&
      looseTopHeight === measuredRef.current.topHeight
    ) {
      return;
    }
    measuredRef.current = { isLoose: overflows, topHeight: looseTopHeight };
    setIsLoose(overflows);
    setTopHeight(looseTopHeight);
  }, [
    enableRowVirtualization,
    hasBottomBody,
    hasStickyRows,
    hasTopBody,
    table,
    tableRef,
  ]);

  // Before paint, so a change of the pins never shows the old state.
  useLayoutEffect(measure);

  const hasPinnedRows = hasBottomBody || hasStickyRows || hasTopBody;
  useEffect(() => {
    const tableElement = tableRef.current;
    if (
      !hasPinnedRows ||
      !tableContainerRef.current ||
      !tableElement ||
      typeof ResizeObserver === 'undefined'
    ) {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(tableContainerRef.current);
    observer.observe(tableElement);
    for (const body of tableElement.tBodies) observer.observe(body);
    return () => observer.disconnect();
  }, [hasPinnedRows, measure, tableContainerRef, tableRef]);

  return { isLoose, topHeight };
};

export const ST_TableBody = <TData extends ST_RowData>({
  columnVirtualizer,
  ...rest
}: ST_TableBodyProps) => {
  const table = useSTContext<TData>();
  const {
    getBottomRows,
    getIsSomeRowsPinned,
    getTopRows,
    options: {
      enableRowPinning,
      enableRowVirtualization,
      enableStickyFooter,
      layoutMode,
      localization,
      renderDetailPanel,
      renderEmptyRowsFallback,
      rowPinningDisplayMode,
      rowVirtualizerOptions,
      stTableBodyProps,
    },
    refs: { tableFooterRef, tableHeadRef, tableLayoutRef },
  } = table;

  const tableBodyProps = {
    ...parseFromValuesOrFunc(stTableBodyProps, { table }),
    ...rest,
  };

  const rowPinning = useSelector(table.atoms.rowPinning);

  // useST_Rows subscribes this body to every slice that feeds the row model
  // (filters, global filter, sorting, grouping, expanded, pagination, row
  // pinning, creating row), so the row model reads below stay current.
  const rows = useST_Rows(table);
  useST_RowFlip(table, rows);

  // The sticky stacking order: the pinned rows as the body shows them, the
  // rows kept from other pages included.
  const pinnedRowIds = useMemo(() => {
    if (!rowPinning.bottom?.length && !rowPinning.top?.length) return [];
    return rows.filter((row) => row.getIsPinned()).map((r) => r.id);
  }, [rowPinning, rows]);

  const isStickyMode = !!rowPinningDisplayMode?.includes('sticky');
  const { isLoose, topHeight } = useLoosePinnedRows(table, {
    hasBottomBody: !isStickyMode && getIsSomeRowsPinned('bottom'),
    hasStickyRows:
      isStickyMode && !enableRowVirtualization && pinnedRowIds.length > 0,
    hasTopBody: !isStickyMode && getIsSomeRowsPinned('top'),
  });

  // Under a loose top body the virtual rows start further down the scroll.
  const virtualizerOptions =
    topHeight > 0
      ? parseFromValuesOrFunc(rowVirtualizerOptions, { table })
      : undefined;
  const rowVirtualizer = useST_RowVirtualizer(
    topHeight > 0
      ? {
          ...table,
          options: {
            ...table.options,
            rowVirtualizerOptions: {
              ...virtualizerOptions,
              scrollMargin: (virtualizerOptions?.scrollMargin ?? 0) + topHeight,
            },
          },
        }
      : table,
    rows,
  );

  const virtualRows =
    topHeight > 0
      ? rowVirtualizer?.virtualRows.map((virtualRow) => ({
          ...virtualRow,
          end: virtualRow.end - topHeight,
          start: virtualRow.start - topHeight,
        }))
      : rowVirtualizer?.virtualRows;

  // A sticky pinned virtual row leaves the absolute layout: it sits in its
  // own grid track at its offset in the list, so the browser keeps it stuck
  // between the head and the foot as it does a row without virtualization.
  // A stack higher than the scroll container keeps the absolute layout.
  const pinnedStackOverflows =
    !!rowVirtualizer &&
    pinnedRowIds.length > 0 &&
    getPinnedStackOverflows({
      pinnedCount: pinnedRowIds.length,
      rowHeight: rowVirtualizer.options.estimateSize(0),
      table,
    });
  const stickyPinnedTracks = useMemo(() => {
    if (
      !virtualRows ||
      !enableRowPinning ||
      !rowPinningDisplayMode?.includes('sticky') ||
      !pinnedRowIds.length ||
      pinnedStackOverflows
    ) {
      return undefined;
    }
    const gridRows = new Map<string, number>();
    const tracks: string[] = [];
    let end = 0;
    for (const virtualRow of virtualRows) {
      if (renderDetailPanel && virtualRow.index % 2 === 1) continue;
      const row =
        rows[renderDetailPanel ? virtualRow.index / 2 : virtualRow.index];
      if (!row?.getIsPinned()) continue;
      tracks.push(`${Math.max(virtualRow.start - end, 0)}px`, 'auto');
      gridRows.set(row.id, tracks.length);
      end = Math.max(end, virtualRow.end);
    }
    return gridRows.size
      ? { gridRows, gridTemplateRows: tracks.join(' ') }
      : undefined;
  }, [
    enableRowPinning,
    pinnedRowIds,
    pinnedStackOverflows,
    renderDetailPanel,
    rowPinningDisplayMode,
    rows,
    virtualRows,
  ]);

  // The rows are created outside the state subscription, so a full screen or
  // filter change re-renders only the tbody elements, not every row.

  // Only the last body with rows gets `numRows`: its last row ends the table.
  const bottomRows =
    !rowPinningDisplayMode?.includes('sticky') && getIsSomeRowsPinned('bottom')
      ? getBottomRows().map((row, staticRowIndex, pinnedRows) => {
          const props = {
            columnVirtualizer,
            numRows: pinnedRows.length,
            row,
            staticRowIndex,
          };
          return <ST_TableBodyRow key={row.id} {...props} />;
        })
      : null;

  const topRows =
    !rowPinningDisplayMode?.includes('sticky') && getIsSomeRowsPinned('top')
      ? getTopRows().map((row, staticRowIndex, pinnedRows) => {
          const props = {
            columnVirtualizer,
            numRows:
              bottomRows?.length || rows.length ? undefined : pinnedRows.length,
            row,
            staticRowIndex,
          };
          return <ST_TableBodyRow key={row.id} {...props} />;
        })
      : null;

  const centerRows = (virtualRows ?? rows).map(
    (rowOrVirtualRow, staticRowIndex) => {
      let row = rowOrVirtualRow as ST_Row<TData>;
      if (rowVirtualizer) {
        if (renderDetailPanel) {
          if (rowOrVirtualRow.index % 2 === 1) {
            return null;
          } else {
            staticRowIndex = rowOrVirtualRow.index / 2;
          }
        } else {
          staticRowIndex = rowOrVirtualRow.index;
        }
        row = rows[staticRowIndex];
      }
      const props = {
        columnVirtualizer,
        numRows: bottomRows?.length ? undefined : rows.length,
        pinnedRowIds: isLoose ? undefined : pinnedRowIds,
        row,
        rowVirtualizer,
        staticRowIndex,
        stickyGridRow: stickyPinnedTracks?.gridRows.get(row.id),
        virtualRow: rowVirtualizer
          ? (rowOrVirtualRow as ST_VirtualItem)
          : undefined,
      };
      const key = `${row.id}-${row.index}`;
      return <ST_TableBodyRow key={key} {...props} />;
    },
  );

  return (
    <table.Subscribe
      selector={(state) => ({
        columnFilters: state.columnFilters,
        columnVisibility: state.columnVisibility,
        globalFilter: state.globalFilter,
        isFullScreen: state.isFullScreen,
        stickyHeader: state.viewSettings.stickyHeader,
      })}
    >
      {({ columnFilters, globalFilter, isFullScreen, stickyHeader }) => {
        const tableHeadHeight =
          ((stickyHeader || isFullScreen) &&
            tableHeadRef.current?.clientHeight) ||
          0;
        const tableFooterHeight =
          (enableStickyFooter && tableFooterRef.current?.clientHeight) || 0;

        return (
          <ST_OverflowTooltipProvider>
            {topRows && (
              <tbody
                {...tableBodyProps}
                className={cn(
                  tableBodyVariants({
                    layout: layoutMode?.startsWith('grid')
                      ? 'grid'
                      : 'semantic',
                  }),
                  !isLoose && 'sticky z-1',
                  tableBodyProps?.className,
                )}
                style={{
                  top: isLoose ? undefined : tableHeadHeight - 1,
                  ...tableBodyProps?.style,
                }}
              >
                {topRows}
              </tbody>
            )}
            <tbody
              {...tableBodyProps}
              className={cn(
                tableBodyVariants({
                  layout: layoutMode?.startsWith('grid') ? 'grid' : 'semantic',
                }),
                'relative',
                tableBodyProps?.className,
              )}
              style={{
                height:
                  rowVirtualizer && rows.length
                    ? `${rowVirtualizer.getTotalSize()}px`
                    : undefined,
                // Start, not stretch: a stretched auto track grows the row it
                // measures, which grows the body without end.
                alignContent: stickyPinnedTracks ? 'start' : undefined,
                gridTemplateRows: stickyPinnedTracks?.gridTemplateRows,
                ...tableBodyProps?.style,
              }}
            >
              {tableBodyProps?.children ??
                (!rows.length && !topRows?.length && !bottomRows?.length ? (
                  <tr
                    style={{
                      display: layoutMode?.startsWith('grid')
                        ? 'grid'
                        : undefined,
                    }}
                  >
                    <td
                      colSpan={table.getVisibleLeafColumns().length}
                      style={{
                        display: layoutMode?.startsWith('grid')
                          ? 'grid'
                          : undefined,
                      }}
                    >
                      {renderEmptyRowsFallback?.({ table }) ?? (
                        <p
                          className="flex h-24 w-full items-center justify-center text-center text-muted-foreground"
                          style={{
                            maxWidth: `min(100vw, ${
                              tableLayoutRef.current?.clientWidth ?? 360
                            }px)`,
                          }}
                        >
                          {globalFilter || columnFilters.length
                            ? localization.noResultsFound
                            : localization.noRecordsToDisplay}
                        </p>
                      )}
                    </td>
                  </tr>
                ) : (
                  <>{centerRows}</>
                ))}
            </tbody>
            {bottomRows && (
              <tbody
                {...tableBodyProps}
                className={cn(
                  tableBodyVariants({
                    layout: layoutMode?.startsWith('grid')
                      ? 'grid'
                      : 'semantic',
                  }),
                  !isLoose && 'sticky z-1',
                  tableBodyProps?.className,
                )}
                style={{
                  bottom: isLoose ? undefined : tableFooterHeight - 1,
                  ...tableBodyProps?.style,
                }}
              >
                {bottomRows}
              </tbody>
            )}
          </ST_OverflowTooltipProvider>
        );
      }}
    </table.Subscribe>
  );
};

export const Memo_ST_TableBody = memo(ST_TableBody) as typeof ST_TableBody;
