import { type Meta, type StoryContext } from '@storybook/react-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import {
  type ST_ColumnDef,
  ShadcnTable,
  useShadcnTable,
} from '@/components/ui/shadcn-table';
import { faker } from '@faker-js/faker';
import {
  CakeIcon,
  HashIcon,
  MailboxIcon,
  MapIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
} from 'lucide-react';

const meta: Meta = {
  title: 'Features/Column Resizing',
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
    accessorKey: 'address',
    header: 'Address',
    icon: MapPinIcon,
  },
  {
    accessorKey: 'state',
    header: 'State',
    icon: MapIcon,
  },
  {
    accessorKey: 'zipCode',
    header: 'Zip Code',
    icon: MailboxIcon,
  },
  {
    accessorKey: 'phoneNumber',
    header: 'Phone Number',
    icon: PhoneIcon,
  },
];

const data = [...Array(88)].map(() => ({
  address: faker.location.streetAddress(),
  firstName: faker.person.firstName(),
  id: faker.number.int(100),
  lastName: faker.person.lastName(),
  phoneNumber: faker.phone.number(),
  state: faker.location.state(),
  zipCode: faker.location.zipCode(),
}));

export const ColumnResizingEnabledDefaultOnChange = () => (
  <ShadcnTable columns={columns} data={data} />
);

// Resizing is on by default; `false` removes the resize handles.
export const ColumnResizingDisabled = () => (
  <ShadcnTable columns={columns} data={data} enableColumnResizing={false} />
);

export const ColumnResizingEnabledDefaultOnChangeRTL = () => (
  <div style={{ direction: 'rtl' }}>
    <ShadcnTable columnResizeDirection="rtl" columns={columns} data={data} />
  </div>
);

export const ColumnResizingEnabledDefaultOnChangeGrid = () => (
  <ShadcnTable columns={columns} data={data} layoutMode="grid" />
);

export const ColumnResizingDefaultOnChangeGridWithIndividualShrink = () => (
  <ShadcnTable
    columns={[
      {
        accessorKey: 'id',
        grow: false,
        header: 'ID',
        icon: HashIcon,
        size: 50,
      },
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
    ]}
    data={data}
    layoutMode="grid"
  />
);

export const ColumnResizingEnabledDefaultOnChangeGridRTL = () => (
  <div style={{ direction: 'rtl' }}>
    <ShadcnTable
      columnResizeDirection="rtl"
      columns={columns}
      data={data}
      layoutMode="grid"
    />
  </div>
);

export const ColumnResizingEnabledDefaultOnChangeSemantic = () => (
  <ShadcnTable columns={columns} data={data} layoutMode="semantic" />
);

export const ColumnResizingEnabledDefaultOnChangeSemanticRTL = () => (
  <div style={{ direction: 'rtl' }}>
    <ShadcnTable
      columnResizeDirection="rtl"
      columns={columns}
      data={data}
      layoutMode="semantic"
    />
  </div>
);

export const ColumnResizingEnabledNoColumnActions = () => (
  <ShadcnTable columns={columns} data={data} enableColumnActions={false} />
);

export const ColumnResizingDisabledSomeColumns = () => (
  <ShadcnTable
    columns={[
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
        accessorKey: 'address',
        header: 'Address',
        icon: MapPinIcon,
      },
      {
        accessorKey: 'state',
        header: 'State',
        icon: MapIcon,
      },
      {
        accessorKey: 'zipCode',
        enableResizing: false,
        header: 'Zip Code',
        icon: MailboxIcon,
      },
      {
        accessorKey: 'phoneNumber',
        header: 'Phone Number',
        icon: PhoneIcon,
      },
    ]}
    data={data}
  />
);

export const ColumnResizingEnabledOnEnd = () => (
  <ShadcnTable columnResizeMode="onEnd" columns={columns} data={data} />
);

export const ColumnResizingEnabledOnEndRTL = () => (
  <div style={{ direction: 'rtl' }}>
    <ShadcnTable
      columnResizeDirection="rtl"
      columnResizeMode="onEnd"
      columns={columns}
      data={data}
    />
  </div>
);

