import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  type ST_ColumnDef,
  type ST_TableOptions,
  ShadcnTable,
  useShadcnTable,
} from '@/components/ui/shadcn-table';
import { ST_Localization_ES } from '@/components/ui/shadcn-table/shared/locales/es';
import { faker } from '@faker-js/faker';
import { type Meta, type StoryContext } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  Building2Icon,
  MailIcon,
  MapIcon,
  MapPinIcon,
  UserIcon,
} from 'lucide-react';

const meta: Meta = {
  title: 'Features/Row Pinning',
};

export default meta;

const columns: ST_ColumnDef<(typeof data)[0]>[] = [
  {
    accessorKey: 'firstName',
    header: 'First Name',
    icon: UserIcon,
  },
  {
    accessorKey: 'lastName',
    header: 'Last Name',
    icon: UserIcon,
  },
  {
    accessorKey: 'email',
    header: 'Email Address',
    icon: MailIcon,
  },
  {
    accessorKey: 'address',
    header: 'Address',
    icon: MapPinIcon,
  },
  {
    accessorKey: 'city',
    header: 'City',
    icon: Building2Icon,
  },
  {
    accessorKey: 'state',
    header: 'State',
    icon: MapIcon,
  },
];

const data = [...Array(50)].map(() => ({
  address: faker.location.streetAddress(),
  city: faker.location.city(),
  email: faker.internet.email(),
  firstName: faker.person.firstName(),
  lastName: faker.person.lastName(),
  state: faker.location.state(),
}));

export const RowPinningStickyDefaultEnabled = () => (
  <ShadcnTable columns={columns} data={data} enableRowPinning />
);

export const RowPinningEnabledConditionally = () => {
  const [enableRowPinning, setEnableRowPinning] = useState(false);
  return (
    <ShadcnTable
      columns={columns}
      data={data}
      enableRowPinning={enableRowPinning}
      renderTopToolbarCustomActions={() => (
        <Button onClick={() => setEnableRowPinning(!enableRowPinning)}>
          Toggle Row Pinning
        </Button>
      )}
    />
  );
};

export const RowPinningStickyNoPagination = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
  />
);

export const RowPinningStickyCustomRowHeight = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    stTableBodyRowProps={{
      className: 'h-[100px]',
    }}
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
    rowPinningDisplayMode="sticky"
  />
);

export const RowPinningSelectStickyMode = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    enableRowSelection
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
    rowPinningDisplayMode="select-sticky"
  />
);

// Select all pins all 50 rows, more than the 600px container holds; the
// pinned rows stay below the head, so the select-all box is still the
// topmost element at its center and unselects them all.
RowPinningSelectStickyMode.play = async ({
  canvas,
  canvasElement,
}: StoryContext) => {
  const pinnedRows = () =>
    canvasElement.querySelectorAll('tbody tr[data-pinned]');
  const selectAll = await canvas.findByRole('checkbox', {
    name: 'Toggle select all',
  });
  await userEvent.click(selectAll);
  await waitFor(() => expect(pinnedRows()).toHaveLength(data.length));
  // The visible box: the React Aria base's checkbox role is a visually hidden
  // input inside it.
  const selectAllBox = selectAll.closest<HTMLElement>(
    '[data-slot="checkbox"]',
  )!;
  await waitFor(() => {
    const { height, left, top, width } = selectAllBox.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    expect(selectAllBox.contains(hit)).toBe(true);
  });
  await userEvent.click(selectAll);
  await waitFor(() => expect(pinnedRows()).toHaveLength(0));
};

export const RowPinningSelectStickyWithVirtualization = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    enableRowSelection
    enableRowVirtualization
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
    rowPinningDisplayMode="select-sticky"
  />
);

// Select all pins all 50 rows, more than the 600px container holds. The
// table stays virtualized: it renders the rows in view, not every pinned
// row. The pinned rows stay below the head, so the select-all box is still
// the topmost element at its center and unselects them all.
RowPinningSelectStickyWithVirtualization.play = async ({
  canvas,
  canvasElement,
}: StoryContext) => {
  const pinnedRows = () =>
    canvasElement.querySelectorAll('tbody tr[data-pinned]');
  const selectAll = await canvas.findByRole('checkbox', {
    name: 'Toggle select all',
  });
  await userEvent.click(selectAll);
  await waitFor(() => {
    expect(pinnedRows().length).toBeGreaterThan(0);
    expect(selectAll).toBeChecked();
  });
  // Let a render that would mount every pinned row settle first.
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(bodyRows(canvasElement).length).toBeLessThan(data.length / 2);
  expect(pinnedRows()).toHaveLength(bodyRows(canvasElement).length);
  // The visible box: the React Aria base's checkbox role is a visually hidden
  // input inside it.
  const selectAllBox = selectAll.closest<HTMLElement>(
    '[data-slot="checkbox"]',
  )!;
  await waitFor(() => {
    const { height, left, top, width } = selectAllBox.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    expect(selectAllBox.contains(hit)).toBe(true);
  });
  await userEvent.click(selectAll);
  await waitFor(() => expect(pinnedRows()).toHaveLength(0));
};

export const RowPinningTopAndBottomMode = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
    rowPinningDisplayMode="top-and-bottom"
  />
);

export const RowPinningTopMode = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    keepPinnedRows={false}
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
    rowPinningDisplayMode="top"
  />
);

export const RowPinningSelectTopMode = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    enableRowSelection
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
    rowPinningDisplayMode="select-top"
  />
);

export const RowPinningBottomMode = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
    rowPinningDisplayMode="bottom"
  />
);

