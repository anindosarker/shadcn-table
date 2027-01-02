import {
  type ComponentType,
  createElement,
  isValidElement,
  type ReactNode,
  useMemo,
} from 'react';
import { constructAggregationFn } from '@tanstack/react-table';
import {
  type DropdownOption,
  type ST_Column,
  type ST_ColumnDef,
  type ST_ColumnOrderState,
  type ST_DefinedColumnDef,
  type ST_DefinedTableOptions,
  type ST_FilterOption,
  type ST_Header,
  type ST_IconProps,
  type ST_NeutralPartPropTypes,
  type ST_RowData,
  type ST_CoreTableInstance,
} from '@/components/ui-radix/shadcn-table/types';

/** `columnDef.icon`: an element renders as is, anything else as a component. */
export const renderColumnIcon = (
  icon: ReactNode | ComponentType<ST_IconProps>,
) => {
  if (icon == null || icon === false) return null;
  const className = 'size-3.5 shrink-0 opacity-70';
  if (
    typeof icon === 'function' ||
    (typeof icon === 'object' && !isValidElement(icon) && '$$typeof' in icon)
  ) {
    return createElement(icon as ComponentType<ST_IconProps>, {
      'aria-hidden': true,
      className,
    });
  }
  return icon as ReactNode;
};

/** Marks the table while a column size reset transitions the cell widths. */
export const ST_SIZE_RESETTING_ATTR = 'data-size-resetting';

/** The newest reset of each marked table: the one that clears the mark. */
const latestSizeReset = new WeakMap<HTMLTableElement, symbol>();

const isCellWidthTransition = (animation: Animation) => {
  const { transitionProperty } = animation as CSSTransition;
  const effect = animation.effect as KeyframeEffect | null;
  return (
    (transitionProperty === 'width' || transitionProperty === 'min-width') &&
    !!effect?.target?.matches('td, th')
  );
};

/**
 * `column.resetSize()`, animated (D5); on a group column it resets every
 * column a drag of the group's edge resizes (D52). When a width will change
 * and motion is allowed, marks the table with `ST_SIZE_RESETTING_ATTR` so the
 * cells transition their width, and clears the mark once those transitions
 * have ended or were cancelled, or on the next frame when none runs.
 */
export const resetColumnSizeAnimated = <TData extends ST_RowData>(
  column: ST_Column<TData>,
) => {
  const { table } = column;
  const tableElement = table.refs.tableRef.current;
  // A resize drag stores a width for each of these, the groups included.
  const columns = [
    column,
    ...table
      .getFlatHeaders()
      .filter((header) => header.column.id === column.id)
      .flatMap((header) => header.getLeafHeaders())
      .map((header) => header.column),
  ];
  const columnIds = new Set(columns.map(({ id }) => id));
  const willMove = columns.some((col) => {
    if (col.columns?.length) return false;
    // The defaults are those of `getSize()`, for a size set to undefined.
    const {
      maxSize = Number.MAX_SAFE_INTEGER,
      minSize = 20,
      size = 150,
    } = col.columnDef;
    return col.getSize() !== Math.min(Math.max(minSize, size), maxSize);
  });
  const reducedMotion =
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (tableElement && willMove && !reducedMotion) {
    const reset = Symbol();
    latestSizeReset.set(tableElement, reset);
    tableElement.setAttribute(ST_SIZE_RESETTING_ATTR, '');
    // By the next frame React has rendered the new widths.
    requestAnimationFrame(async () => {
      const transitions =
        tableElement
          .getAnimations?.({ subtree: true })
          .filter(isCellWidthTransition) ?? [];
      await Promise.allSettled(transitions.map(({ finished }) => finished));
      if (latestSizeReset.get(tableElement) === reset)
        tableElement.removeAttribute(ST_SIZE_RESETTING_ATTR);
    });
  }
  table.setColumnSizing((old) =>
    Object.fromEntries(
      Object.entries(old).filter(([id]) => !columnIds.has(id)),
    ),
  );
};

export const getColumnId = <TData extends ST_RowData>(
  columnDef: ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes>,
): string =>
  columnDef.id ?? columnDef.accessorKey?.toString?.() ?? columnDef.header;