/** A dragover on the table with the pointer over the middle of `target`. */
const dragOverSlot = (canvasElement: HTMLElement, target: HTMLElement) => {
  const rect = target.getBoundingClientRect();
  fireEvent.dragOver(canvasElement.querySelector('table') as HTMLElement, {
    clientX: rect.left + rect.width / 2,
    clientY: rect.top + rect.height / 2,
  });
};

const headerCellNamed = (canvasElement: HTMLElement, name: string) =>
  [...canvasElement.querySelectorAll<HTMLElement>('thead th')].find((th) =>
    (th.textContent ?? '').trim().startsWith(name),
  ) as HTMLElement;

const translateOf = (element: HTMLElement) =>
  parseFloat(element.style.translate) || 0;

// F50: in an RTL table the drag preview lays the slots right to left, so
// every header stays inside the table and only the dragged and target
// columns shift.
ColumnResizingEnabledOnEndRTL.play = async ({
  canvasElement,
}: StoryContext) => {
  await within(canvasElement).findByRole('columnheader', {
    name: /Address/,
  });
  const address = headerCellNamed(canvasElement, 'Address');
  const state = headerCellNamed(canvasElement, 'State');
  const addressWidth = address.getBoundingClientRect().width;
  const stateWidth = state.getBoundingClientRect().width;
  fireEvent.dragStart(address);
  dragOverSlot(canvasElement, state);
  await waitFor(() => {
    const table = canvasElement.querySelector('table')!;
    const tableBox = table.getBoundingClientRect();
    const ths = [...canvasElement.querySelectorAll<HTMLElement>('thead th')];
    for (const th of ths) {
      const box = th.getBoundingClientRect();
      expect(
        box.left >= tableBox.left - 1 && box.right <= tableBox.right + 1,
        `${th.textContent?.trim()} [${box.left}, ${box.right}] inside table [${tableBox.left}, ${tableBox.right}]`,
      ).toBe(true);
    }
    // RTL: Address moves left by State's width, State right by Address's.
    expect(translateOf(address) + stateWidth).toBeCloseTo(0, 0);
    expect(translateOf(state) - addressWidth).toBeCloseTo(0, 0);
    for (const th of ths) {
      if (th === address || th === state) continue;
      expect(translateOf(th), th.textContent?.trim()).toBe(0);
    }
  });
  // Cancel the drag, as Escape does.
  const end = new DragEvent('dragend', { bubbles: true });
  Object.defineProperty(end, 'dataTransfer', {
    value: { dropEffect: 'none' },
  });
  fireEvent(address, end);
};

export const ColumnResizingCustomDefaultWidths = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    defaultColumn={{ maxSize: 300, minSize: 100, size: 150 }}
  />
);

export const ColumnResizingWithPinning = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    initialState={{
      columnPinning: { start: ['firstName', 'lastName'], end: [] },
    }}
  />
);

/**
 * Starts a pointer drag on the right half of a column's resize grip, on
 * whatever element is drawn there, and expects the column to grow.
 */
const dragGripRightHalf = async (
  canvasElement: HTMLElement,
  columnId: string,
  dx: number,
) => {
  const th = canvasElement.querySelector<HTMLElement>(
    `thead th[data-flip-column="${columnId}"]`,
  )!;
  const grip = th.querySelector<HTMLElement>('.cursor-col-resize')!;
  grip.scrollIntoView({ block: 'nearest', inline: 'center' });
  const before = widthOf(th);
  const box = grip.getBoundingClientRect();
  const point = {
    clientX: box.left + box.width * 0.75,
    clientY: box.top + box.height / 2,
  };
  const hit = document.elementFromPoint(point.clientX, point.clientY)!;
  fireEvent.mouseDown(hit, point);
  fireEvent.mouseMove(document, { ...point, clientX: point.clientX + dx });
  fireEvent.mouseUp(document, { ...point, clientX: point.clientX + dx });
  await waitFor(() =>
    expect(widthOf(th) - before, columnId).toBeGreaterThanOrEqual(dx / 2),
  );
};

// A resize drag starts from anywhere on the grip, its right half included,
// on a pinned and on an unpinned column (D126).
ColumnResizingWithPinning.play = async ({ canvasElement }: StoryContext) => {
  await within(canvasElement).findByRole('columnheader', {
    name: /First Name/,
  });
  await dragGripRightHalf(canvasElement, 'firstName', 60);
  await dragGripRightHalf(canvasElement, 'address', 60);
};

