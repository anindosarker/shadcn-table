import { type ST_ColumnDef, ShadcnTable } from '@/components/ui/shadcn-table';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { type Meta, type StoryContext } from '@storybook/react-vite';
import { useState } from 'react';
import { UserIcon } from 'lucide-react';
import { ST_BASE } from '../../.storybook/themes';

// A key on a focused control inside a cell goes to that control; the
// shortcuts of a cell act only when the cell itself has the focus (D56).

const meta: Meta = {
  title: 'Miscellaneous/Control Keys',
};

export default meta;

type Person = { firstName: string; lastName: string };

const data: Person[] = [
  { firstName: 'Mason', lastName: 'Lee' },
  { firstName: 'Lily', lastName: 'Park' },
  { firstName: 'Jackson', lastName: 'Diaz' },
  { firstName: 'Nora', lastName: 'Kim' },
];

const columns: ST_ColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First Name', icon: UserIcon },
  { accessorKey: 'lastName', header: 'Last Name', icon: UserIcon },
];

const body = within(document.body);

/** Trusted key presses in the Vitest run; Storybook itself has only `userEvent`. */
const trustedKeyboard = () =>
  (
    globalThis as {
      stBrowserUserEvent?: { keyboard: (text: string) => Promise<void> };
    }
  ).stBrowserUserEvent;

const press = async (element: HTMLElement, keys: string) => {
  element.focus();
  expect(document.activeElement).toBe(element);
  await (trustedKeyboard() ?? userEvent).keyboard(keys);
};

const waitForRows = (canvasElement: HTMLElement) =>
  within(canvasElement).findByText('Mason');

/** The body cells of a column by its id, the pinned rows included. */
const bodyCells = (canvasElement: HTMLElement, columnId: string) => [
  ...canvasElement.querySelectorAll<HTMLElement>(
    `tbody td[data-flip-column="${columnId}"]`,
  ),
];

const rowOf = (canvasElement: HTMLElement, firstName: string) =>
  bodyCells(canvasElement, 'firstName')
    .find((cell) => cell.textContent === firstName)!
    .closest('tr')!;

const cellOf = (
  canvasElement: HTMLElement,
  firstName: string,
  columnId: string,
) =>
  rowOf(canvasElement, firstName).querySelector<HTMLElement>(
    `td[data-flip-column="${columnId}"]`,
  )!;

const headCell = (canvasElement: HTMLElement, columnId: string) =>
  canvasElement.querySelector<HTMLElement>(
    `th[data-flip-column="${columnId}"]`,
  )!;

/** The first names in the order of the page, a pinned row with a star. */
const rowOrder = (canvasElement: HTMLElement) =>
  bodyCells(canvasElement, 'firstName').map(
    (cell) =>
      `${cell.textContent}${cell.closest('tr')!.hasAttribute('data-pinned') ? '*' : ''}`,
  );

const checkboxOf = (canvasElement: HTMLElement, firstName: string) =>
  within(rowOf(canvasElement, firstName)).getByRole('checkbox');

const checkedRows = (canvasElement: HTMLElement) =>
  data
    .map(({ firstName }) => firstName)
    .filter((firstName) => {
      const checkbox = checkboxOf(canvasElement, firstName);
      return checkbox instanceof HTMLInputElement
        ? checkbox.checked
        : checkbox.getAttribute('aria-checked') === 'true';
    });

const openPanels = (canvasElement: HTMLElement) =>
  within(canvasElement)
    .queryAllByText(/^Full name:/)
    .map((panel) => panel.textContent);

const expectNotSorted = (canvasElement: HTMLElement) =>
  expect(canvasElement.querySelectorAll('th[data-sort]')).toHaveLength(0);

/** Mounts the story again (.storybook/preview.tsx), which also drops an open menu. */
const remountStory = () => {
  const remount = (globalThis as { __stRemountStory?: () => Promise<void> })
    .__stRemountStory;
  if (!remount) throw new Error('__stRemountStory is not set (preview.tsx)');
  return remount();
};

export const PinToTopButton = {
  render: () => (
    <ShadcnTable
      columns={columns}
      data={data}
      enableRowPinning
      rowPinningDisplayMode="top-and-bottom"
    />
  ),
  play: async ({ canvasElement }: StoryContext) => {
    await waitForRows(canvasElement);
    // By place, not by name: the button that pins to the top is the first.
    const pinToTop = (firstName: string) =>
      within(cellOf(canvasElement, firstName, 'st-row-pin')).getAllByRole(
        'button',
      )[0]!;
    await press(pinToTop('Lily'), '{Enter}');
    await waitFor(() =>
      expect(rowOrder(canvasElement)).toEqual([
        'Lily*',
        'Mason',
        'Jackson',
        'Nora',
      ]),
    );
    await press(pinToTop('Jackson'), ' ');
    await waitFor(() =>
      expect(rowOrder(canvasElement)).toEqual([
        'Lily*',
        'Jackson*',
        'Mason',
        'Nora',
      ]),
    );
  },
};

