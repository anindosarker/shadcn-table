import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { type ST_ColumnDef, ShadcnTable } from '@/components/ui/shadcn-table';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { type Meta, type StoryContext } from '@storybook/react-vite';
import { UserIcon } from 'lucide-react';

// Every chrome menu opens from the element the user presses (D25): the opener
// announces its menu and its open state, a second press on it closes the
// menu, and Escape hands focus back to it.

const meta: Meta = {
  title: 'Miscellaneous/Menu Openers',
};

export default meta;

type Person = { firstName: string; lastName: string };

const data: Person[] = [
  { firstName: 'Mason', lastName: 'Lee' },
  { firstName: 'Lily', lastName: 'Park' },
  { firstName: 'Jackson', lastName: 'Diaz' },
];

const columns: ST_ColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First Name', icon: UserIcon },
  { accessorKey: 'lastName', header: 'Last Name', icon: UserIcon },
];

const body = within(document.body);

const expectOpener = async (getOpener: () => HTMLElement) => {
  const opener = getOpener();
  // `true` means `menu` in ARIA; React Aria's MenuTrigger writes `true`.
  expect(['menu', 'true']).toContain(opener.getAttribute('aria-haspopup'));
  expect(opener).toHaveAttribute('aria-expanded', 'false');

  // Open, then a second press on the same opener closes the menu. A modal
  // Radix menu sets `pointer-events: none` outside it, so the second press
  // skips that check, as a real press at the opener's position lands anyway.
  await userEvent.click(opener);
  await body.findByRole('menu');
  await waitFor(() =>
    expect(getOpener()).toHaveAttribute('aria-expanded', 'true'),
  );
  await userEvent.setup({ pointerEventsCheck: 0 }).click(getOpener());
  await waitFor(() => expect(body.queryByRole('menu')).toBeNull());
  await waitFor(() =>
    expect(getOpener()).toHaveAttribute('aria-expanded', 'false'),
  );

  // The press that closed the menu does not leave the next click swallowed;
  // Escape closes the menu and focus returns to the opener.
  await userEvent.click(getOpener());
  await body.findByRole('menu');
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(body.queryByRole('menu')).toBeNull());
  await waitFor(() => expect(document.activeElement).toBe(getOpener()));
};

const waitForRows = (canvasElement: HTMLElement) =>
  within(canvasElement).findByText('Mason');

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

const columnActionsPlay = async ({ canvasElement }: StoryContext) => {
  await waitForRows(canvasElement);
  const getOpener = () =>
    within(canvasElement).getAllByRole('button', {
      hidden: true,
      name: 'Column Actions',
    })[0];
  await expectOpener(getOpener);

  // In chips mode "Filter" opens the column's chip editor with its input
  // focused.
  await userEvent.click(getOpener());
  await userEvent.click(
    await body.findByRole('menuitem', { name: /^Filter$/ }),
  );
  await waitFor(() => expect(body.queryByRole('menu')).toBeNull());
  const filterInput = await body.findByRole('textbox', {
    name: 'Filter by First Name',
  });
  await waitFor(() => expect(document.activeElement).toBe(filterInput));
};

const showHideColumnsPlay = async ({ canvasElement }: StoryContext) => {
  await waitForRows(canvasElement);
  await expectOpener(() =>
    within(canvasElement).getByRole('button', {
      hidden: true,
      name: 'Show/Hide columns',
    }),
  );
};

export const ColumnActions = {
  render: () => <ShadcnTable columns={columns} data={data} />,
  play: async (context: StoryContext) => {
    await context.step('Column Actions', () => columnActionsPlay(context));
    await remountStory();
    await context.step('Show Hide Columns', () => showHideColumnsPlay(context));
  },
};

export const RowActions = {
  render: () => (
    <ShadcnTable
      columns={columns}
      data={data}
      enableRowActions
      renderRowActionMenuItems={({ closeMenu }) => [
        <DropdownMenuItem key="view" onClick={() => closeMenu()}>
          View
        </DropdownMenuItem>,
      ]}
    />
  ),
  play: async ({ canvasElement }: StoryContext) => {
    await waitForRows(canvasElement);
    await expectOpener(
      () =>
        within(canvasElement).getAllByRole('button', {
          hidden: true,
          name: 'Row Actions',
        })[0],
    );
  },
};