export const ColumnResizingWithHeaderGroups = () => (
  <ShadcnTable
    columns={[
      {
        columns: [
          {
            accessorKey: 'firstName',
            footer: 'First Name',
            header: 'First Name',
            icon: UserIcon,
          },

          {
            accessorKey: 'lastName',
            footer: 'Last Name',
            header: 'Last Name',
            icon: UserIcon,
          },
        ],
        footer: 'Name',
        header: 'Name',
      },
      {
        columns: [
          {
            accessorKey: 'age',
            footer: 'Age',
            header: 'Age',
            icon: CakeIcon,
          },
          {
            accessorKey: 'address',
            footer: 'Address',
            header: 'Address',
            icon: MapPinIcon,
          },
        ],
        footer: 'Info',
        header: 'Info',
      },
    ]}
    data={[...Array(5)].map(() => ({
      address: faker.location.streetAddress(),
      age: faker.number.int(80),
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
    }))}
  />
);

export const ColumnResizingWithHeaderGroupsGridGrow = () => (
  <ShadcnTable
    columns={[
      {
        columns: [
          {
            accessorKey: 'firstName',
            footer: 'First Name',
            header: 'First Name',
            icon: UserIcon,
          },

          {
            accessorKey: 'lastName',
            footer: 'Last Name',
            header: 'Last Name',
            icon: UserIcon,
          },
        ],
        footer: 'Name',
        header: 'Name',
      },
      {
        columns: [
          {
            accessorKey: 'age',
            footer: 'Age',
            header: 'Age',
            icon: CakeIcon,
          },
          {
            accessorKey: 'address',
            footer: 'Address',
            header: 'Address',
            icon: MapPinIcon,
          },
        ],
        footer: 'Info',
        header: 'Info',
      },
    ]}
    data={[...Array(5)].map(() => ({
      address: faker.location.streetAddress(),
      age: faker.number.int(80),
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
    }))}
    enableRowSelection
    layoutMode="grid"
  />
);

export const ColumnResizingLayoutGridGrow = () => (
  <ShadcnTable
    columns={columns.slice(0, 3)}
    data={data}
    enableRowSelection
    layoutMode="grid"
  />
);

export const ColumnResizingLayoutGridGrowRTL = () => (
  <div style={{ direction: 'rtl' }}>
    <ShadcnTable
      columnResizeDirection="rtl"
      columns={columns.slice(0, 3)}
      data={data}
      enableRowSelection
      layoutMode="grid"
    />
  </div>
);

/**
 * Mid-drag of the First Name resize handle, the lit header hairline and the
 * body guide line are one 1 px line ending on the column's trailing edge
 * (F39). Under 'onEnd' the edge is where the drag will put it: the cell's
 * edge plus the drag.
 */
