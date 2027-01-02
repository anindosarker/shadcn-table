import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { type ST_ColumnDef, ShadcnTable } from '@/components/ui/shadcn-table';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { type Meta, type StoryContext } from '@storybook/react-vite';
import { UserIcon } from 'lucide-react';
import { ST_BASE } from '../../.storybook/themes';

// Each menu, on Escape, hands focus back to its opener: the column menu
// chevron, the row actions button, the cell, the filter mode button and the
// columns button. A menu or popover opened without a pointer, by a key or by a
// screen reader's click, takes the focus (D59).

const meta: Meta = {
  title: 'Miscellaneous/Menu Focus Return',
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

const waitForRows = (canvasElement: HTMLElement) =>
  waitFor(() =>
    expect(canvasElement.querySelector('tbody')?.textContent).toContain(
      'Mason',
    ),
  );

/** Opens the menu from `opener`, closes it with Escape, expects focus back. */
const expectFocusReturn = async (
  opener: HTMLElement,
  open: (opener: HTMLElement) => Promise<void>,
) => {
  const body = within(document.body);
  await open(opener);
  await body.findByRole('menu');
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(body.queryByRole('menu')).toBeNull());
  await waitFor(() => expect(document.activeElement).toBe(opener));
};

const click = (opener: HTMLElement) => userEvent.click(opener);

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

const columnActionMenuPlay = async ({ canvasElement }: StoryContext) => {
  await waitForRows(canvasElement);
  const [opener] = within(canvasElement).getAllByRole('button', {
    name: 'Column Actions',
  });
  await expectFocusReturn(opener, click);
};

const showHideColumnsMenuPlay = async ({ canvasElement }: StoryContext) => {
  await waitForRows(canvasElement);
  const opener = within(canvasElement).getByRole('button', {
    name: 'Show/Hide columns',
  });
  await expectFocusReturn(opener, click);
};

export const ColumnActionMenu = {
  render: () => <ShadcnTable columns={columns} data={data} />,
  play: async (context: StoryContext) => {
    await context.step('Column Action Menu', () =>
      columnActionMenuPlay(context),
    );
    await remountStory();
    await context.step('Show Hide Columns Menu', () =>
      showHideColumnsMenuPlay(context),
    );
  },
};

export const RowActionMenu = {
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
    const [opener] = within(canvasElement).getAllByRole('button', {
      name: 'Row Actions',
    });
    await expectFocusReturn(opener, click);
  },
};

export const CellActionMenu = {
  render: () => (
    <ShadcnTable
      columns={columns}
      data={data}
      enableCellActions
      enableClickToCopy="context-menu"
    />
  ),
  play: async ({ canvasElement }: StoryContext) => {
    await waitForRows(canvasElement);
    const cell = canvasElement.querySelector('tbody td') as HTMLElement;
    await expectFocusReturn(cell, async (target) => {
      await userEvent.click(target);
      await userEvent.pointer({ keys: '[MouseRight]', target });
    });
  },
};

export const FilterOptionMenu = {
  render: () => (
    <ShadcnTable
      columns={columns}
      data={data}
      columnFilterDisplayMode="subheader"
      enableColumnFilterModes
      initialState={{ showColumnFilters: true }}
    />
  ),
  play: async ({ canvasElement }: StoryContext) => {
    await waitForRows(canvasElement);
    const [opener] = within(canvasElement).getAllByRole('button', {
      name: 'Change filter mode',
    });
    await expectFocusReturn(opener, click);
  },
};

/** Trusted key presses in the Vitest run; Storybook itself has only `userEvent`. */
const trustedKeyboard = () =>
  (
    globalThis as {
      stBrowserUserEvent?: { keyboard: (text: string) => Promise<void> };
    }
  ).stBrowserUserEvent;

const pressKeys = async (keys: string) => {
  await (trustedKeyboard() ?? userEvent).keyboard(keys);
};

/** Reads `userAgentData` as macOS: a Linux browser has no key for this shortcut. */
const withMacPlatform = async (run: () => Promise<void>) => {
  Object.defineProperty(navigator, 'userAgentData', {
    configurable: true,
    value: { platform: 'macOS' },
  });
  try {
    await run();
  } finally {
    Reflect.deleteProperty(navigator, 'userAgentData');
  }
};