export const RowPinningSelectBottomMode = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    enableRowSelection
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
    rowPinningDisplayMode="select-bottom"
  />
);

export const RowPinningWithStickyHeader = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    enableStickyFooter
    enableStickyHeader
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
  />
);

export const RowPinningWithGridLayout = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    layoutMode="grid"
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
  />
);

export const RowPinningStickyWithVirtualization = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    enableRowVirtualization
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
  />
);

export const RowPinningTopWithVirtualization = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enablePagination={false}
    enableRowPinning
    enableRowVirtualization
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
    rowPinningDisplayMode="top"
  />
);

/** The table's scroll container: its nearest ancestor that scrolls. */
const scrollBox = (canvasElement: HTMLElement) => {
  let box = canvasElement.querySelector('table')?.parentElement ?? null;
  while (box && getComputedStyle(box).overflowY !== 'auto') {
    box = box.parentElement;
  }
  if (!box) throw new Error('scroll container not found');
  return box;
};

/** The rendered body row of `data[index]`, if any. */
const rowOf = (canvasElement: HTMLElement, index: number) =>
  [...canvasElement.querySelectorAll<HTMLElement>('tbody tr')].find((row) =>
    row.textContent?.includes(data[index].email),
  );

const scrollTo = async (box: HTMLElement, scrollTop: number) => {
  box.scrollTop = scrollTop;
  box.dispatchEvent(new Event('scroll'));
  await waitFor(() =>
    expect(Math.abs(box.scrollTop - scrollTop)).toBeLessThanOrEqual(1),
  );
};

/**
 * Rows 0 and 1 stack directly under the sticky header, rows 48 and 49 at the
 * lower edge of the scroll box, all four inside its visible box.
 */
const expectPinnedRowsInView = (canvasElement: HTMLElement) => {
  const box = scrollBox(canvasElement);
  const boxTop = box.getBoundingClientRect().top + box.clientTop;
  const boxBottom = boxTop + box.clientHeight;
  const headBottom = canvasElement
    .querySelector('thead')!
    .getBoundingClientRect().bottom;
  const [first, second, beforeLast, last] = [0, 1, 48, 49].map((index) => {
    const row = rowOf(canvasElement, index);
    expect(row, `row ${index} rendered`).toBeDefined();
    return row!.getBoundingClientRect();
  });
  for (const rect of [first, second, beforeLast, last]) {
    expect(rect.top).toBeGreaterThanOrEqual(boxTop - 1);
    expect(rect.bottom).toBeLessThanOrEqual(boxBottom + 1);
  }
  expect(Math.abs(first.top - headBottom)).toBeLessThanOrEqual(2);
  expect(Math.abs(second.top - first.bottom)).toBeLessThanOrEqual(2);
  expect(Math.abs(last.bottom - boxBottom)).toBeLessThanOrEqual(2);
  expect(Math.abs(beforeLast.bottom - last.top)).toBeLessThanOrEqual(2);
};

// Two rows pinned at the top of the list and two at the end stay in view
// under the sticky header and at the lower edge while the virtualized rows
// scroll, as `PinRowSticky` does without virtualization.
RowPinningStickyWithVirtualization.play = async ({
  canvasElement,
}: StoryContext) => {
  await within(canvasElement).findAllByText(data[0].firstName);
  expect(getComputedStyle(canvasElement.querySelector('thead')!).position).toBe(
    'sticky',
  );
  const box = scrollBox(canvasElement);
  const pin = async (index: number) => {
    await waitFor(() => expect(rowOf(canvasElement, index)).toBeDefined());
    await userEvent.click(pinButton(rowOf(canvasElement, index)!));
    await waitFor(() =>
      expect(rowOf(canvasElement, index)).toHaveAttribute('data-pinned'),
    );
  };
  await pin(0);
  await pin(1);
  await scrollTo(box, box.scrollHeight - box.clientHeight);
  await pin(48);
  await pin(49);

  await scrollTo(box, (box.scrollHeight - box.clientHeight) / 2);
  await waitFor(() => expectPinnedRowsInView(canvasElement));
  await scrollTo(box, box.scrollHeight - box.clientHeight);
  await waitFor(() => expectPinnedRowsInView(canvasElement));

  // Unpinned, row 48 scrolls with the rest again: out of view below.
  await scrollTo(box, (box.scrollHeight - box.clientHeight) / 2);
  await waitFor(() => expectPinnedRowsInView(canvasElement));
  await userEvent.click(pinButton(rowOf(canvasElement, 48)!));
  await waitFor(() => {
    const row = rowOf(canvasElement, 48);
    if (!row) return;
    expect(row).not.toHaveAttribute('data-pinned');
    const boxBottom =
      box.getBoundingClientRect().top + box.clientTop + box.clientHeight;
    expect(row.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      boxBottom - 1,
    );
  });
};

export const RowAndColumnPinning = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableColumnPinning
    enablePagination={false}
    enableRowPinning
    initialState={{
      columnPinning: {
        start: ['firstName'],
        end: ['lastName'],
      },
      rowPinning: {
        bottom: [],
        top: ['3', '5'],
      },
    }}
    stTableContainerProps={{
      style: {
        maxHeight: '600px',
      },
    }}
  />
);

const bodyRows = (canvasElement: HTMLElement) => [
  ...canvasElement.querySelectorAll<HTMLElement>('tbody tr'),
];

const pinButton = (row: HTMLElement) =>
  within(row).getByRole('button', { name: /^(Pin|Unpin)$/ });

/**
 * `rowPinningDisplayMode: 'top'`: a pinned row moves to the top of the body
 * and leaves its old place.
 */
