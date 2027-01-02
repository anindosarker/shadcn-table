import { type MouseEvent, useRef, useState } from 'react';
import { type FocusableElement, type PressEvent } from 'react-aria-components';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { ST_Tooltip } from '@/components/ui-aria/shadcn-table/components/buttons/ST_Tooltip';
import { ST_Checkbox } from '@/components/ui-aria/shadcn-table/components/inputs/ST_Checkbox';
import { RadioGroupItem } from '@/components/ui-aria/radio-group';
import {
  type CheckboxProps,
  type RadioProps,
  type ST_Row,
  type ST_RowData,
  type ST_TableOptions,
  type ST_TableState,
} from '@/components/ui-aria/shadcn-table/types';
import {
  getIsRowSelected,
  getST_RowSelectionHandler,
  getST_SelectAllHandler,
} from '@/components/ui-aria/shadcn-table/shared/utils/row.utils';
import { parseFromValuesOrFunc } from '@/components/ui-aria/shadcn-table/shared/utils/utils';
import { useSTContext } from '@/components/ui-aria/shadcn-table/context/ST_TableContext';

const selectCheckboxVariants = cva('z-0', {
  variants: {
    density: {
      comfortable: 'size-5',
      compact: 'size-4',
      spacious: 'size-5',
    },
  },
  defaultVariants: {
    density: 'comfortable',
  },
});

export interface ST_SelectCheckboxProps<TData extends ST_RowData>
  extends CheckboxProps {
  row?: ST_Row<TData>;
  staticRowIndex?: number;
}