const columnMenuPlay =
  (getOpener: (head: HTMLElement) => HTMLElement) =>
  async ({ canvasElement, step }: StoryContext) => {
    const openWith = async (key: string) => {
      await waitForRows(canvasElement);
      await press(getOpener(headCell(canvasElement, 'firstName')), key);
      await body.findByRole('menu');
      expectNotSorted(canvasElement);
    };
    await step('Enter', () => openWith('{Enter}'));
    await remountStory();
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull());
    await step('Space', () => openWith(' '));
  };

export const ColumnActionsButton = {
  render: () => <ShadcnTable columns={columns} data={data} />,
  play: columnMenuPlay((head) =>
    within(head).getByRole('button', { name: 'Column Actions' }),
  ),
};

export const HeaderNameButton = {
  render: () => <ShadcnTable columns={columns} data={data} />,
  play: columnMenuPlay((head) =>
    within(head).getByRole('button', { name: / column menu$/ }),
  ),
};

const RowCheckboxTable = () => {
  const [changes, setChanges] = useState<boolean[]>([]);
  const onChange = (checked: boolean) =>
    setChanges((previous) => [...previous, checked]);
  return (
    <>
      <p>Changes: {changes.join(', ')}</p>
      <ShadcnTable
        columns={columns}
        data={data}
        enableRowSelection
        stSelectCheckboxProps={
          (ST_BASE === 'aria'
            ? { onChange }
            : { onCheckedChange: onChange }) as object
        }
      />
    </>
  );
};

export const RowCheckbox = {
  render: () => <RowCheckboxTable />,
  play: async ({ canvasElement }: StoryContext) => {
    const changes = () =>
      within(canvasElement).getByText(/^Changes:/).textContent;
    await waitForRows(canvasElement);
    await press(checkboxOf(canvasElement, 'Lily'), ' ');
    await waitFor(() => expect(checkedRows(canvasElement)).toEqual(['Lily']));
    await waitFor(() => expect(changes()).toBe('Changes: true'));
    await press(checkboxOf(canvasElement, 'Lily'), ' ');
    await waitFor(() => expect(checkedRows(canvasElement)).toEqual([]));
    await waitFor(() => expect(changes()).toBe('Changes: true, false'));
  },
};

/** Shift with Space as Firefox sends it: the click after the key has no Shift. */
const pressShiftSpaceInFirefox = (checkbox: HTMLElement) => {
  checkbox.focus();
  const options = { bubbles: true, cancelable: true };
  const key = { ...options, code: 'Space', key: ' ', shiftKey: true };
  checkbox.dispatchEvent(new KeyboardEvent('keydown', key));
  checkbox.dispatchEvent(new KeyboardEvent('keyup', key));
  // Base UI makes the click itself, from the key.
  if (ST_BASE !== 'base')
    checkbox.dispatchEvent(new MouseEvent('click', options));
};

export const RowCheckboxRange = {
  render: () => (
    <ShadcnTable columns={columns} data={data} enableRowSelection />
  ),
  play: async ({ canvasElement, step }: StoryContext) => {
    const selectRange = async (
      pressShiftSpace: (checkbox: HTMLElement) => unknown,
    ) => {
      await waitForRows(canvasElement);
      await press(checkboxOf(canvasElement, 'Mason'), ' ');
      await waitFor(() =>
        expect(checkedRows(canvasElement)).toEqual(['Mason']),
      );
      await pressShiftSpace(checkboxOf(canvasElement, 'Jackson'));
      await waitFor(() =>
        expect(checkedRows(canvasElement)).toEqual([
          'Mason',
          'Lily',
          'Jackson',
        ]),
      );
    };
    await step('The keys of this browser', () =>
      selectRange((checkbox) => press(checkbox, '{Shift>} {/Shift}')),
    );
    await remountStory();
    await step('The events of Firefox', () =>
      selectRange(pressShiftSpaceInFirefox),
    );
  },
};

export const SelectAllCheckbox = {
  render: () => (
    <ShadcnTable columns={columns} data={data} enableRowSelection />
  ),
  play: async ({ canvasElement }: StoryContext) => {
    await waitForRows(canvasElement);
    const selectAll = () =>
      within(headCell(canvasElement, 'st-row-select')).getByRole('checkbox');
    await press(selectAll(), ' ');
    await waitFor(() =>
      expect(checkedRows(canvasElement)).toHaveLength(data.length),
    );
    await press(selectAll(), ' ');
    await waitFor(() => expect(checkedRows(canvasElement)).toEqual([]));
  },
};