const expectResizeGuidesMeetEdge =
  (mode: 'onChange' | 'onEnd') =>
  async ({ canvasElement }: StoryContext) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('columnheader', { name: /First Name/ });
    const th = canvasElement.querySelector<HTMLElement>(
      'thead th[data-flip-column="firstName"]',
    )!;
    const handle = th.querySelector<HTMLElement>('.cursor-col-resize')!;
    const browserUserEvent = (
      globalThis as {
        stBrowserUserEvent?: { hover: (element: Element) => Promise<void> };
      }
    ).stBrowserUserEvent;
    await browserUserEvent?.hover(th);
    const boxStyle = (element: HTMLElement) => {
      const style = getComputedStyle(element);
      return [
        style.borderTop,
        style.borderRight,
        style.borderLeft,
        style.outlineStyle,
        style.boxShadow,
      ].join('|');
    };
    const restingBox = boxStyle(th);
    const start = th.getBoundingClientRect();
    const startX = start.right;
    const dx = 40;
    fireEvent.mouseDown(handle, { clientX: startX, clientY: start.top + 5 });
    fireEvent.mouseMove(document, {
      clientX: startX + dx,
      clientY: start.top + 5,
    });
    try {
      await waitFor(() => {
        const edge =
          mode === 'onEnd' ? startX + dx : th.getBoundingClientRect().right;
        // onChange moves the edge with the drag; onEnd only the hairline.
        if (mode === 'onEnd') {
          expect(th.getBoundingClientRect().right).toBe(startX);
        } else {
          expect(th.getBoundingClientRect().right).toBeGreaterThan(startX);
        }
        const line = handle.firstElementChild!.getBoundingClientRect();
        expect(line.width).toBe(1);
        expect(Math.abs(line.right - edge)).toBeLessThanOrEqual(0.25);
        const cells = [
          ...canvasElement.querySelectorAll<HTMLElement>(
            'tbody td[data-flip-column="firstName"]',
          ),
        ];
        expect(cells.length).toBeGreaterThan(0);
        for (const cell of cells) {
          const width = getComputedStyle(cell).borderInlineEndWidth;
          if (mode === 'onEnd') {
            // The body cells keep their width until the drop and clip, so
            // onEnd shows the hairline alone.
            expect(width).toBe('0px');
            continue;
          }
          // The guide is the cell's 1 px end border: the hairline's x range,
          // over the full row height.
          expect(width).toBe('1px');
          const box = cell.getBoundingClientRect();
          expect(Math.abs(box.right - 1 - line.left)).toBeLessThanOrEqual(0.25);
          expect(Math.abs(box.right - line.right)).toBeLessThanOrEqual(0.25);
        }
        // No box around the cell while it resizes.
        expect(boxStyle(th)).toBe(restingBox);
      });
    } finally {
      fireEvent.mouseUp(document, {
        clientX: startX + dx,
        clientY: start.top + 5,
      });
    }
  };

/**
 * Mounts the story again (.storybook/preview.tsx), so each step of a play
 * that holds merged checks (D106) starts from the story's first render.
 */
const remountStory = () => {
  const remount = (globalThis as { __stRemountStory?: () => Promise<void> })
    .__stRemountStory;
  if (!remount) throw new Error('__stRemountStory is not set (preview.tsx)');
  return remount();
};

const resizeGuidesMeetEdgePlay = expectResizeGuidesMeetEdge('onChange');

/**
 * Dragging the handle widens the column by the drag; every body cell of the
 * column takes the header's width.
 */
const dragResizesColumnPlay = async ({ canvasElement }: StoryContext) => {
  await within(canvasElement).findByRole('columnheader', {
    name: /First Name/,
  });
  const th = firstNameHeader(canvasElement);
  const before = widthOf(th);
  dragFirstNameHandle(canvasElement, 60);
  // The table spreads spare width over its columns, so the column grows by
  // most of the drag, not by exactly the drag.
  await waitFor(() => expect(widthOf(th) - before).toBeGreaterThanOrEqual(45));
  const cells = firstNameCells(canvasElement);
  expect(cells.length).toBeGreaterThan(0);
  for (const cell of cells) {
    expect(Math.abs(widthOf(cell) - widthOf(th))).toBeLessThanOrEqual(1);
  }
};

/** A double click on the handle puts a resized column back to its default. */
const doubleClickResetsWidthPlay = async ({ canvasElement }: StoryContext) => {
  await within(canvasElement).findByRole('columnheader', {
    name: /First Name/,
  });
  const th = firstNameHeader(canvasElement);
  const before = widthOf(th);
  dragFirstNameHandle(canvasElement, 80);
  await waitFor(() => expect(widthOf(th) - before).toBeGreaterThanOrEqual(60));
  fireEvent.doubleClick(th.querySelector<HTMLElement>('.cursor-col-resize')!);
  await waitFor(() =>
    expect(Math.abs(widthOf(th) - before)).toBeLessThanOrEqual(1),
  );
  expect(
    Math.abs(widthOf(firstNameCells(canvasElement)[0]!) - before),
  ).toBeLessThanOrEqual(1);
};

/**
 * After a resize the column menu offers Reset column size, and choosing it
 * puts the width back (D5 addendum).
 */
const resizeMenuItemResetsPlay = async ({ canvasElement }: StoryContext) => {
  await within(canvasElement).findByRole('columnheader', {
    name: /First Name/,
  });
  const th = firstNameHeader(canvasElement);
  const before = widthOf(th);
  dragFirstNameHandle(canvasElement, 70);
  await waitFor(() => expect(widthOf(th) - before).toBeGreaterThanOrEqual(50));
  await userEvent.click(
    within(th).getByRole('button', { name: 'Column Actions' }),
  );
  const menu = await within(document.body).findByRole('menu');
  await userEvent.click(
    within(menu).getByRole('menuitem', { name: 'Reset column size' }),
  );
  await waitFor(() =>
    expect(Math.abs(widthOf(th) - before)).toBeLessThanOrEqual(1),
  );
};