RowPinningTopMode.play = async ({ canvasElement }: StoryContext) => {
  await within(canvasElement).findAllByText(data[0].firstName);
  const target = bodyRows(canvasElement)[9]!;
  await userEvent.click(pinButton(target));
  await waitFor(() => {
    const first = bodyRows(canvasElement)[0]!;
    expect(first).toHaveAttribute('data-pinned');
    expect(first).toHaveTextContent(data[9].email);
  });
  expect(
    bodyRows(canvasElement).filter((row) =>
      row.textContent?.includes(data[9].email),
    ),
  ).toHaveLength(1);

  // `keepPinnedRows` is off: no pinned row is left to show, so the message does.
  await userEvent.click(
    within(canvasElement).getByRole('button', { name: 'Show/Hide search' }),
  );
  const search = within(canvasElement).getByPlaceholderText('Search');
  await userEvent.type(search, '~~~');
  await waitFor(() => {
    expect(
      canvasElement.querySelectorAll('tbody tr[data-pinned]'),
    ).toHaveLength(0);
    expect(
      within(canvasElement).getByText('No results found'),
    ).toBeInTheDocument();
  });
  await userEvent.clear(search);
  await waitFor(() => {
    expect(bodyRows(canvasElement)).toHaveLength(data.length);
    expect(bodyRows(canvasElement)[0]).toHaveAttribute('data-pinned');
  });
};

RowPinningStickyDefaultEnabled.play = async ({
  canvasElement,
  step,
}: StoryContext) => {
  await within(canvasElement).findAllByText(data[0].firstName);
  // A second click on the pin button unpins the row: back to static. Runs
  // first, so no row is pinned when it counts the pinned rows.
  await step('UnpinRow', async () => {
    await userEvent.click(pinButton(bodyRows(canvasElement)[2]!));
    await waitFor(() =>
      expect(bodyRows(canvasElement)[2]).toHaveAttribute('data-pinned'),
    );
    await userEvent.click(pinButton(bodyRows(canvasElement)[2]!));
    await waitFor(() =>
      expect(bodyRows(canvasElement)[2]).not.toHaveAttribute('data-pinned'),
    );
    const row = bodyRows(canvasElement)[2]!;
    expect(row).toHaveTextContent(data[2].email);
    expect(getComputedStyle(row).position).not.toBe('sticky');
    expect(
      canvasElement.querySelectorAll('tbody tr[data-pinned]'),
    ).toHaveLength(0);
  });
  // Default sticky mode: the pinned row keeps its index and turns sticky.
  await step('PinRowSticky', async () => {
    expect(getComputedStyle(bodyRows(canvasElement)[4]!).position).not.toBe(
      'sticky',
    );
    await userEvent.click(pinButton(bodyRows(canvasElement)[4]!));
    await waitFor(() =>
      expect(bodyRows(canvasElement)[4]).toHaveAttribute('data-pinned'),
    );
    const row = bodyRows(canvasElement)[4]!;
    expect(row).toHaveTextContent(data[4].email);
    expect(getComputedStyle(row).position).toBe('sticky');
  });
};

const fewRows = data.slice(0, 3);

const pinnedBodyModes = ['top', 'bottom', 'top-and-bottom'] as const;

export const EveryRowPinned = () => {
  const [mode, setMode] =
    useState<(typeof pinnedBodyModes)[number]>('top-and-bottom');
  return (
    <ShadcnTable
      key={mode}
      columns={columns}
      data={fewRows}
      enablePagination={false}
      enableRowPinning
      renderTopToolbarCustomActions={() => (
        <div className="flex gap-2">
          {pinnedBodyModes.map((pinnedBodyMode) => (
            <Button
              key={pinnedBodyMode}
              onClick={() => setMode(pinnedBodyMode)}
              variant={pinnedBodyMode === mode ? 'default' : 'outline'}
            >
              {pinnedBodyMode}
            </Button>
          ))}
        </div>
      )}
      rowPinningDisplayMode={mode}
    />
  );
};

const expectNoEmptyMessage = (canvasElement: HTMLElement) =>
  expect(
    within(canvasElement).queryByText(/No records to display|No results found/)
      ?.textContent,
  ).toBeUndefined();

/** Each row starts where the row above it ends. */
const expectNoGapBetweenRows = (canvasElement: HTMLElement) =>
  bodyRows(canvasElement).reduce((above, row) => {
    expect(
      Math.abs(
        row.getBoundingClientRect().top - above.getBoundingClientRect().bottom,
      ),
    ).toBeLessThanOrEqual(1);
    return row;
  });

/** The cells of the last row have no bottom line, those of every other row do. */
const expectOnlyLastRowWithoutBottomLine = (canvasElement: HTMLElement) => {
  const rows = bodyRows(canvasElement);
  const bottomLines = rows.map((row) =>
    [
      ...new Set(
        [...row.querySelectorAll('td')].map(
          (cell) => getComputedStyle(cell).borderBottomWidth,
        ),
      ),
    ].join(' and '),
  );
  expect(bottomLines).toEqual(
    rows.map((_, index) => (index === rows.length - 1 ? '0px' : '1px')),
  );
};