export const FilterMode = {
  render: () => (
    <ShadcnTable
      columnFilterDisplayMode="subheader"
      columns={columns}
      data={data}
      enableColumnFilterModes
      initialState={{ showColumnFilters: true }}
    />
  ),
  play: async ({ canvasElement }: StoryContext) => {
    await waitForRows(canvasElement);
    await expectOpener(
      () =>
        within(canvasElement).getAllByRole('button', {
          hidden: true,
          name: 'Change filter mode',
        })[0],
    );
  },
};

const wideColumns: ST_ColumnDef<Person>[] = Array.from(
  { length: 12 },
  (_, index) => ({
    accessorKey: index % 2 ? 'lastName' : 'firstName',
    header: `Column ${index + 1}`,
    icon: UserIcon,
    id: `column-${index + 1}`,
    size: 150,
  }),
);

/** Resolves once the box has kept its scroll position for 300 ms. */
const scrollEnded = async (box: HTMLElement) => {
  let left = box.scrollLeft;
  let since = performance.now();
  while (performance.now() - since < 300) {
    await new Promise(requestAnimationFrame);
    if (box.scrollLeft === left) continue;
    left = box.scrollLeft;
    since = performance.now();
  }
};

/**
 * The events of a mouse click in one task, as no frame passes between a real
 * press and the menu it opens.
 */
const pressWithMouse = (element: HTMLElement) => {
  const pointer = { button: 0, pointerType: 'mouse' };
  // With no pressure React Aria takes the press for a screen reader's.
  fireEvent.pointerDown(element, { ...pointer, buttons: 1, pressure: 0.5 });
  fireEvent.mouseDown(element, { button: 0, buttons: 1, detail: 1 });
  fireEvent.pointerUp(element, pointer);
  fireEvent.mouseUp(element, { button: 0, detail: 1 });
  fireEvent.click(element, { button: 0, detail: 1 });
};

/**
 * Clicks the right chevron, opens a menu with `press` while the table still
 * scrolls, and resolves with the boxes of both once the scroll has ended.
 */
const openDuringChevronScroll = async (
  canvasElement: HTMLElement,
  opener: HTMLElement,
  press: (opener: HTMLElement) => void,
  findOpened: () => Promise<HTMLElement> = () => body.findByRole('menu'),
) => {
  const right = canvasElement.querySelector<HTMLElement>(
    'button[aria-label="Scroll right"]',
  )!;
  const wrapper = right.parentElement!;
  const box = wrapper.firstElementChild as HTMLElement;
  await waitFor(() => expect(wrapper).toHaveAttribute('data-overflow-end'));
  const page = box.clientWidth * 0.8;
  expect(box.scrollLeft).toBe(0);

  // The press follows a scroll event from the first part of the scroll, so
  // the scroll still runs when the menu opens.
  const scrolling = new Promise<void>((resolve) => {
    const onScroll = () => {
      if (box.scrollLeft < 50) return;
      box.removeEventListener('scroll', onScroll);
      // A real press comes between two frames, not inside one.
      setTimeout(resolve);
    };
    box.addEventListener('scroll', onScroll);
  });
  // A real click, as the chevron shows on hover only; vitest.setup.ts.
  const pointer = (
    globalThis as {
      stBrowserUserEvent?: {
        click: (element: Element) => Promise<void>;
        hover: (element: Element) => Promise<void>;
      };
    }
  ).stBrowserUserEvent;
  if (pointer) await pointer.hover(wrapper);
  await Promise.all([
    pointer ? pointer.click(right) : right.click(),
    scrolling.then(() => {
      expect(box.scrollLeft, 'the scroll still runs').toBeLessThan(page - 1);
      press(opener);
    }),
  ]);
  const menu = await findOpened();
  await scrollEnded(box);
  expect(box.scrollLeft, 'the chevron scrolled the table').toBeGreaterThan(0);
  return { a: opener.getBoundingClientRect(), b: menu.getBoundingClientRect() };
};

