import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { type ST_ColumnDef, ShadcnTable } from '@/components/ui/shadcn-table';
import { expect, userEvent, waitFor, within } from 'storybook/test';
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

// D51: a column menu opened while a scroll chevron still scrolls the table is
// at its button once the scroll has ended.
export const ColumnActionsDuringChevronScroll = {
  render: () => (
    <div className="w-[800px]">
      <ShadcnTable columns={wideColumns} data={data} />
    </div>
  ),
  play: async ({ canvasElement }: StoryContext) => {
    const canvas = within(canvasElement);
    await canvas.findAllByText('Mason');
    const right = canvasElement.querySelector<HTMLElement>(
      'button[aria-label="Scroll right"]',
    )!;
    const wrapper = right.parentElement!;
    const box = wrapper.firstElementChild as HTMLElement;
    await waitFor(() => expect(wrapper).toHaveAttribute('data-overflow-end'));
    // In view before the scroll and after it, which hides 80 percent.
    const opener = canvas.getAllByRole('button', {
      hidden: true,
      name: 'Column Actions',
    })[4];
    const page = box.clientWidth * 0.8;
    expect(box.scrollLeft).toBe(0);

    // The press on the opener follows the first scroll event, so the scroll
    // still runs when the menu opens.
    const scrolling = new Promise((resolve) =>
      box.addEventListener('scroll', resolve, { once: true }),
    );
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
        return userEvent.click(opener);
      }),
    ]);
    const menu = await body.findByRole('menu');
    await scrollEnded(box);
    expect(box.scrollLeft, 'the chevron scrolled the table').toBeGreaterThan(0);

    // The gap between the two boxes on each axis, 0 when they overlap; the
    // menu's side offset is 4 px.
    const a = opener.getBoundingClientRect();
    const b = menu.getBoundingClientRect();
    const gapX = Math.max(0, b.left - a.right, a.left - b.right);
    const gapY = Math.max(0, b.top - a.bottom, a.top - b.bottom);
    expect(gapY, 'vertical gap to the button').toBeLessThanOrEqual(8);
    expect(gapX, 'horizontal gap to the button').toBeLessThanOrEqual(8);
  },
};