EveryRowPinned.play = async ({ canvas, canvasElement, step }: StoryContext) => {
  const pinnedRows = () =>
    canvasElement.querySelectorAll('tbody tr[data-pinned]');
  const unpinnedRow = (index: number) =>
    bodyRows(canvasElement).find(
      (row) =>
        !row.hasAttribute('data-pinned') &&
        row.textContent?.includes(fewRows[index]!.email),
    );
  for (const mode of pinnedBodyModes) {
    await step(mode, async () => {
      await userEvent.click(await canvas.findByRole('button', { name: mode }));
      await waitFor(() => {
        expect(pinnedRows()).toHaveLength(0);
        expect(bodyRows(canvasElement)).toHaveLength(fewRows.length);
      });
      for (const index of fewRows.keys()) {
        // In `top-and-bottom` the last button pins to the bottom.
        const buttons = within(unpinnedRow(index)!).getAllByRole('button', {
          name: /^Pin( to (top|bottom))?$/,
        });
        await userEvent.click(index === 2 ? buttons.at(-1)! : buttons[0]!);
        await waitFor(() => expect(pinnedRows()).toHaveLength(index + 1));
        expectOnlyLastRowWithoutBottomLine(canvasElement);
      }
      expectNoEmptyMessage(canvasElement);
      expect(bodyRows(canvasElement)).toHaveLength(fewRows.length);
      expectNoGapBetweenRows(canvasElement);

      await userEvent.click(pinButton(bodyRows(canvasElement)[0]!));
      await waitFor(() =>
        expect(pinnedRows()).toHaveLength(fewRows.length - 1),
      );
      expect(bodyRows(canvasElement)).toHaveLength(fewRows.length);
    });
  }
};

const thirtyRows = data.slice(0, 30);

const rowIds = (from: number, to: number) =>
  thirtyRows.map((_, index) => `${index}`).slice(from, to);

const tooManyPins = {
  'top-and-bottom': { bottom: rowIds(25, 30), top: rowIds(0, 5) },
  top: { bottom: [], top: rowIds(0, 20) },
  sticky: { bottom: [], top: rowIds(0, 20) },
};

export const MorePinnedRowsThanFit = () => {
  const [mode, setMode] = useState<keyof typeof tooManyPins>('top-and-bottom');
  return (
    <ShadcnTable
      key={mode}
      columns={columns}
      data={thirtyRows}
      enablePagination={false}
      enableRowPinning
      enableStickyHeader
      initialState={{ rowPinning: tooManyPins[mode] }}
      renderTopToolbarCustomActions={() => (
        <div className="flex gap-2">
          {(Object.keys(tooManyPins) as (keyof typeof tooManyPins)[]).map(
            (pinMode) => (
              <Button
                key={pinMode}
                onClick={() => setMode(pinMode)}
                variant={pinMode === mode ? 'default' : 'outline'}
              >
                {pinMode}
              </Button>
            ),
          )}
        </div>
      )}
      rowPinningDisplayMode={mode}
      stTableContainerProps={{ style: { maxHeight: '400px' } }}
    />
  );
};

/** Whether the whole row is in the scroll box and nothing covers it. */
const isRowShown = (box: HTMLElement, row: HTMLElement) => {
  const boxRect = box.getBoundingClientRect();
  const boxTop = boxRect.top + box.clientTop;
  const { bottom, height, top } = row.getBoundingClientRect();
  return (
    top >= boxTop - 1 &&
    bottom <= boxTop + box.clientHeight + 1 &&
    [0.1, 0.5, 0.9].every((part) =>
      row.contains(
        document.elementFromPoint(
          boxRect.left + box.clientLeft + box.clientWidth / 2,
          top + height * part,
        ),
      ),
    )
  );
};

/** The rows that no scroll position of the table box shows in full. */
const rowsOutOfReach = (canvasElement: HTMLElement) => {
  const box = scrollBox(canvasElement);
  box.scrollIntoView({ block: 'center' });
  const outOfReach = new Set(bodyRows(canvasElement));
  const end = box.scrollHeight - box.clientHeight;
  for (let scrollTop = 0; scrollTop < end + 12; scrollTop += 12) {
    box.scrollTop = Math.min(scrollTop, end);
    for (const row of outOfReach) {
      if (isRowShown(box, row)) outOfReach.delete(row);
    }
  }
  return [...outOfReach].map(
    (row) =>
      `row ${thirtyRows.findIndex(({ email }) => row.textContent?.includes(email))}`,
  );
};

/** The pinned rows that stick, by themselves or with their body. */
const stuckPinnedRows = (canvasElement: HTMLElement) =>
  [
    ...canvasElement.querySelectorAll<HTMLElement>('tbody tr[data-pinned]'),
  ].filter((row) =>
    [row, row.parentElement!].some(
      (element) => getComputedStyle(element).position === 'sticky',
    ),
  );

const expectEveryRowInReach = async (canvasElement: HTMLElement) => {
  expect(bodyRows(canvasElement)).toHaveLength(thirtyRows.length);
  await waitFor(() => expect(rowsOutOfReach(canvasElement)).toEqual([]), {
    timeout: 3000,
  });
  expect(stuckPinnedRows(canvasElement)).toHaveLength(0);
};

// The head and the pinned rows together are higher than the 400px box.
MorePinnedRowsThanFit.play = async ({
  canvas,
  canvasElement,
  step,
}: StoryContext) => {
  for (const [mode, { bottom, top }] of Object.entries(tooManyPins)) {
    await step(mode, async () => {
      await userEvent.click(await canvas.findByRole('button', { name: mode }));
      await waitFor(() =>
        expect(
          canvasElement.querySelectorAll('tbody tr[data-pinned]'),
        ).toHaveLength(bottom.length + top.length),
      );
      await expectEveryRowInReach(canvasElement);
      expectOnlyLastRowWithoutBottomLine(canvasElement);
    });
  }
};

