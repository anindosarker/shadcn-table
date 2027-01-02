import { cn } from '@/lib/utils';
import { cva } from 'class-variance-authority';
import { type ReactNode, useMemo } from 'react';
import { useSelector } from '@tanstack/react-store';
import { RadioGroup } from '@/components/ui-aria/radio-group';
import { useST_ColumnVirtualizer } from '@/components/ui-aria/shadcn-table/hooks/useST_ColumnVirtualizer';
import { useST_ComposedRef } from '@/components/ui-aria/shadcn-table/hooks/useST_ComposedRef';
import { type TableProps } from '@/components/ui-aria/shadcn-table/types';
import {
  captureVirtualClick,
  parseCSSVarId,
} from '@/components/ui-aria/shadcn-table/shared/utils/style.utils';
import { parseFromValuesOrFunc } from '@/components/ui-aria/shadcn-table/shared/utils/utils';
import {
  Memo_ST_TableBody,
  ST_TableBody,
} from '@/components/ui-aria/shadcn-table/components/body/ST_TableBody';
import { ST_TableFooter } from '@/components/ui-aria/shadcn-table/components/footer/ST_TableFooter';
import { ST_TableHead } from '@/components/ui-aria/shadcn-table/components/head/ST_TableHead';
import { useSTContext } from '@/components/ui-aria/shadcn-table/context/ST_TableContext';

export type ST_TableProps = TableProps;

const tableVariants = cva(
  'relative w-full caption-bottom border-separate border-spacing-0',
  {
    variants: {
      layoutMode: { grid: 'grid', 'grid-no-grow': 'grid', semantic: '' },
    },
    defaultVariants: { layoutMode: 'semantic' },
  },
);

// Single-row selection: one radio group for every row radio, so arrow keys move
// between rows and the radios count as "n of m". A div around the <table> is the
// only placement every base allows; `block` resets the part's grid.
const ST_SelectRadioGroup = ({ children }: { children: ReactNode }) => {
  const table = useSTContext();
  const rowSelection = useSelector(table.atoms.rowSelection);
  const value =
    Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null;
  return (
    <RadioGroup
      aria-label={table.options.localization.toggleSelectRow}
      className="block"
      onChange={(id) => table.getRow(id).toggleSelected(true)}
      value={value}
    >
      {children}
    </RadioGroup>
  );
};

export const ST_Table = ({ ...rest }: ST_TableProps) => {
  const table = useSTContext();
  const {
    getFlatHeaders,
    options: {
      columns,
      enableMultiRowSelection,
      enableRowSelection,
      enableTableFooter,
      enableTableHead,
      layoutMode,
      stTableProps,
      renderCaption,
    },
  } = table;
  const columnSizing = useSelector(table.atoms.columnSizing);
  const columnResizing = useSelector(table.atoms.columnResizing);
  const columnVisibility = useSelector(table.atoms.columnVisibility);
  // Pinning, reordering and grouping split or merge header groups, which changes the parent header ids.
  const columnOrder = useSelector(table.atoms.columnOrder);
  const columnPinning = useSelector(table.atoms.columnPinning);
  const grouping = useSelector(table.atoms.grouping);

  const tableProps = {
    ...parseFromValuesOrFunc(stTableProps, { table }),
    ...rest,
  };

  const attachTableRef = useST_ComposedRef(table.refs.tableRef, tableProps.ref);

  const Caption = parseFromValuesOrFunc(renderCaption, { table });

  const columnSizeVars = useMemo(() => {
    const headers = getFlatHeaders();
    const colSizes: { [key: string]: number } = {};
    for (let i = 0; i < headers.length; i++) {
      const header = headers[i];
      const colSize = header.getSize();
      colSizes[`--header-${parseCSSVarId(header.id)}-size`] = colSize;
      colSizes[`--col-${parseCSSVarId(header.column.id)}-size`] = colSize;
    }
    return colSizes;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- getFlatHeaders is a stable table method; the header set follows columns, columnSizing, columnResizing, columnVisibility, columnOrder, columnPinning and grouping
  }, [
    columns,
    columnSizing,
    columnResizing,
    columnVisibility,
    columnOrder,
    columnPinning,
    grouping,
  ]);

  const columnVirtualizer = useST_ColumnVirtualizer(table);

  const commonTableGroupProps = {
    columnVirtualizer,
  };

  const tableElement = (
    <table
      {...tableProps}
      onClickCapture={captureVirtualClick(tableProps.onClickCapture)}
      ref={attachTableRef}
      style={{
        ...columnSizeVars,
        // Grid columns grow into spare width; past the frame they keep their
        // set widths and the box scrolls sideways.
        minWidth: layoutMode === 'grid' ? table.getTotalSize() : undefined,
        ...tableProps?.style,
      }}
      className={cn(
        tableVariants({ layoutMode, className: tableProps.className }),
      )}
    >
      {!!Caption && <caption>{Caption}</caption>}
      {enableTableHead && <ST_TableHead {...commonTableGroupProps} />}
      {columnResizing.isResizingColumn ? (
        <Memo_ST_TableBody {...commonTableGroupProps} />
      ) : (
        <ST_TableBody {...commonTableGroupProps} />
      )}
      {enableTableFooter && <ST_TableFooter {...commonTableGroupProps} />}
    </table>
  );

  return enableRowSelection && enableMultiRowSelection === false ? (
    <ST_SelectRadioGroup>{tableElement}</ST_SelectRadioGroup>
  ) : (
    tableElement
  );
};
