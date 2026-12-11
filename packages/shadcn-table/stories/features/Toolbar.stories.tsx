import {
  CakeIcon,
  MapPinIcon,
  PhoneIcon,
  SquarePlus,
  Trash2,
  UserIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  type ST_ColumnDef,
  ST_ToggleFullScreenButton,
  ST_Tooltip,
  ShadcnTable,
} from '@/components/ui/shadcn-table';
import { faker } from '@faker-js/faker';
import { type Meta, type StoryContext } from '@storybook/react-vite';
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';
import { ST_BASE } from '../../.storybook/themes';

const meta: Meta = {
  title: 'Features/Toolbar',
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
    accessorKey: 'age',
    header: 'Age',
    icon: CakeIcon,
  },
  {
    accessorKey: 'address',
    header: 'Address',
    icon: MapPinIcon,
  },
  {
    accessorKey: 'phoneNumber',
    header: 'Phone Number',
    icon: PhoneIcon,
  },
];

// The React Aria button takes `isDisabled`; Radix and Base UI take `disabled`.
const disabledProps = (disabled: boolean) =>
  ST_BASE === 'aria' ? { isDisabled: disabled } : { disabled };

const data = [...Array(5)].map(() => ({
  address: faker.location.streetAddress(),
  age: faker.number.int(80),
  firstName: faker.person.firstName(),
  lastName: faker.person.lastName(),
  phoneNumber: faker.phone.number(),
}));

export const ToolbarEnabledDefault = {
  render: () => (
    <ShadcnTable columns={columns} data={data} enableRowSelection />
  ),
  play: (context: StoryContext) => internalButtonsOrder(context),
};

export const TopToolbarHidden = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableRowSelection
    enableTopToolbar={false}
  />
);

export const BottomToolbarHidden = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableBottomToolbar={false}
    enableRowSelection
  />
);

export const NoToolbars = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableBottomToolbar={false}
    enableRowSelection
    enableTopToolbar={false}
  />
);

export const HideToolbarInternalActions = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableRowSelection
    enableToolbarInternalActions={false}
  />
);

export const CustomToolbarInternalActions = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableGrouping
    enableRowSelection
    renderToolbarInternalActions={() => {
      return (
        <>
          <ST_ToggleFullScreenButton />
        </>
      );
    }}
  />
);

export const TableTitle = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableRowSelection
    renderTopToolbarCustomActions={() => {
      return <h4 className="text-3xl font-normal">Table Title</h4>;
    }}
  />
);

export const CustomTopToolbarActions = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableRowSelection
    renderTopToolbarCustomActions={() => {
      const handleCreateNewUser = () => {
        prompt('Create new user modal');
      };

      return (
        <div>
          <ST_Tooltip title="Create New User">
            <Button onClick={handleCreateNewUser} size="icon" variant="ghost">
              <SquarePlus />
            </Button>
          </ST_Tooltip>
        </div>
      );
    }}
  />
);

export const CustomBottomToolbarActions = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableRowSelection
    renderBottomToolbarCustomActions={() => {
      const handleCreateNewUser = () => {
        prompt('Create new user modal');
      };

      return (
        <div>
          <ST_Tooltip title="Create New User">
            <Button onClick={handleCreateNewUser} size="icon" variant="ghost">
              <SquarePlus />
            </Button>
          </ST_Tooltip>
        </div>
      );
    }}
  />
);

export const CustomTopToolbarSelectionActions = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableRowSelection
    renderTopToolbarCustomActions={({ table }) => {
      const handleDeactivate = () => {
        table.getSelectedRowModel().flatRows.map((row) => {
          alert('deactivating ' + row.original.firstName);
        });
      };

      const handleActivate = () => {
        table.getSelectedRowModel().flatRows.map((row) => {
          alert('activating ' + row.original.firstName);
        });
      };

      const handleContact = () => {
        table.getSelectedRowModel().flatRows.map((row) => {
          alert('contact ' + row.original.firstName);
        });
      };

      return (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button
            {...disabledProps(
              table.getSelectedRowModel().flatRows.length === 0,
            )}
            onClick={handleDeactivate}
            variant="destructive"
          >
            Deactivate
          </Button>
          <Button
            className="bg-green-600 text-white hover:bg-green-700"
            {...disabledProps(
              table.getSelectedRowModel().flatRows.length === 0,
            )}
            onClick={handleActivate}
          >
            Activate
          </Button>
          <Button
            className="bg-sky-600 text-white hover:bg-sky-700"
            {...disabledProps(
              table.getSelectedRowModel().flatRows.length === 0,
            )}
            onClick={handleContact}
          >
            Contact
          </Button>
        </div>
      );
    }}
  />
);