/** Drag the lower right corner of the table box to change its height. */
export const PinnedRowsFollowBoxHeight = () => (
  <ShadcnTable
    columns={columns}
    data={thirtyRows}
    enablePagination={false}
    enableRowPinning
    enableStickyHeader
    initialState={{
      rowPinning: { bottom: rowIds(27, 30), top: rowIds(0, 3) },
    }}
    rowPinningDisplayMode="top-and-bottom"
    stTableContainerProps={{
      style: { height: '400px', maxHeight: 'none', resize: 'vertical' },
    }}
  />
);

/**
 * Rows 0 to 2 stack under the head and rows 27 to 29 at the lower edge, at the
 * middle and at the end of the scroll.
 */
const expectSixPinnedRowsInView = async (canvasElement: HTMLElement) => {
  const box = scrollBox(canvasElement);
  for (const part of [0.5, 1]) {
    await scrollTo(box, (box.scrollHeight - box.clientHeight) * part);
    const boxBottom =
      box.getBoundingClientRect().top + box.clientTop + box.clientHeight;
    const headBottom = canvasElement
      .querySelector('thead')!
      .getBoundingClientRect().bottom;
    const rects = [0, 1, 2, 27, 28, 29].map((index) =>
      rowOf(canvasElement, index)!.getBoundingClientRect(),
    );
    const expectedTops = [
      headBottom,
      rects[0]!.bottom,
      rects[1]!.bottom,
      rects[4]!.top - rects[3]!.height,
      rects[5]!.top - rects[4]!.height,
      boxBottom - rects[5]!.height,
    ];
    rects.forEach(({ top }, index) =>
      expect(Math.abs(top - expectedTops[index]!)).toBeLessThanOrEqual(2),
    );
  }
  expect(stuckPinnedRows(canvasElement)).toHaveLength(6);
};

PinnedRowsFollowBoxHeight.play = async ({
  canvasElement,
  step,
}: StoryContext) => {
  await within(canvasElement).findAllByText(data[0]!.firstName);
  const box = scrollBox(canvasElement);
  await step('400px: the pinned rows fit and stay in view', async () => {
    await expectSixPinnedRowsInView(canvasElement);
  });
  // The style is set on the element, so no render of the table runs the test.
  await step('200px: they do not fit and scroll with the table', async () => {
    box.style.height = '200px';
    await expectEveryRowInReach(canvasElement);
  });
  await step('400px again: they stay in view again', async () => {
    box.style.height = '400px';
    await waitFor(() => expect(stuckPinnedRows(canvasElement)).toHaveLength(6));
    await expectSixPinnedRowsInView(canvasElement);
  });
};

const sixRows = data.slice(0, 6);

export const PinnedRowsOfAnotherPageHidden = () => (
  <ShadcnTable
    columns={columns}
    data={sixRows}
    enableRowPinning
    initialState={{
      pagination: { pageIndex: 0, pageSize: 3 },
      rowPinning: { bottom: ['0'], top: [] },
    }}
    keepPinnedRows={false}
    rowPinningDisplayMode="bottom"
  />
);

// On page 2 the bottom body is in the page with no row in it, so the last
// center row ends the table.
PinnedRowsOfAnotherPageHidden.play = async ({
  canvas,
  canvasElement,
}: StoryContext) => {
  await canvas.findAllByText(sixRows[0]!.firstName);
  expect(bodyRows(canvasElement).at(-1)).toHaveAttribute('data-pinned');
  expectOnlyLastRowWithoutBottomLine(canvasElement);
  await userEvent.click(
    canvas.getByRole('button', { name: 'Go to next page' }),
  );
  await waitFor(() =>
    expect(bodyRows(canvasElement)[0]).toHaveTextContent(sixRows[3]!.email),
  );
  expect(bodyRows(canvasElement)).toHaveLength(3);
  expect(canvasElement.querySelectorAll('tbody')).toHaveLength(2);
  expectOnlyLastRowWithoutBottomLine(canvasElement);
};

RowPinningTopWithVirtualization.play = async ({
  canvas,
  canvasElement,
  step,
}: StoryContext) => {
  await canvas.findAllByText(data[0]!.firstName);
  const pinnedRows = () =>
    canvasElement.querySelectorAll('tbody tr[data-pinned]');
  const centerBody = () =>
    canvasElement.querySelector<HTMLElement>('tbody.relative')!;
  const centerRows = () => [
    ...centerBody().querySelectorAll<HTMLElement>('tr[data-index]'),
  ];
  const pinFirstCenterRow = async () => {
    const count = pinnedRows().length;
    await waitFor(() => expect(centerRows().length).toBeGreaterThan(0));
    await userEvent.click(pinButton(centerRows()[0]!));
    await waitFor(() => expect(pinnedRows()).toHaveLength(count + 1));
  };
  const expectPinnedRowsAlone = (count: number) => {
    expectNoEmptyMessage(canvasElement);
    expect(bodyRows(canvasElement)).toHaveLength(count);
    expect(centerBody().getBoundingClientRect().height).toBe(0);
  };

  await step('A pinned row under a search with no match', async () => {
    await pinFirstCenterRow();
    const height = centerBody().style.height;
    expect(parseFloat(height)).toBeGreaterThan(0);
    await userEvent.click(
      canvas.getByRole('button', { name: 'Show/Hide search' }),
    );
    const search = canvas.getByPlaceholderText('Search');
    await userEvent.type(search, '~~~');
    await waitFor(() => expect(centerRows()).toHaveLength(0));
    expectPinnedRowsAlone(1);
    await userEvent.clear(search);
    await waitFor(() => expect(centerRows().length).toBeGreaterThan(0));
    await waitFor(() => expect(centerBody().style.height).toBe(height));
  });

  await step('More pinned rows than fit', async () => {
    while (pinnedRows().length < 20) await pinFirstCenterRow();
    await waitFor(() => expect(stuckPinnedRows(canvasElement)).toHaveLength(0));
    const box = scrollBox(canvasElement);
    box.scrollIntoView({ block: 'center' });
    const outOfReach = new Set(data.map(({ email }) => email));
    const end = box.scrollHeight - box.clientHeight;
    for (let scrollTop = 0; scrollTop < end + 96; scrollTop += 96) {
      await scrollTo(box, Math.min(scrollTop, end));
      // The virtual rows of a scroll position render in the next frames.
      await new Promise((resolve) => setTimeout(resolve, 50));
      for (const row of bodyRows(canvasElement)) {
        if (!isRowShown(box, row)) continue;
        for (const email of outOfReach) {
          if (row.textContent?.includes(email)) outOfReach.delete(email);
        }
      }
    }
    expect([...outOfReach]).toEqual([]);
    await scrollTo(box, 0);
  });

  await step('Every row pinned, then one unpinned', async () => {
    while (pinnedRows().length < data.length) await pinFirstCenterRow();
    expectPinnedRowsAlone(data.length);
    await userEvent.click(pinButton(bodyRows(canvasElement)[0]!));
    await waitFor(() => expect(centerRows()).toHaveLength(1));
    const rowHeight = centerRows()[0]!.getBoundingClientRect().height;
    await waitFor(() =>
      expect(parseFloat(centerBody().style.height)).toBeCloseTo(rowHeight, 0),
    );
  });
};