export const ResizeGuidesMeetEdge = {
  render: () => <ShadcnTable columns={columns} data={data} />,
  play: async (context: StoryContext) => {
    await context.step('Resize Guides Meet Edge', () =>
      resizeGuidesMeetEdgePlay(context),
    );
    await remountStory();
    await context.step('Drag Resizes Column', () =>
      dragResizesColumnPlay(context),
    );
    await remountStory();
    await context.step('Double Click Resets Width', () =>
      doubleClickResetsWidthPlay(context),
    );
    await remountStory();
    await context.step('Resize Menu Item Resets', () =>
      resizeMenuItemResetsPlay(context),
    );
  },
};

ColumnResizingEnabledOnEnd.play = expectResizeGuidesMeetEdge('onEnd');

const firstNameHeader = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLElement>(
    'thead th[data-flip-column="firstName"]',
  )!;

const firstNameCells = (canvasElement: HTMLElement) => [
  ...canvasElement.querySelectorAll<HTMLElement>(
    'tbody td[data-flip-column="firstName"]',
  ),
];

/** Drags the First Name handle by `dx` px and releases it. */
const dragFirstNameHandle = (canvasElement: HTMLElement, dx: number) => {
  const th = firstNameHeader(canvasElement);
  const handle = th.querySelector<HTMLElement>('.cursor-col-resize')!;
  const start = th.getBoundingClientRect();
  const point = { clientX: start.right, clientY: start.top + 5 };
  fireEvent.mouseDown(handle, point);
  fireEvent.mouseMove(document, { ...point, clientX: start.right + dx });
  fireEvent.mouseUp(document, { ...point, clientX: start.right + dx });
};

const widthOf = (element: HTMLElement) => element.getBoundingClientRect().width;

const ResetSizeAnimatesTable = () => {
  const table = useShadcnTable({
    columns,
    data,
    initialState: { columnSizing: { firstName: 400 } },
  });
  return (
    <div>
      <button
        type="button"
        onClick={() => table.setColumnSizing({ firstName: 400 })}
      >
        Widen First Name
      </button>
      <ShadcnTable table={table} />
    </div>
  );
};

/**
 * A reset animates (D5): the double click on the handle and the Reset column
 * size menu item mark the table with `data-size-resetting` while the width
 * transitions back to its default, and the mark clears on `transitionend`.
 */
export const ResetSizeAnimates = {
  render: () => <ResetSizeAnimatesTable />,
  play: async ({ canvasElement }: StoryContext) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('columnheader', { name: /First Name/ });
    const th = firstNameHeader(canvasElement);
    const tableElement = th.closest('table')!;
    const sizeVar = () =>
      tableElement.style.getPropertyValue('--col-firstName-size');
    expect(sizeVar()).toBe('400');

    fireEvent.doubleClick(th.querySelector<HTMLElement>('.cursor-col-resize')!);
    expect(tableElement.hasAttribute('data-size-resetting')).toBe(true);
    await waitFor(() =>
      expect(tableElement.hasAttribute('data-size-resetting')).toBe(false),
    );
    expect(sizeVar()).toBe('180');

    await userEvent.click(
      canvas.getByRole('button', { name: 'Widen First Name' }),
    );
    await waitFor(() => expect(sizeVar()).toBe('400'));
    await userEvent.click(
      within(th).getByRole('button', { name: 'Column Actions' }),
    );
    const menu = await within(document.body).findByRole('menu');
    await userEvent.click(
      within(menu).getByRole('menuitem', { name: 'Reset column size' }),
    );
    expect(tableElement.hasAttribute('data-size-resetting')).toBe(true);
    await waitFor(() =>
      expect(tableElement.hasAttribute('data-size-resetting')).toBe(false),
    );
    expect(sizeVar()).toBe('180');
  },
};

const sizeVarOf = (tableElement: HTMLElement, columnId: string) =>
  tableElement.style.getPropertyValue(`--col-${columnId}-size`);