export const CustomBottomToolbarSelectionActions = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableRowSelection
    renderBottomToolbarCustomActions={({ table }) => {
      const handleDeactivate = () => {
        table.getSelectedRowModel().flatRows.map((row) => {
          alert('deactivating ' + row.original.firstName);
        });
      };

      const handleActivate = () => {
        table.getSelectedRowModel().flatRows.map((row) => {
          alert('activating ' + row.original.firstName);
        });
      };

      const handleContact = () => {
        table.getSelectedRowModel().flatRows.map((row) => {
          alert('contact ' + row.original.firstName);
        });
      };

      return (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button
            {...disabledProps(
              table.getSelectedRowModel().flatRows.length === 0,
            )}
            onClick={handleDeactivate}
            variant="destructive"
          >
            Deactivate
          </Button>
          <Button
            className="bg-green-600 text-white hover:bg-green-700"
            {...disabledProps(
              table.getSelectedRowModel().flatRows.length === 0,
            )}
            onClick={handleActivate}
          >
            Activate
          </Button>
          <Button
            className="bg-sky-600 text-white hover:bg-sky-700"
            {...disabledProps(
              table.getSelectedRowModel().flatRows.length === 0,
            )}
            onClick={handleContact}
          >
            Contact
          </Button>
        </div>
      );
    }}
  />
);

export const ToolbarAlertBannerBottom = {
  render: () => (
    <ShadcnTable
      columns={columns}
      data={data}
      enableRowSelection
      positionToolbarAlertBanner="bottom"
      renderTopToolbarCustomActions={({ table }) => {
        const handleCreateNewUser = () => {
          prompt('Create new user modal');
        };
        const handleRemoveUsers = () => {
          confirm('Are you sure you want to remove the selected users?');
        };

        return (
          <div>
            <ST_Tooltip title="Create New User">
              <Button onClick={handleCreateNewUser} size="icon" variant="ghost">
                <SquarePlus />
              </Button>
            </ST_Tooltip>
            <ST_Tooltip title="Remove Users">
              <span>
                <Button
                  {...disabledProps(
                    table.getSelectedRowModel().flatRows.length === 0,
                  )}
                  onClick={handleRemoveUsers}
                  size="icon"
                  variant="ghost"
                >
                  <Trash2 />
                </Button>
              </span>
            </ST_Tooltip>
          </div>
        );
      }}
    />
  ),
  play: (context: StoryContext) => bottomToolbarAlertBanner(context),
};

export const ToolbarAlertBannerBottomWithActionsAlsoBottom = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    enableRowSelection
    positionToolbarAlertBanner="bottom"
    renderBottomToolbarCustomActions={({ table }) => {
      const handleCreateNewUser = () => {
        prompt('Create new user modal');
      };
      const handleRemoveUsers = () => {
        confirm('Are you sure you want to remove the selected users?');
      };

      return (
        <div>
          <ST_Tooltip title="Create New User">
            <Button onClick={handleCreateNewUser} size="icon" variant="ghost">
              <SquarePlus />
            </Button>
          </ST_Tooltip>
          <ST_Tooltip title="Remove Users">
            <span>
              <Button
                {...disabledProps(
                  table.getSelectedRowModel().flatRows.length === 0,
                )}
                onClick={handleRemoveUsers}
                size="icon"
                variant="ghost"
              >
                <Trash2 />
              </Button>
            </span>
          </ST_Tooltip>
        </div>
      );
    }}
  />
);