const columnMenuDuringChevronScrollPlay = async (
  { canvasElement }: StoryContext,
  pressed: 'Column Actions' | 'Column 5 column menu',
) => {
  await within(canvasElement).findAllByText('Mason');
  // The fifth column is in view before the scroll and after it.
  const opener = within(canvasElement).getAllByRole('button', {
    hidden: true,
    name: 'Column Actions',
  })[4];
  const { a, b } = await openDuringChevronScroll(canvasElement, opener, () =>
    pressWithMouse(
      within(opener.closest('th')!).getByRole('button', {
        hidden: true,
        name: pressed,
      }),
    ),
  );
  // The gap between the two boxes on each axis, 0 when they overlap; the
  // menu's side offset is 4 px.
  const gapX = Math.max(0, b.left - a.right, a.left - b.right);
  const gapY = Math.max(0, b.top - a.bottom, a.top - b.bottom);
  expect(gapY, 'vertical gap to the button').toBeLessThanOrEqual(8);
  expect(gapX, 'horizontal gap to the button').toBeLessThanOrEqual(8);
  // The menu is wider than its button, so its end edge shows a shift too.
  expect(
    Math.abs(b.right - a.right),
    'end edge of the menu to that of the button',
  ).toBeLessThanOrEqual(8);
};

const cellMenuDuringChevronScrollPlay = async ({
  canvasElement,
}: StoryContext) => {
  await within(canvasElement).findAllByText('Mason');
  const cell = within(canvasElement).getAllByText('Mason')[2].closest('td')!;
  const { a, b } = await openDuringChevronScroll(canvasElement, cell, (td) =>
    fireEvent.contextMenu(td, { button: 2 }),
  );
  // The menu opens 100 px from the start edge of its cell, 8 px above its top.
  expect(
    Math.abs(b.left - a.left - 100),
    'start edge of the menu to its place in the cell',
  ).toBeLessThanOrEqual(8);
  expect(
    Math.abs(b.top - a.top + 8),
    'top of the menu to its place in the cell',
  ).toBeLessThanOrEqual(8);
};

// D58: the filter popover of a column ends the scroll of a chevron too.
export const FilterPopoverDuringChevronScroll = {
  render: () => (
    <div className="mx-auto w-[800px] pt-40">
      <ShadcnTable
        columnFilterDisplayMode="popover"
        columns={wideColumns}
        data={data}
      />
    </div>
  ),
  play: async ({ canvasElement }: StoryContext) => {
    await within(canvasElement).findAllByText('Mason');
    // The fifth column is in view before the scroll and after it.
    const opener = within(canvasElement).getByRole('button', {
      hidden: true,
      name: 'Filter by Column 5',
    });
    const { a, b } = await openDuringChevronScroll(
      canvasElement,
      opener,
      pressWithMouse,
      async () =>
        (await body.findByPlaceholderText('Filter by Column 5')).closest<HTMLElement>(
          '[data-slot="popover-content"]',
        )!,
    );
    const gapY = Math.max(0, b.top - a.bottom, a.top - b.bottom);
    expect(gapY, 'vertical gap to the filter button').toBeLessThanOrEqual(8);
    // The popover opens centred on its button.
    expect(
      Math.abs((b.left + b.right - a.left - a.right) / 2),
      'middle of the popover to that of the filter button',
    ).toBeLessThanOrEqual(8);
  },
};

// D51: a menu opened while a scroll chevron still scrolls the table is at its
// button, or in its cell, once the scroll has ended.
export const ColumnActionsDuringChevronScroll = {
  render: () => (
    <div className="mx-auto w-[800px]">
      <ShadcnTable
        columns={wideColumns}
        data={data}
        enableCellActions
        renderCellActionMenuItems={({ closeMenu }) => [
          <DropdownMenuItem key="view" onClick={() => closeMenu()}>
            View
          </DropdownMenuItem>,
        ]}
      />
    </div>
  ),
  play: async (context: StoryContext) => {
    await context.step('Column Menu From Its Button', () =>
      columnMenuDuringChevronScrollPlay(context, 'Column Actions'),
    );
    await remountStory();
    await context.step('Column Menu From The Header Text', () =>
      columnMenuDuringChevronScrollPlay(context, 'Column 5 column menu'),
    );
    await remountStory();
    await context.step('Cell Menu', () =>
      cellMenuDuringChevronScrollPlay(context),
    );
  },
};