export const ExpandButton = {
  render: () => (
    <ShadcnTable
      columns={columns}
      data={data}
      renderDetailPanel={({ row }) => (
        <p>
          Full name: {row.original.firstName} {row.original.lastName}
        </p>
      )}
      // The button toggles its row before this onClick, which closes the others.
      stExpandButtonProps={({ row, table }) => ({
        onClick: () =>
          table.setExpanded((expanded) =>
            expanded !== true && expanded[row.id] ? { [row.id]: true } : {},
          ),
      })}
    />
  ),
  play: async ({ canvasElement }: StoryContext) => {
    await waitForRows(canvasElement);
    const expandButton = (firstName: string) =>
      within(cellOf(canvasElement, firstName, 'st-row-expand')).getByRole(
        'button',
      );
    await press(expandButton('Mason'), '{Enter}');
    await waitFor(() =>
      expect(openPanels(canvasElement)).toEqual(['Full name: Mason Lee']),
    );
    await press(expandButton('Lily'), '{Enter}');
    await waitFor(() =>
      expect(openPanels(canvasElement)).toEqual(['Full name: Lily Park']),
    );
    await press(expandButton('Jackson'), ' ');
    await waitFor(() =>
      expect(openPanels(canvasElement)).toEqual(['Full name: Jackson Diaz']),
    );
  },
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

export const FocusedCell = {
  render: () => (
    <ShadcnTable
      columns={columns}
      data={data}
      enableRowPinning
      enableRowSelection
      renderDetailPanel={({ row }) => (
        <p>
          Full name: {row.original.firstName} {row.original.lastName}
        </p>
      )}
      rowPinningDisplayMode="top-and-bottom"
    />
  ),
  play: async ({ canvasElement, step }: StoryContext) => {
    await waitForRows(canvasElement);

    await step('Select cell', async () => {
      const cell = () => cellOf(canvasElement, 'Lily', 'st-row-select');
      await press(cell(), '{Enter}');
      await waitFor(() => expect(checkedRows(canvasElement)).toEqual(['Lily']));
      await press(cell(), ' ');
      await waitFor(() => expect(checkedRows(canvasElement)).toEqual([]));
    });

    await step('Select all head cell', async () => {
      const cell = () => headCell(canvasElement, 'st-row-select');
      await press(cell(), '{Enter}');
      await waitFor(() =>
        expect(checkedRows(canvasElement)).toHaveLength(data.length),
      );
      await press(cell(), ' ');
      await waitFor(() => expect(checkedRows(canvasElement)).toEqual([]));
    });

    await step('Expand cell', async () => {
      const cell = () => cellOf(canvasElement, 'Lily', 'st-row-expand');
      await press(cell(), '{Enter}');
      await waitFor(() =>
        expect(openPanels(canvasElement)).toEqual(['Full name: Lily Park']),
      );
      await press(cell(), ' ');
      await waitFor(() => expect(openPanels(canvasElement)).toEqual([]));
    });

    await step('Expand all head cell', async () => {
      const cell = () => headCell(canvasElement, 'st-row-expand');
      await press(cell(), '{Enter}');
      await waitFor(() =>
        expect(openPanels(canvasElement)).toHaveLength(data.length),
      );
      await press(cell(), ' ');
      await waitFor(() => expect(openPanels(canvasElement)).toEqual([]));
    });

    await step('Pin cell', async () => {
      const cell = () => cellOf(canvasElement, 'Lily', 'st-row-pin');
      await press(cell(), '{Enter}');
      await waitFor(() =>
        expect(rowOrder(canvasElement)).toEqual([
          'Mason',
          'Jackson',
          'Nora',
          'Lily*',
        ]),
      );
      await press(cell(), ' ');
      await waitFor(() =>
        expect(rowOrder(canvasElement)).toEqual([
          'Mason',
          'Lily',
          'Jackson',
          'Nora',
        ]),
      );
    });

    await step('Sortable head cell', async () => {
      const cell = () => headCell(canvasElement, 'firstName');
      await press(cell(), '{Enter}');
      await waitFor(() => expect(cell()).toHaveAttribute('data-sort', 'asc'));
      await press(cell(), ' ');
      await waitFor(() => expect(cell()).toHaveAttribute('data-sort', 'desc'));
      await press(cell(), '{Enter}');
      await waitFor(() => expectNotSorted(canvasElement));
    });

    await step('Ctrl or Cmd with Enter on a head cell', () =>
      withMacPlatform(async () => {
        const cell = headCell(canvasElement, 'lastName');
        const onClick = fn();
        within(cell)
          .getByRole('button', { name: 'Column Actions' })
          .addEventListener('click', onClick);
        await press(cell, '{Meta>}{Enter}{/Meta}');
        // On React Aria the button takes the focus, and `userEvent` clicks it again.
        if (ST_BASE === 'aria' && !trustedKeyboard())
          expect(onClick).toHaveBeenCalled();
        else expect(onClick).toHaveBeenCalledTimes(1);
        // Radix UI opens its menu on a pointer or a key, not on this click.
        if (ST_BASE !== 'radix') await body.findByRole('menu');
        expectNotSorted(canvasElement);
      }),
    );
  },
};