export const renderCustomTopToolbar = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    renderTopToolbar={() => <div className="p-8">Custom Top Toolbar</div>}
  />
);

export const renderCustomBottomToolbar = () => (
  <ShadcnTable
    columns={columns}
    data={data}
    renderBottomToolbar={() => <div className="p-8">Custom Bottom Toolbar</div>}
  />
);

/** The internal button group, found from its full screen toggle. */
const internalButtonsGroup = (button: HTMLElement) => {
  let group = button.parentElement;
  while (group && !group.classList.contains('z-3')) group = group.parentElement;
  if (!group) throw new Error('internal buttons group not found');
  return group;
};

/** Whether the button, or its wrapper inside the group, runs a mount animation. */
const animatesIn = (button: HTMLElement, group: HTMLElement) => {
  for (
    let element: HTMLElement | null = button;
    element && element !== group;
    element = element.parentElement
  ) {
    const style = getComputedStyle(element);
    if (
      style.display !== 'contents' &&
      (element.getAnimations().length > 0 || style.animationName !== 'none')
    ) {
      return true;
    }
  }
  return false;
};

// Every internal toolbar button fades and zooms in on mount, as the pinned
// view items do, so the toolbar appears as one (F40).
export const InternalButtonsAnimateIn = {
  render: () => <ShadcnTable columns={columns} data={data} enableSortPopover />,
  play: async ({ canvasElement }: StoryContext) => {
    const fullScreen = await within(canvasElement).findByRole('button', {
      name: /full screen/i,
    });
    const group = internalButtonsGroup(fullScreen);
    const buttons = [...group.querySelectorAll<HTMLElement>('button')];
    expect(buttons.length).toBeGreaterThan(3);
    for (const button of buttons) {
      expect(
        animatesIn(button, group),
        button.getAttribute('aria-label') ?? button.textContent ?? '',
      ).toBe(true);
    }
    // D70: each group child fades in from 0 opacity, as the pinned view
    // items do.
    for (const child of [...group.children] as HTMLElement[]) {
      expect(
        getComputedStyle(child).getPropertyValue('--tw-enter-opacity').trim(),
        child.getAttribute('aria-label') ?? child.textContent ?? '',
      ).toBe('0');
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
    await waitFor(() => {
      for (const button of buttons) {
        for (
          let element: HTMLElement | null = button;
          element && element !== group;
          element = element.parentElement
        ) {
          expect(getComputedStyle(element).opacity).toBe('1');
        }
      }
    });
  },
};

/**
 * The built-in buttons sit in one group in the D8 order: search toggle,
 * filter picker, sort, the pinned view items, full screen, view settings.
 */
const internalButtonsOrder = async ({ canvasElement }: StoryContext) => {
  const fullScreen = await within(canvasElement).findByRole('button', {
    name: /full screen/i,
  });
  const labels = [
    ...internalButtonsGroup(fullScreen).querySelectorAll('button'),
  ].map((button) => button.getAttribute('aria-label'));
  expect(labels).toEqual([
    'Show/Hide search',
    'Filter',
    'Sort',
    'Show/Hide columns',
    'Toggle density',
    'Toggle full screen',
    'View settings',
  ]);
};

/**
 * Custom actions render in their toolbar: the top one before the internal
 * button group, the bottom one below the table; a click runs the handler,
 * before and after a row is selected.
 */
export const CustomActionsRender = {
  render: () => (
    <>
      <CustomTopToolbarActions />
      <CustomBottomToolbarActions />
    </>
  ),
  play: async ({ canvasElement }: StoryContext) => {
    const prompt = spyOn(window, 'prompt').mockReturnValue(null);
    try {
      const canvas = within(canvasElement);
      await canvas.findAllByRole('table');
      const [topTable, bottomTable] = canvas.getAllByRole('table');
      const top = canvasElement.querySelectorAll<HTMLElement>(
        'button:has(.lucide-square-plus)',
      )[0]!;
      const bottom = canvasElement.querySelectorAll<HTMLElement>(
        'button:has(.lucide-square-plus)',
      )[1]!;
      const [fullScreen] = canvas.getAllByRole('button', {
        name: /full screen/i,
      });
      expect(
        top.compareDocumentPosition(fullScreen!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(top.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        topTable!.getBoundingClientRect().top,
      );
      expect(bottom.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        bottomTable!.getBoundingClientRect().bottom,
      );
      await userEvent.click(top);
      expect(prompt).toHaveBeenCalledWith('Create new user modal');
      // Selecting a row re-renders the subscribed actions in place (F43).
      await userEvent.click(
        canvas.getAllByRole('checkbox', { name: 'Toggle select row' })[0]!,
      );
      await canvas.findByText(`1 of ${data.length} row(s) selected`);
      const after = canvasElement.querySelectorAll<HTMLElement>(
        'button:has(.lucide-square-plus)',
      );
      expect(after).toHaveLength(2);
      expect(after[0]).toBeEnabled();
      await userEvent.click(after[0]!);
      expect(prompt).toHaveBeenCalledTimes(2);
    } finally {
      prompt.mockRestore();
    }
  },
};

/**
 * Custom actions that read the row selection follow it: the top and bottom
 * actions are disabled until a row of their table is selected, then enabled,
 * while the selection banner shows the same count (F43).
 */
export const CustomActionsFollowSelection = {
  render: () => (
    <>
      <CustomTopToolbarSelectionActions />
      <CustomBottomToolbarSelectionActions />
    </>
  ),
  play: async ({ canvasElement }: StoryContext) => {
    const canvas = within(canvasElement);
    await canvas.findAllByRole('table');
    const actions = (index: number) =>
      ['Deactivate', 'Activate', 'Contact'].map(
        (name) => canvas.getAllByRole('button', { name })[index]!,
      );
    const checkboxes = () =>
      canvas.getAllByRole('checkbox', { name: 'Toggle select row' });
    for (const button of [...actions(0), ...actions(1)]) {
      expect(button).toBeDisabled();
    }
    expect(canvas.queryByText(/row\(s\) selected/)).toBeNull();

    await userEvent.click(checkboxes()[0]!);
    await canvas.findByText(`1 of ${data.length} row(s) selected`);
    await waitFor(() => {
      for (const button of actions(0)) expect(button).toBeEnabled();
    });
    for (const button of actions(1)) expect(button).toBeDisabled();

    await userEvent.click(checkboxes()[data.length + 1]!);
    await waitFor(() =>
      expect(
        canvas.getAllByText(`1 of ${data.length} row(s) selected`),
      ).toHaveLength(2),
    );
    await waitFor(() => {
      for (const button of actions(1)) expect(button).toBeEnabled();
    });

    await userEvent.click(checkboxes()[0]!);
    await waitFor(() => {
      for (const button of actions(0)) expect(button).toBeDisabled();
    });
  },
};

/** The top toolbar and its row of buttons, found from the full screen toggle. */
const topToolbarParts = async (canvasElement: HTMLElement) => {
  const fullScreen = await within(canvasElement).findByRole('button', {
    name: /full screen/i,
  });
  let row = internalButtonsGroup(fullScreen).parentElement;
  while (row && !row.classList.contains('justify-between')) {
    row = row.parentElement;
  }
  if (!row?.parentElement) throw new Error('top toolbar row not found');
  return { row, toolbar: row.parentElement };
};

/** Waits until no animation runs in the element and its height holds. */
const settled = (element: HTMLElement) =>
  waitFor(
    async () => {
      const running = () =>
        element
          .getAnimations({ subtree: true })
          .filter((animation) => animation.playState === 'running');
      expect(running()).toHaveLength(0);
      const height = element.getBoundingClientRect().height;
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(running()).toHaveLength(0);
      expect(element.getBoundingClientRect().height).toBe(height);
    },
    { timeout: 3000 },
  );

/** The banner of the top toolbar and the toolbar child that holds it. */
const topBanner = (toolbar: HTMLElement) => {
  const alert = toolbar.querySelector<HTMLElement>('[data-slot="alert"]');
  if (!alert) return null;
  let bannerRow: HTMLElement = alert;
  while (bannerRow.parentElement && bannerRow.parentElement !== toolbar) {
    bannerRow = bannerRow.parentElement;
  }
  return { alert, bannerRow };
};

/**
 * On a window wider than 720 px the banner of the top toolbar is a row of its
 * own above the buttons, its content starts at its left edge, and the row
 * closes when the banner has nothing to show; the first selected row opens it
 * and moves the table down (D7).
 */
export const BannerRow = {
  render: () => (
    <ShadcnTable
      columns={columns}
      data={data}
      enableGrouping
      enableRowSelection
      initialState={{ grouping: ['lastName'] }}
    />
  ),
  play: async ({ canvasElement }: StoryContext) => {
    expect(window.innerWidth).toBeGreaterThan(720);
    const { row, toolbar } = await topToolbarParts(canvasElement);
    await within(toolbar).findByText(/grouped by/i);
    await settled(toolbar);

    // Grouped by one column: the banner ends above the row of the buttons.
    const grouped = topBanner(toolbar)!;
    expect(grouped.alert.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      row.getBoundingClientRect().top,
    );

    // The content starts at the left padding edge of the banner.
    const content = grouped.alert.firstElementChild as HTMLElement;
    const alertStyle = getComputedStyle(grouped.alert);
    const paddingEdge =
      grouped.alert.getBoundingClientRect().left +
      parseFloat(alertStyle.borderLeftWidth) +
      parseFloat(alertStyle.paddingLeft);
    expect(
      Math.abs(content.getBoundingClientRect().left - paddingEdge),
      'content left',
    ).toBeLessThanOrEqual(1);

    // The grouping removed: the banner row closes.
    await userEvent.click(
      within(grouped.alert).getByRole('button', { name: /last name/i }),
    );
    await waitFor(() =>
      expect(within(toolbar).queryByText(/grouped by/i)).toBeNull(),
    );
    await settled(toolbar);
    const closed = topBanner(toolbar);
    if (closed) {
      expect(closed.bannerRow.getBoundingClientRect().height).toBe(0);
    }
    expect(
      Math.abs(
        row.getBoundingClientRect().top - toolbar.getBoundingClientRect().top,
      ),
      'row at toolbar top',
    ).toBeLessThanOrEqual(1);
    const table = canvasElement.querySelector('table')!;
    const tableTop = table.getBoundingClientRect().top;

    // One row selected: the banner row opens with the count, above the
    // buttons, and the table moves down by its height.
    await userEvent.click(
      within(canvasElement).getAllByRole('checkbox', {
        name: 'Toggle select row',
      })[0]!,
    );
    await within(toolbar).findByText(`1 of ${data.length} row(s) selected`);
    await settled(toolbar);
    const selected = topBanner(toolbar)!;
    expect(selected.alert.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      row.getBoundingClientRect().top,
    );
    const bannerHeight = selected.bannerRow.getBoundingClientRect().height;
    expect(bannerHeight).toBeGreaterThan(0);
    expect(
      Math.abs(table.getBoundingClientRect().top - tableTop - bannerHeight),
      'table moved by banner height',
    ).toBeLessThanOrEqual(1);
  },
};

/**
 * With `positionToolbarAlertBanner="bottom"` the selection banner appears
 * below the table once a row is selected.
 */
const bottomToolbarAlertBanner = async ({ canvasElement }: StoryContext) => {
  const canvas = within(canvasElement);
  await canvas.findAllByRole('checkbox', { name: 'Toggle select row' });
  expect(canvas.queryByText(/row\(s\) selected/)).toBeNull();
  await userEvent.click(
    canvas.getAllByRole('checkbox', { name: 'Toggle select row' })[0]!,
  );
  const text = await canvas.findByText(`1 of ${data.length} row(s) selected`);
  const table = canvasElement.querySelector('table')!;
  expect(text.getBoundingClientRect().top).toBeGreaterThanOrEqual(
    table.getBoundingClientRect().bottom,
  );
};