const nextFrame = () =>
  new Promise((resolve) => {
    requestAnimationFrame(resolve);
  });

/**
 * First Name asks for 10 px and its minimum is 40, so it stands at 40 and a
 * reset moves no width: no animation starts and the table keeps no mark.
 */
export const ResetSizeBelowMinimum = {
  render: () => (
    <ShadcnTable
      columns={columns.map((column) =>
        column.accessorKey === 'firstName'
          ? { ...column, minSize: 40, size: 10 }
          : column,
      )}
      data={data}
    />
  ),
  play: async ({ canvasElement }: StoryContext) => {
    await within(canvasElement).findByRole('columnheader', {
      name: /First Name/,
    });
    const th = firstNameHeader(canvasElement);
    const tableElement = th.closest('table')!;
    const handle = th.querySelector<HTMLElement>('.cursor-col-resize')!;
    for (let reset = 1; reset <= 5; reset++) {
      fireEvent.doubleClick(handle);
      await nextFrame();
      expect(
        tableElement.hasAttribute('data-size-resetting'),
        `mark after double click ${reset}`,
      ).toBe(false);
      expect(sizeVarOf(tableElement, 'firstName')).toBe('40');
    }
  },
};

/**
 * A double click on the edge of a group header undoes a drag of that edge:
 * every column under the group slides back to its default width (D52).
 */
ColumnResizingWithHeaderGroups.play = async ({
  canvasElement,
}: StoryContext) => {
  const th = await within(canvasElement).findByRole('columnheader', {
    name: 'Name',
  });
  const tableElement = th.closest('table')!;
  const handle = th.querySelector<HTMLElement>('.cursor-col-resize')!;
  const sizes = () => ({
    firstName: sizeVarOf(tableElement, 'firstName'),
    lastName: sizeVarOf(tableElement, 'lastName'),
  });
  const before = sizes();

  const edge = th.getBoundingClientRect();
  const point = { clientX: edge.right, clientY: edge.top + 5 };
  fireEvent.mouseDown(handle, point);
  fireEvent.mouseMove(document, { ...point, clientX: edge.right + 120 });
  fireEvent.mouseUp(document, { ...point, clientX: edge.right + 120 });
  await waitFor(() => {
    const dragged = sizes();
    expect(Number(dragged.firstName)).toBeGreaterThan(Number(before.firstName));
    expect(Number(dragged.lastName)).toBeGreaterThan(Number(before.lastName));
  });

  const animated = new Set<string | undefined>();
  const onTransitionRun = (event: TransitionEvent) => {
    if (event.propertyName === 'width')
      animated.add((event.target as HTMLElement).dataset.flipColumn);
  };
  tableElement.addEventListener('transitionrun', onTransitionRun);
  fireEvent.doubleClick(handle);
  expect(tableElement.hasAttribute('data-size-resetting')).toBe(true);
  await waitFor(() => expect(sizes()).toEqual(before));
  await waitFor(() =>
    expect(tableElement.hasAttribute('data-size-resetting')).toBe(false),
  );
  tableElement.removeEventListener('transitionrun', onTransitionRun);
  expect([...animated]).toEqual(
    expect.arrayContaining(['firstName', 'lastName']),
  );
};

/**
 * First Name starts at 400 px through `initialState.columnSizing`, wider
 * than the rest; its resize handle drags it narrower.
 */
export const ColumnWidenedOnLoad = {
  render: () => (
    <ShadcnTable
      columns={columns}
      data={data}
      initialState={{ columnSizing: { firstName: 400 } }}
    />
  ),
  play: async ({ canvasElement }: StoryContext) => {
    await within(canvasElement).findByRole('columnheader', {
      name: /First Name/,
    });
    const th = firstNameHeader(canvasElement);
    const lastName = canvasElement.querySelector<HTMLElement>(
      'thead th[data-flip-column="lastName"]',
    )!;
    const before = widthOf(th);
    expect(before - widthOf(lastName)).toBeGreaterThanOrEqual(150);
    dragFirstNameHandle(canvasElement, -150);
    await waitFor(() =>
      expect(before - widthOf(th)).toBeGreaterThanOrEqual(100),
    );
  },
};