type PinPerson = {
  city: string;
  email: string;
  firstName: string;
  lastName: string;
};

// The rows of the docs row pinning examples (enable-row-pinning-*/makeData.ts).
const pinData: PinPerson[] = [
  {
    firstName: 'Dylan',
    lastName: 'Murray',
    email: 'dmurray@yopmail.com',
    city: 'East Daphne',
  },
  {
    firstName: 'Raquel',
    lastName: 'Kohler',
    email: 'rkholer33@yopmail.com',
    city: 'Columbus',
  },
  {
    firstName: 'Ervin',
    lastName: 'Reinger',
    email: 'ereinger@mailinator.com',
    city: 'South Linda',
  },
  {
    firstName: 'Brittany',
    lastName: 'McCullough',
    email: 'bmccullough44@mailinator.com',
    city: 'Lincoln',
  },
  {
    firstName: 'Branson',
    lastName: 'Frami',
    email: 'bframi@yopmain.com',
    city: 'New York',
  },
  {
    firstName: 'Ben',
    lastName: 'Murray',
    email: 'benm@email.com',
    city: 'Salt Lake City',
  },
  {
    firstName: 'Elena',
    lastName: 'Smith',
    email: 'esmith@yopmail.com',
    city: 'Los Angeles',
  },
  {
    firstName: 'Michael',
    lastName: 'Johnson',
    email: 'mjohnson@mailinator.com',
    city: 'Chicago',
  },
  {
    firstName: 'Sophia',
    lastName: 'Brown',
    email: 'sbrown@yopmail.com',
    city: 'Houston',
  },
  {
    firstName: 'Lucas',
    lastName: 'Davis',
    email: 'ldavis@mailinator.com',
    city: 'Phoenix',
  },
  {
    firstName: 'Olivia',
    lastName: 'Garcia',
    email: 'ogarcia@yopmail.com',
    city: 'Philadelphia',
  },
  {
    firstName: 'Liam',
    lastName: 'Rodriguez',
    email: 'lrodriguez@mailinator.com',
    city: 'San Antonio',
  },
  {
    firstName: 'Emma',
    lastName: 'Martinez',
    email: 'emartinez@yopmail.com',
    city: 'San Diego',
  },
  {
    firstName: 'Noah',
    lastName: 'Hernandez',
    email: 'nhernandez@mailinator.com',
    city: 'Dallas',
  },
  {
    firstName: 'Ava',
    lastName: 'Lopez',
    email: 'alopez@yopmail.com',
    city: 'San Jose',
  },
  {
    firstName: 'William',
    lastName: 'Gonzalez',
    email: 'wgonzalez@mailinator.com',
    city: 'Austin',
  },
  {
    firstName: 'Isabella',
    lastName: 'Wilson',
    email: 'iwilson@yopmail.com',
    city: 'Jacksonville',
  },
  {
    firstName: 'James',
    lastName: 'Anderson',
    email: 'janderson@mailinator.com',
    city: 'Fort Worth',
  },
  {
    firstName: 'Mia',
    lastName: 'Thomas',
    email: 'mthomas@yopmail.com',
    city: 'Columbus',
  },
  {
    firstName: 'Alexander',
    lastName: 'Taylor',
    email: 'ataylor@mailinator.com',
    city: 'Charlotte',
  },
  {
    firstName: 'Grace',
    lastName: 'Moore',
    email: 'gmoore@yopmail.com',
    city: 'Indianapolis',
  },
  {
    firstName: 'Ethan',
    lastName: 'White',
    email: 'ewhite@mailinator.com',
    city: 'San Francisco',
  },
  {
    firstName: 'Lily',
    lastName: 'Harris',
    email: 'lharris@yopmail.com',
    city: 'Seattle',
  },
  {
    firstName: 'Daniel',
    lastName: 'Martin',
    email: 'dmartin@mailinator.com',
    city: 'Denver',
  },
  {
    firstName: 'Zoe',
    lastName: 'Jackson',
    email: 'zjackson@yopmail.com',
    city: 'Boston',
  },
  {
    firstName: 'Matthew',
    lastName: 'Thompson',
    email: 'mthompson@mailinator.com',
    city: 'Nashville',
  },
  {
    firstName: 'Ella',
    lastName: 'Garcia',
    email: 'egarcia@yopmail.com',
    city: 'Detroit',
  },
  {
    firstName: 'David',
    lastName: 'Martinez',
    email: 'dmartinez@mailinator.com',
    city: 'Portland',
  },
  {
    firstName: 'Aria',
    lastName: 'Robinson',
    email: 'arobinson@yopmail.com',
    city: 'Las Vegas',
  },
  {
    firstName: 'Joseph',
    lastName: 'Clark',
    email: 'jclark@mailinator.com',
    city: 'Baltimore',
  },
];