export const getAllLeafColumnDefs = <TData extends ST_RowData>(
  columns: ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes>[],
): ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes>[] => {
  const allLeafColumnDefs: ST_ColumnDef<
    TData,
    unknown,
    ST_NeutralPartPropTypes
  >[] = [];
  const getLeafColumns = (
    cols: ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes>[],
  ) => {
    cols.forEach((col) => {
      if (col.columns) {
        getLeafColumns(col.columns);
      } else {
        allLeafColumnDefs.push(col);
      }
    });
  };
  getLeafColumns(columns);
  return allLeafColumnDefs;
};

export const prepareColumns = <TData extends ST_RowData>({
  columnDefs,
  tableOptions,
}: {
  columnDefs: ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes>[];
  tableOptions: ST_DefinedTableOptions<TData>;
}): ST_DefinedColumnDef<TData>[] => {
  const { defaultDisplayColumn, state: { columnFilterFns = {} } = {} } =
    tableOptions;
  return columnDefs.map((columnDef) => {
    if (!columnDef.id) columnDef.id = getColumnId(columnDef);
    if (!columnDef.columnDefType) columnDef.columnDefType = 'data';
    if (columnDef.columns?.length) {
      columnDef.columnDefType = 'group';
      columnDef.columns = prepareColumns({
        columnDefs: columnDef.columns,
        tableOptions,
      });
    } else if (columnDef.columnDefType === 'data') {
      //each name resolves against the table's registry when it aggregates
      if (Array.isArray(columnDef.aggregationFn)) {
        const aggFns = columnDef.aggregationFn as string[];
        columnDef.aggregationFn = constructAggregationFn({
          aggregate: (context) =>
            aggFns.map((fn) =>
              context.table._rowModelFns.aggregationFns?.[fn]?.aggregate(
                context,
              ),
            ),
        });
      }

      //a filterFn function keeps running until another mode is picked
      const filterFn = columnFilterFns[columnDef.id];
      if (
        filterFn &&
        !(
          columnDef.filterFn instanceof Function &&
          columnDef.filterFn.name === filterFn
        )
      ) {
        columnDef.filterFn = filterFn;
      }
    } else if (columnDef.columnDefType === 'display') {
      columnDef = {
        ...(defaultDisplayColumn as ST_ColumnDef<
          TData,
          unknown,
          ST_NeutralPartPropTypes
        >),
        ...columnDef,
      };
    }
    return columnDef;
  }) as ST_DefinedColumnDef<TData>[];
};

export const reorderColumn = <TData extends ST_RowData>(
  draggedColumn: ST_Column<TData>,
  targetColumn: ST_Column<TData>,
  columnOrder: ST_ColumnOrderState,
): ST_ColumnOrderState => {
  if (draggedColumn.getCanPin()) {
    draggedColumn.pin(targetColumn.getIsPinned());
  }
  const newColumnOrder = [...columnOrder];
  newColumnOrder.splice(
    newColumnOrder.indexOf(targetColumn.id),
    0,
    newColumnOrder.splice(newColumnOrder.indexOf(draggedColumn.id), 1)[0],
  );
  return newColumnOrder;
};

/**
 * Moves `column` to `target`, takes the target's pinning, and keeps each
 * pinned side in the new order. Returns the new column order.
 */
export const applyColumnReorder = <TData extends ST_RowData>(
  column: ST_Column<TData>,
  target: ST_Column<TData>,
  table: ST_CoreTableInstance<TData>,
): ST_ColumnOrderState => {
  const reorderedColumns = reorderColumn(
    column,
    target,
    table.atoms.columnOrder.get(),
  );
  table.setColumnOrder(reorderedColumns);
  table.setColumnPinning(({ start = [], end = [] }) => ({
    start: reorderedColumns.filter((id) => start.includes(id)),
    end: reorderedColumns.filter((id) => end.includes(id)),
  }));
  return reorderedColumns;
};

/**
 * The column's current filter mode name, or an empty string while it runs a
 * filterFn function.
 */
export const getColumnFilterFnName = <TData extends ST_RowData>(
  columnDef: ST_DefinedColumnDef<TData>,
): ST_FilterOption =>
  typeof columnDef.filterFn === 'string' ? columnDef.filterFn : '';

