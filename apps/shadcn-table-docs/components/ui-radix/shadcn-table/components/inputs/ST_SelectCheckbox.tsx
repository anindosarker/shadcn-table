import {
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  useRef,
} from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { ST_Checkbox } from '@/components/ui-radix/shadcn-table/components/inputs/ST_Checkbox';
import { RadioGroupItem } from '@/components/ui-radix/radio-group';
import {
  type CheckboxProps,
  type RadioProps,
  type ST_Row,
  type ST_RowData,
  type ST_TableOptions,
  type ST_TableState,
} from '@/components/ui-radix/shadcn-table/types';
import {
  getIsRowSelected,
  getST_RowSelectionHandler,
  getST_SelectAllHandler,
} from '@/components/ui-radix/shadcn-table/shared/utils/row.utils';
import { parseFromValuesOrFunc } from '@/components/ui-radix/shadcn-table/shared/utils/utils';
import { ST_Tooltip } from '@/components/ui-radix/shadcn-table/components/buttons/ST_Tooltip';
import { useSTContext } from '@/components/ui-radix/shadcn-table/context/ST_TableContext';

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

  const keyUpRef = useRef<KeyboardEvent<HTMLButtonElement> | null>(null);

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
      'aria-label': selectAll
        ? localization.toggleSelectAll
        : localization.toggleSelectRow,
      checked: isChecked,
      disabled:
        isLoading ||
        (row && !row.getCanSelect()) ||
        row?.id === 'st-row-create',
      // Radix change callbacks carry no DOM event (shiftKey), so selection runs
      // in onClick.
      ...checkboxProps,
      // In Firefox the click that a key makes has no Shift key, so that click
      // selects with the event of its key. Both come in one task.
      onKeyUp: (e: KeyboardEvent<HTMLButtonElement>) => {
        keyUpRef.current = e;
        setTimeout(() => {
          if (keyUpRef.current === e) keyUpRef.current = null;
        });
        checkboxProps?.onKeyUp?.(e);
      },
      onClick: (e: MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        const event = keyUpRef.current ?? e;
        keyUpRef.current = null;
        // A checked radio stays checked on click, as a native radio does.
        if (!(enableMultiRowSelection === false && getIsChecked())) {
          if (selectAll) onSelectAllChange(event);
          else onSelectionChange!(event);
        }
        checkboxProps?.onClick?.(e);
      },
      className: cn(
        selectCheckboxVariants({ density }),
        checkboxProps?.className,
      ),
      title: undefined,
    }) as CheckboxProps | RadioProps;

  // The radio takes every checkbox prop except the checkbox-only `checked` and
  // `title`; the table's RadioGroup (ST_Table) carries the checked state.
  const getRadioProps = (commonProps: ReturnType<typeof getCommonProps>) =>
    ({
      ...Object.fromEntries(
        Object.entries(commonProps).filter(
          ([key]) => key !== 'checked' && key !== 'title',
        ),
      ),
      value: row?.id,
    }) as ComponentProps<typeof RadioGroupItem>;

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
            title={
              checkboxProps?.title ??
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
                <RadioGroupItem {...getRadioProps(commonProps)} />
              ) : (
                <ST_Checkbox
                  indeterminateIcon={table.options.icons.IndeterminateIcon}
                  {...commonProps}
                  // `checked` carries the indeterminate state, so it goes after
                  // the spread. getIsSomeRowsSelected and getIsSomeSelected
                  // include the all-selected case, so that case is gated out.
                  checked={
                    (
                      !isChecked && selectAll
                        ? table.getIsSomeRowsSelected() && !allRowsSelected
                        : row?.getIsSomeSelected() &&
                          !row.getIsAllSubRowsSelected() &&
                          row.getCanSelectSubRows()
                    )
                      ? 'indeterminate'
                      : commonProps.checked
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