/** The columns of the docs row pinning examples. */
const usePinColumns = () =>
  useMemo<ST_ColumnDef<PinPerson>[]>(
    () => [
      {
        accessorKey: 'firstName',
        icon: UserIcon,
        header: 'First Name',
      },
      {
        accessorKey: 'lastName',
        icon: UserIcon,
        header: 'Last Name',
      },
      {
        accessorKey: 'email',
        icon: MailIcon,
        header: 'Email',
      },
      {
        accessorKey: 'city',
        icon: Building2Icon,
        header: 'City',
      },
    ],
    [],
  );

/** A fixed height for pinned rows: the library's row height per density. */
const pinnedRowHeight: ST_TableOptions<PinPerson>['stTableBodyRowProps'] = ({
  row,
  table,
}) => {
  const density = table.atoms.density.get();
  return {
    style: {
      height: row.getIsPinned()
        ? `${density === 'compact' ? 40 : density === 'comfortable' ? 48 : 56}px`
        : undefined,
    },
  };
};

const pinnedEmails = (canvasElement: HTMLElement) =>
  [
    ...canvasElement.querySelectorAll<HTMLElement>(
      'tbody tr[data-pinned] td[data-flip-column="email"]',
    ),
  ].map((cell) => cell.textContent?.trim());

const rowWith = (canvasElement: HTMLElement, email: string) =>
  bodyRows(canvasElement).find((row) => row.textContent?.includes(email))!;

const tooltipContent = '[data-slot="tooltip-content"]';

/** A closing tooltip stays in the page until its exit animation ends. */
const tooltipsGone = () =>
  waitFor(() => expect(document.querySelector(tooltipContent)).toBeNull(), {
    timeout: 3000,
  });

/** The accessible name of the button and its tooltip are both `text`. */
const expectNameAndTooltip = async (button: HTMLElement, text: string) => {
  expect(button).toHaveAccessibleName(text);
  await tooltipsGone();
  button.focus();
  await within(document.body).findByText(
    text,
    { selector: tooltipContent },
    { timeout: 3000 },
  );
  button.blur();
  await tooltipsGone();
};

/** A trusted key in the Vitest run; Storybook itself has only `userEvent`. */
const pressEnter = () =>
  (
    (
      globalThis as {
        stBrowserUserEvent?: { keyboard: (text: string) => Promise<void> };
      }
    ).stBrowserUserEvent ?? userEvent
  ).keyboard('{Enter}');

/** The names and tooltips of all buttons of a row, in their order. */
const expectRowButtons = async (row: HTMLElement, texts: string[]) => {
  const buttons = within(row).getAllByRole('button');
  expect(buttons).toHaveLength(texts.length);
  for (const [index, text] of texts.entries()) {
    await expectNameAndTooltip(buttons[index]!, text);
  }
};

/** The docs example `sticky-row-pinning`: the same columns, options and data. */
const StickyRowPinningTable = () => {
  const columns = usePinColumns();

  const table = useShadcnTable({
    columns,
    data: pinData,
    enableRowPinning: true,
    enablePagination: false,
    enableStickyHeader: true,
    getRowId: (row) => row.email,
    initialState: {
      rowPinning: {
        top: ['rkholer33@yopmail.com', 'egarcia@yopmail.com'],
        bottom: [],
      },
    },
    stTableContainerProps: {
      className: 'max-h-[400px]',
    },
    stTableBodyRowProps: pinnedRowHeight,
  });

  return <ShadcnTable table={table} />;
};

/** The two rows pinned at the start are sticky; a pinned row unpins. */
export const StickyRowPinning = {
  render: () => <StickyRowPinningTable />,
  play: async ({ canvasElement }: StoryContext) => {
    await within(canvasElement).findAllByText(pinData[0]!.firstName);
    await waitFor(() =>
      expect(pinnedEmails(canvasElement)).toEqual([
        'rkholer33@yopmail.com',
        'egarcia@yopmail.com',
      ]),
    );
    const pinned = rowWith(canvasElement, 'egarcia@yopmail.com');
    expect(getComputedStyle(pinned).position).toBe('sticky');
    await userEvent.click(
      within(pinned).getByRole('button', { name: 'Unpin' }),
    );
    await waitFor(() =>
      expect(pinnedEmails(canvasElement)).toEqual(['rkholer33@yopmail.com']),
    );
    await expectRowButtons(rowWith(canvasElement, 'rkholer33@yopmail.com'), [
      'Unpin',
    ]);
  },
};

/** The docs example `static-row-pinning`: the same columns, options and data. */
const StaticRowPinningTable = () => {
  const columns = usePinColumns();

  const table = useShadcnTable({
    columns,
    data: pinData,
    enableRowPinning: true,
    enablePagination: false,
    enableStickyHeader: true,
    rowPinningDisplayMode: 'top-and-bottom',
    getRowId: (row) => row.email,
    stTableContainerProps: {
      className: 'max-h-[400px]',
    },
  });

  return <ShadcnTable table={table} />;
};