export const ST_SelectCheckbox = <TData extends ST_RowData>({
  row,
  staticRowIndex,
  ...rest
}: ST_SelectCheckboxProps<TData>) => {
  // Context for both forms: the select-all checkbox has no instance, and one
  // source keeps a single hook order whether or not `row` is given.
  const table = useSTContext<TData>();
  const {
    options: { enableMultiRowSelection, localization, selectAllMode },
  } = table;
  const {
    stSelectAllCheckboxProps,
    stSelectCheckboxProps,
  }: Pick<
    ST_TableOptions<TData>,
    'stSelectAllCheckboxProps' | 'stSelectCheckboxProps'
  > = table.options;

  const selectAll = !row;

  // The control's own hover and focus open the standalone tooltip.
  const [tooltipOpen, setTooltipOpen] = useState(false);

  const pressRef = useRef<PressEvent | null>(null);

  const getAllRowsSelected = () =>
    selectAllMode === 'page'
      ? table.getIsAllPageRowsSelected()
      : table.getIsAllRowsSelected();

  const getIsChecked = () =>
    selectAll ? getAllRowsSelected() : getIsRowSelected({ row, table });

  const checkboxProps = {
    ...(selectAll
      ? parseFromValuesOrFunc(stSelectAllCheckboxProps, { table })
      : parseFromValuesOrFunc(stSelectCheckboxProps, {
          row,
          staticRowIndex,
          table,
        })),
    ...rest,
  };
  // React Aria's checkbox props carry no title; a consumer's title still names
  // the control.
  const checkboxTitle =
    'title' in checkboxProps && typeof checkboxProps.title === 'string'
      ? checkboxProps.title
      : undefined;

  const onSelectionChange = row
    ? getST_RowSelectionHandler({
        row,
        staticRowIndex,
        table,
      })
    : undefined;

  const onSelectAllChange = getST_SelectAllHandler({ table });

  const getCommonProps = ({
    density,
    isChecked,
    isLoading,
  }: Pick<ST_TableState<TData>, 'density' | 'isLoading'> & {
    isChecked: boolean | undefined;
  }) =>
    ({
      'aria-label':
        checkboxTitle ??
        (selectAll
          ? localization.toggleSelectAll
          : localization.toggleSelectRow),
      isSelected: isChecked,
      isDisabled:
        isLoading ||
        (row && !row.getCanSelect()) ||
        row?.id === 'st-row-create',
      ...checkboxProps,
      onHoverStart: (e) => {
        setTooltipOpen(true);
        checkboxProps?.onHoverStart?.(e);
      },
      onHoverEnd: (e) => {
        setTooltipOpen(false);
        checkboxProps?.onHoverEnd?.(e);
      },
      onFocus: (e) => {
        // Keyboard focus only, as React Aria's TooltipTrigger does.
        if ((e.target as HTMLElement).matches(':focus-visible'))
          setTooltipOpen(true);
        checkboxProps?.onFocus?.(e);
      },
      onBlur: (e) => {
        setTooltipOpen(false);
        checkboxProps?.onBlur?.(e);
      },
      onClick: (e: MouseEvent<FocusableElement>) => {
        e.stopPropagation();
        // A press closes the bubble, as in React Aria's TooltipTrigger.
        setTooltipOpen(false);
        // The radio has no onChange of its own. A checked radio stays checked on
        // click, as a native radio does.
        if (enableMultiRowSelection === false && !getIsChecked()) {
          // The handlers read only target, shiftKey and nativeEvent.
          if (selectAll) onSelectAllChange(e as MouseEvent<HTMLButtonElement>);
          else onSelectionChange!(e as MouseEvent<HTMLTableRowElement>);
        }
        checkboxProps?.onClick?.(e);
      },
      className: cn(
        selectCheckboxVariants({ density }),
        checkboxProps?.className,
      ),
    }) satisfies CheckboxProps | RadioProps;

  return (
    <table.Subscribe
      selector={(state) => ({
        density: state.density,
        isLoading: state.isLoading,
        // A row checkbox follows its own row only; the select-all checkbox
        // follows the selection and every slice of the row models it counts.
        ...(selectAll
          ? {
              columnFilterFns: state.columnFilterFns,
              columnFilters: state.columnFilters,
              expanded: state.expanded,
              globalFilter: state.globalFilter,
              globalFilterFn: state.globalFilterFn,
              grouping: state.grouping,
              pagination: state.pagination,
              rowSelection: state.rowSelection,
              sorting: state.sorting,
            }
          : {
              isAllSubRowsSelected: row.getIsAllSubRowsSelected(),
              isRowSelected: getIsRowSelected({ row, table }),
              isSomeSelected: row.getIsSomeSelected(),
            }),
      })}
    >
      {({ density, isLoading }) => {
        const allRowsSelected = selectAll ? getAllRowsSelected() : undefined;
        const isChecked = getIsChecked();
        const commonProps = getCommonProps({ density, isChecked, isLoading });
        return (
          <ST_Tooltip
            standalone
            open={tooltipOpen}
            title={
              checkboxTitle ??
              (selectAll
                ? localization.toggleSelectAll
                : localization.toggleSelectRow)
            }
          >
            {/* Body: block-level and as wide as the control, so the grid cell's
                justify-center, or its auto margins in a semantic table cell,
                centre it and the bubble anchors on the control.
                Header: on the top of the line box, the header text line top. Never
                on the baseline. */}
            <span
              className={cn(
                selectAll
                  ? 'inline-flex align-top'
                  : 'mx-auto flex w-fit items-center',
              )}
            >
              {enableMultiRowSelection === false ? (
                // One RadioGroup per table, around the <table> (ST_Table).
                <RadioGroupItem
                  {...(commonProps as RadioProps)}
                  value={row?.id ?? ''}
                />
              ) : (
                <ST_Checkbox
                  indeterminateIcon={table.options.icons.IndeterminateIcon}
                  {...commonProps}
                  onPressStart={(e) => {
                    // The click after a key starts a second press; in Firefox it
                    // has no Shift key, so the press of the key is kept.
                    if (
                      e.pointerType !== 'virtual' ||
                      pressRef.current?.pointerType !== 'keyboard'
                    )
                      pressRef.current = e;
                    checkboxProps?.onPressStart?.(e);
                  }}
                  onPressEnd={(e) => {
                    // The change of a press comes in the same task.
                    const press = pressRef.current;
                    setTimeout(() => {
                      if (pressRef.current === press) pressRef.current = null;
                    });
                    checkboxProps?.onPressEnd?.(e);
                  }}
                  // Not in onClick: React Aria calls that twice for one Space.
                  onChange={(isSelected) => {
                    const press = pressRef.current;
                    pressRef.current = null;
                    // A form reset calls this with no press and selects nothing.
                    if (press) {
                      const event = {
                        nativeEvent: new window.MouseEvent('click', press),
                        shiftKey: press.shiftKey,
                      } as MouseEvent<HTMLElement>;
                      if (selectAll) onSelectAllChange(event, isSelected);
                      else onSelectionChange!(event, isSelected);
                    }
                    checkboxProps?.onChange?.(isSelected);
                  }}
                  // React Aria keeps `isIndeterminate` as its own flag beside
                  // `isSelected`, so it goes after the spread.
                  // getIsSomeRowsSelected and getIsSomeSelected include the
                  // all-selected case, so that case is gated out.
                  isIndeterminate={
                    !isChecked && selectAll
                      ? table.getIsSomeRowsSelected() && !allRowsSelected
                      : row?.getIsSomeSelected() &&
                        !row.getIsAllSubRowsSelected() &&
                        row.getCanSelectSubRows()
                  }
                />
              )}
            </span>
          </ST_Tooltip>
        );
      }}
    </table.Subscribe>
  );
};