const pressHeadCellShortcut = (cell: HTMLElement) =>
  withMacPlatform(async () => {
    if (trustedKeyboard()) await pressKeys('{Meta>}{Enter}{/Meta}');
    // `userEvent` would send the keypress of Enter to the element that has
    // the focus by then, and click it.
    else fireEvent.keyDown(cell, { key: 'Enter', metaKey: true });
  });

/** Opens the column menu by a key, walks it and closes it, all by keys. */
const expectMenuKeys = async ({
  canvasElement,
  getPressed,
  open,
}: {
  canvasElement: HTMLElement;
  getPressed: (cell: HTMLElement) => HTMLElement;
  open: (pressed: HTMLElement) => Promise<void>;
}) => {
  const body = within(document.body);
  await waitForRows(canvasElement);
  const cell = canvasElement.querySelector('th') as HTMLElement;
  const pressed = getPressed(cell);
  const menuButton = within(cell).getByRole('button', {
    name: 'Column Actions',
  });
  pressed.focus();
  expect(document.activeElement).toBe(pressed);
  await open(pressed);
  const menu = await body.findByRole('menu');
  await waitFor(() =>
    expect(document.activeElement?.closest('[role="menu"]')).toBe(menu),
  );
  const items = within(menu).getAllByRole('menuitem');
  const index = items.indexOf(document.activeElement as HTMLElement);
  await pressKeys('{ArrowDown}');
  await waitFor(() =>
    expect(items.indexOf(document.activeElement as HTMLElement)).toBe(
      index + 1,
    ),
  );
  await pressKeys('{Escape}');
  await waitFor(() => expect(body.queryByRole('menu')).toBeNull());
  await waitFor(() =>
    expect([menuButton, pressed]).toContain(document.activeElement),
  );
};

export const ColumnMenuByKeyboard = {
  render: () => <ShadcnTable columns={columns} data={data} />,
  play: async ({ canvasElement, step }: StoryContext) => {
    await step('Ctrl or Cmd with Enter on a head cell', () =>
      expectMenuKeys({
        canvasElement,
        getPressed: (cell) => cell,
        open: pressHeadCellShortcut,
      }),
    );
    await remountStory();
    await step('Enter on the header name', () =>
      expectMenuKeys({
        canvasElement,
        getPressed: (cell) =>
          within(cell).getByRole('button', { name: 'First Name column menu' }),
        open: () => pressKeys('{Enter}'),
      }),
    );
  },
};

const POPUP =
  '[data-slot="dropdown-menu-content"], [data-slot="popover-content"]';

const openerNames = [
  'Column Actions',
  'Row Actions',
  'Show/Hide columns',
  'Change filter mode',
  'Sort',
  'Filter',
  'View settings',
];

export const ClickWithoutPointer = {
  render: () => (
    <>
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
      <ShadcnTable
        columnFilterDisplayMode="subheader"
        columns={columns}
        data={data}
        enableColumnFilterModes
        enableSortPopover={false}
        enableViewSettings={false}
        initialState={{ showColumnFilters: true }}
      />
    </>
  ),
  play: async ({ canvasElement, step }: StoryContext) => {
    const focusOutside: string[] = [];
    const openEach = async (names: string[]) => {
      for (const name of names) {
        await waitForRows(canvasElement);
        const [opener] = within(canvasElement).getAllByRole('button', { name });
        opener.focus();
        // A menu button of Radix UI opens on a pointer or a key, not on a click
        // alone.
        if (
          ST_BASE === 'radix' &&
          opener.getAttribute('aria-haspopup') === 'menu'
        )
          await pressKeys('{Enter}');
        else opener.click();
        const popup = await waitFor(() => {
          const element = document.body.querySelector(POPUP);
          expect(element).not.toBeNull();
          return element as Element;
        });
        await waitFor(() =>
          expect(popup.contains(document.activeElement)).toBe(true),
        ).catch(() => focusOutside.push(name));
        await remountStory();
        await waitFor(() =>
          expect(document.body.querySelector(POPUP)).toBeNull(),
        );
      }
      expect(focusOutside).toEqual([]);
    };
    await step('Each opener', () => openEach(openerNames));
    // With the React root on the document (Next.js), React Aria reads the click
    // after the capture handlers of the table. This second click, seen only by
    // listeners on the document, stands for it.
    const readAgain = () => document.dispatchEvent(new MouseEvent('click'));
    canvasElement.addEventListener('click', readAgain, true);
    try {
      await step('React Aria reads the click after the table', () =>
        openEach(['Column Actions', 'Sort']),
      );
    } finally {
      canvasElement.removeEventListener('click', readAgain, true);
    }
  },
};