/**
 * Each row has two pin buttons: the first pins it to the top of the body,
 * the second to the bottom.
 */
export const StaticRowPinning = {
  render: () => <StaticRowPinningTable />,
  play: async ({ canvasElement }: StoryContext) => {
    await within(canvasElement).findAllByText(pinData[0]!.firstName);
    expect(pinnedEmails(canvasElement)).toEqual([]);
    const toTop = pinData[5]!.email;
    await userEvent.click(
      within(rowWith(canvasElement, toTop)).getAllByRole('button', {
        name: /^Pin to (top|bottom)$/,
      })[0]!,
    );
    await waitFor(() => {
      const first = bodyRows(canvasElement)[0]!;
      expect(first).toHaveAttribute('data-pinned');
      expect(first).toHaveTextContent(toTop);
    });
    const toBottom = pinData[6]!.email;
    await userEvent.click(
      within(rowWith(canvasElement, toBottom)).getAllByRole('button', {
        name: /^Pin to (top|bottom)$/,
      })[1]!,
    );
    await waitFor(() => {
      const last = bodyRows(canvasElement).at(-1)!;
      expect(last).toHaveAttribute('data-pinned');
      expect(last).toHaveTextContent(toBottom);
    });

    await userEvent.click(
      within(canvasElement).getByRole('button', { name: 'Show/Hide search' }),
    );
    const search = within(canvasElement).getByPlaceholderText('Search');
    await userEvent.type(search, '~~~');
    await waitFor(() =>
      expect(rowWith(canvasElement, pinData[0]!.email)).toBeUndefined(),
    );
    expectNoEmptyMessage(canvasElement);
    expect(pinnedEmails(canvasElement)).toEqual([toTop, toBottom]);
    expect(bodyRows(canvasElement)).toHaveLength(2);
    await userEvent.clear(search);
    await waitFor(() =>
      expect(bodyRows(canvasElement)).toHaveLength(pinData.length),
    );
    expect(pinnedEmails(canvasElement)).toEqual([toTop, toBottom]);

    const byKey = pinData[0]!.email;
    await expectRowButtons(rowWith(canvasElement, byKey), [
      'Pin to top',
      'Pin to bottom',
    ]);
    await expectRowButtons(rowWith(canvasElement, toTop), ['Unpin']);
    await expectRowButtons(rowWith(canvasElement, toBottom), ['Unpin']);

    within(rowWith(canvasElement, byKey))
      .getByRole('button', { name: 'Pin to top' })
      .focus();
    await pressEnter();
    await waitFor(() =>
      expect(pinnedEmails(canvasElement)).toEqual([toTop, byKey, toBottom]),
    );
    expect(rowWith(canvasElement, byKey).parentElement).toBe(
      rowWith(canvasElement, toTop).parentElement,
    );
  },
};

/** The Spanish locale has no `pinToTop` and no `pinToBottom`. */
export const PinButtonsInSpanish = {
  render: () => (
    <ShadcnTable
      columns={columns}
      data={fewRows}
      enableRowPinning
      localization={ST_Localization_ES}
      rowPinningDisplayMode="top-and-bottom"
    />
  ),
  play: async ({ canvas, canvasElement }: StoryContext) => {
    await canvas.findAllByText(fewRows[0]!.email);
    for (const button of canvas.getAllByRole('button')) {
      expect(button).toHaveAccessibleName();
    }
    await expectRowButtons(bodyRows(canvasElement)[1]!, [
      'Pin to top',
      'Pin to bottom',
    ]);
    await userEvent.click(
      within(bodyRows(canvasElement)[1]!).getByRole('button', {
        name: 'Pin to top',
      }),
    );
    await waitFor(() =>
      expect(bodyRows(canvasElement)[0]).toHaveTextContent(fewRows[1]!.email),
    );
    await expectRowButtons(bodyRows(canvasElement)[0]!, ['Desanclar']);
  },
};

/** The docs example `sticky-row-selection`: the same columns, options and data. */
const StickyRowSelectionTable = () => {
  const columns = usePinColumns();

  const table = useShadcnTable({
    columns,
    data: pinData,
    enablePagination: false,
    enableRowPinning: true,
    enableRowSelection: true,
    enableStickyHeader: true,
    rowPinningDisplayMode: 'select-sticky',
    getRowId: (row) => row.email,
    initialState: {
      rowPinning: {
        bottom: [],
        top: ['ereinger@mailinator.com'],
      },
      rowSelection: {
        'ereinger@mailinator.com': true,
      },
    },
    stTableContainerProps: {
      className: 'max-h-[400px]',
    },
    stTableBodyRowProps: pinnedRowHeight,
  });

  return <ShadcnTable table={table} />;
};

/** The selected row starts pinned; selecting another row pins it too. */
export const StickyRowSelection = {
  render: () => <StickyRowSelectionTable />,
  play: async ({ canvasElement }: StoryContext) => {
    await within(canvasElement).findAllByText(pinData[0]!.firstName);
    await waitFor(() =>
      expect(pinnedEmails(canvasElement)).toEqual(['ereinger@mailinator.com']),
    );
    await userEvent.click(
      within(rowWith(canvasElement, pinData[4]!.email)).getByRole('checkbox', {
        name: 'Toggle select row',
      }),
    );
    await waitFor(() =>
      expect(pinnedEmails(canvasElement)).toEqual([
        'ereinger@mailinator.com',
        pinData[4]!.email,
      ]),
    );
  },
};