export const getDefaultColumnFilterFn = <TData extends ST_RowData>(
  columnDef: ST_ColumnDef<TData, unknown, ST_NeutralPartPropTypes>,
): ST_FilterOption => {
  const { filterVariant } = columnDef;
  if (filterVariant === 'multi-select') return 'arrIncludesSome';
  if (filterVariant?.includes('range')) return 'betweenInclusive';
  if (
    filterVariant === 'select' ||
    filterVariant === 'checkbox' ||
    filterVariant === 'date' ||
    filterVariant === 'datetime' ||
    filterVariant === 'time'
  )
    return 'equals';
  return 'fuzzy';
};

/**
 * True for a `range` filter column whose first defined value is a number, so
 * its range inputs take numbers only.
 */
export const isNumberColumn = <TData extends ST_RowData>(
  column: ST_Column<TData>,
  table: ST_CoreTableInstance<TData>,
): boolean => {
  if (column.columnDef.filterVariant !== 'range') return false;
  for (const row of table.getPreFilteredRowModel().rows) {
    const value = row.getValue(column.id);
    if (value !== undefined && value !== null) return typeof value === 'number';
  }
  return false;
};

const emptyFacetedUniqueValues: ReturnType<
  ST_Column<ST_RowData>['getFacetedUniqueValues']
> = new Map();

export const getColumnFilterInfo = <TData extends ST_RowData>({
  header,
  table,
}: {
  header: ST_Header<TData>;
  table: ST_CoreTableInstance<TData>;
}) => {
  const {
    options: { columnFilterModeOptions, enableFacetedValues },
  } = table;
  const { column } = header;
  const { columnDef } = column;
  const { filterVariant } = columnDef;

  const isDateFilter = !!(
    filterVariant?.startsWith('date') || filterVariant?.startsWith('time')
  );
  const isAutocompleteFilter = filterVariant === 'autocomplete';
  const isRangeFilter =
    filterVariant?.includes('range') ||
    ['between', 'betweenInclusive', 'inNumberRange'].includes(
      getColumnFilterFnName(columnDef),
    );
  const isSelectFilter = filterVariant === 'select';
  const isMultiSelectFilter = filterVariant === 'multi-select';
  const isTextboxFilter =
    ['autocomplete', 'text'].includes(filterVariant!) ||
    (!isSelectFilter && !isMultiSelectFilter);
  const currentFilterOption = getColumnFilterFnName(columnDef);

  const allowedColumnFilterOptions =
    columnDef?.columnFilterModeOptions ?? columnFilterModeOptions;

  // Facets are computed as soon as the row model is registered; the option
  // keeps them empty until enabled.
  const facetedUniqueValues = enableFacetedValues
    ? column.getFacetedUniqueValues()
    : emptyFacetedUniqueValues;

  return {
    allowedColumnFilterOptions,
    currentFilterOption,
    facetedUniqueValues,
    isAutocompleteFilter,
    isDateFilter,
    isMultiSelectFilter,
    isRangeFilter,
    isSelectFilter,
    isTextboxFilter,
  } as const;
};

export const useDropdownOptions = <TData extends ST_RowData>({
  header,
  table,
}: {
  header: ST_Header<TData>;
  table: ST_CoreTableInstance<TData>;
}): DropdownOption[] | undefined => {
  const { column } = header;
  const { columnDef } = column;
  const {
    facetedUniqueValues,
    isAutocompleteFilter,
    isMultiSelectFilter,
    isSelectFilter,
  } = getColumnFilterInfo({ header, table });

  return useMemo<DropdownOption[] | undefined>(
    () =>
      columnDef.filterSelectOptions ??
      ((isSelectFilter || isMultiSelectFilter || isAutocompleteFilter) &&
      facetedUniqueValues
        ? Array.from(facetedUniqueValues.keys())
            .filter((value) => value !== null && value !== undefined)
            .sort((a, b) => a.localeCompare(b))
        : undefined),
    [
      columnDef.filterSelectOptions,
      facetedUniqueValues,
      isAutocompleteFilter,
      isMultiSelectFilter,
      isSelectFilter,
    ],
  );
};
