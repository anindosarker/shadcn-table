'use client';

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronDownIcon,
  BookOpenIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  MaximizeIcon,
  MinimizeIcon,
  SparklesIcon,
  TerminalIcon,
} from 'lucide-react';
import { usePathname } from 'fumadocs-core/framework';
import { useTreePath } from 'fumadocs-ui/contexts/tree';
import { Button } from '@/components/ui-radix/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui-radix/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui-radix/tooltip';
import { BaseSwitch, useBase } from '@/components/base-selector';
import { CodeExplorer, type ExplorerFile } from '@/components/code-explorer';
import { ExampleSwitcher } from '@/components/example-switcher';
import { IntentLink } from '@/components/dev-home/shared/intent-link';
import { useGuideExamples } from '@/components/guide-example-switch';
import { GitHubIcon } from '@/components/github-icon';
import { cn } from '@/lib/cn';
import { storybookExampleUrl } from '@/lib/storybook-map';
import { storybookUrl } from '@/components/mdx/storybook-link';
import type { Base } from '@/lib/install';
import {
  trackExampleCodeOpened,
  trackInstallCommandCopied,
  trackStorybookOpened,
} from '@/lib/analytics';

/** What differs per base: the base's sources, their GitHub folder and the commands. */
export interface ExampleVariantData {
  /** Source files for the code explorer, in tree order. */
  files: ExplorerFile[];
  /** Link to the base's example folder on GitHub. */
  githubUrl: string;
  /**
   * `shadcn add` command that installs the example into a project. A story
   * page has none (no registry item), so the menu leaves it out.
   */
  installCommand?: string;
  /**
   * Registry item `installCommand` adds, sent with its copy event. Defaults
   * to `example-<name>`; a story panel that shows a docs example's files
   * (components/story-example.tsx, `codeFrom`) names that example's item,
   * since its `name` is the story id.
   */
  installItem?: string;
  /**
   * Prompt for a coding agent: install, import, docs to read, verify. A story
   * page has none, so Copy prompt is left out.
   */
  prompt?: string;
}

interface Props {
  /** The live example (components/example-variant.tsx picks the base). */
  children: ReactNode;
  /** Example folder name, used as the panel's anchor id. */
  name: string;
  /** Sources and commands per base; the site-wide selector picks one. */
  variants: Record<Base, ExampleVariantData>;
  /**
   * The Storybook story the Storybook button opens, for a story page
   * (components/story-example.tsx); an example page's story comes from
   * lib/storybook-map.ts.
   */
  storyId?: string;
}

type Mode = 'preview' | 'code' | 'both';

const MODES: { label: string; value: Mode }[] = [
  { label: 'Preview', value: 'preview' },
  { label: 'Code', value: 'code' },
  { label: 'Both', value: 'both' },
];

/** The reader's last view mode, shared by every example panel. */
const STORAGE_KEY = 'st-example-mode';
const DEFAULT_MODE: Mode = 'preview';

const isMode = (value: unknown): value is Mode =>
  MODES.some((mode) => mode.value === value);

/* The stored mode as an external store: every panel on the page reads the
 * same value, and the server render (and first client render) use Preview.
 * 'split' was the old name for 'both'. */
const modeListeners = new Set<() => void>();

/** Fallback when storage is blocked, so a click still switches the view. */
let sessionMode: Mode | null = null;

const subscribeMode = (onChange: () => void) => {
  modeListeners.add(onChange);
  window.addEventListener('storage', onChange);
  return () => {
    modeListeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
};

const readMode = (): Mode => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'split') return 'both';
    return isMode(stored) ? stored : DEFAULT_MODE;
  } catch {
    // Storage may be blocked (private mode, disabled cookies); keep Preview.
    return DEFAULT_MODE;
  }
};

const writeMode = (next: Mode) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Not persisted; the panels still switch for this visit.
    sessionMode = next;
  }
  for (const listener of modeListeners) listener();
};

const getModeSnapshot = () => sessionMode ?? readMode();
const getModeServerSnapshot = () => DEFAULT_MODE;

type CopyTarget = 'install' | 'prompt';

/** How long a copy action reads "Copied" after a click. */
const COPIED_MS = 1500;

/**
 * Static playground panel around a live example: Preview, Code or Both
 * (the example, then its code below) view, a file tree code explorer, Copy
 * prompt, full screen. The table stays
 * mounted in every mode so its state survives switching views. On example
 * pages the header also carries the example switcher (the page combobox),
 * so the reader can move between examples without leaving the panel. Copy
 * prompt writes the agent prompt to the clipboard; the caret menu next to it
 * copies the install command or opens the example in GitHub; Storybook opens
 * the example's story in the selected base's Storybook. Code, prompt and command are those of the selected
 * base (the header switch), as is the live example.
 */
export const ExamplePlayground = ({
  children,
  name,
  variants,
  storyId,
}: Props) => {
  const base = useBase();
  const { files, githubUrl, installCommand, installItem, prompt } =
    variants[base];
  const mode = useSyncExternalStore(
    subscribeMode,
    getModeSnapshot,
    getModeServerSnapshot,
  );
  const [fullscreen, setFullscreen] = useState(false);
  // The tooltip is controlled, as in the table's own toolbar button, so it
  // closes on click instead of lingering over the changed layout.
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [copied, setCopied] = useState<CopyTarget | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();
  const path = useTreePath();
  // Inside a guide's <GuideExamples>: its example list and the one on show.
  const guide = useGuideExamples();
  // The id follows the mount's place, known on the server (D113): the
  // guide's Example section holds `guide-example-<name>`, an inline guide
  // example and an example or story page keep `example-<name>`, so a guide
  // that shows one example in both places repeats no id.
  const elementId = guide ? `guide-example-${name}` : `example-${name}`;
  const guidePage = guide?.pages[guide.index];
  const exampleSlug =
    /^\/docs\/examples\/([^/]+)$/.exec(pathname)?.[1] ??
    guidePage?.url.slice(guidePage.url.lastIndexOf('/') + 1);

  useEffect(
    () => () => {
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    },
    [],
  );

  const copy = async (target: CopyTarget, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard blocked (permissions, insecure context): nothing to show.
      return;
    }
    setCopied(target);
    if (copiedTimer.current) clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(null), COPIED_MS);
    if (target === 'install') {
      trackInstallCommandCopied({
        item: installItem ?? `example-${name}`,
        base,
        package_manager: 'pnpm',
        surface: 'example',
      });
    }
  };

  // Full screen: lock the page behind the panel and close on Escape. Radix
  // layers (popover, menu) handle Escape first and mark the event, so an open
  // popover closes without leaving full screen.
  useEffect(() => {
    if (!fullscreen) return;
    const previous = document.body.style.overflow;
    const root = document.documentElement;
    const previousGutter = root.style.scrollbarGutter;
    document.body.style.overflow = 'hidden';
    // global.css reserves a stable scrollbar gutter on <html>; drop it while
    // the page cannot scroll so the panel reaches the right edge.
    root.style.scrollbarGutter = 'auto';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        setFullscreen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      root.style.scrollbarGutter = previousGutter;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreen]);

  const changeMode = (next: Mode) => {
    if (next !== mode && next !== 'preview') {
      trackExampleCodeOpened({ example: name, base, mode: next });
    }
    writeMode(next);
  };

  const toggleFullscreen = () => {
    setTooltipOpen(false);
    setFullscreen((value) => !value);
  };

  const showCode = mode !== 'preview' && files.length > 0;

  // The selected base's Storybook at the example's story
  // (lib/storybook-map.ts); the button and the phone menu entry share it.
  const storybookHref = storyId
    ? `${storybookUrl[base]}?path=/story/${storyId}`
    : storybookExampleUrl(base, exampleSlug);
  const openStorybook = () =>
    trackStorybookOpened({ base, surface: 'example' });

  // Example pages get the section switcher. A guide's plain example panel
  // gets nothing (switching would navigate away from the guide); one inside
  // <GuideExamples> gets its example page's link, or with several examples
  // the switcher over that list, swapping the example in place.
  const section = path[0];
  const current = path[path.length - 1];
  let switcher: ReactNode = null;
  if (
    pathname.startsWith('/docs/examples/') &&
    section?.type === 'folder' &&
    current?.type === 'page'
  ) {
    switcher = <ExampleSwitcher section={section} current={current} />;
  } else if (guide && guidePage && guide.pages.length > 1) {
    switcher = (
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <ExampleSwitcher
          pages={guide.pages}
          current={guidePage}
          onSelect={(page) =>
            guide.select(guide.pages.findIndex((p) => p.url === page.url))
          }
        />
        <Button asChild variant="ghost" size="icon-sm">
          <IntentLink href={guidePage.url} aria-label="Open example page">
            <ArrowUpRightIcon />
          </IntentLink>
        </Button>
      </div>
    );
  } else if (guidePage) {
    switcher = (
      <div className="flex min-w-0 flex-1 items-center">
        <IntentLink
          href={guidePage.url}
          className="inline-flex min-w-0 items-center gap-1 text-sm font-medium text-fd-foreground underline-offset-4 hover:underline"
        >
          <span className="truncate">{guidePage.name}</span>
          <ArrowUpRightIcon className="size-3.5 shrink-0" />
        </IntentLink>
      </div>
    );
  }

  return (
    <div
      // Prefixed like the registry item so a guide heading whose slug is
      // the example name ("Customize Filter Modes") cannot share the id.
      id={elementId}
      // The example name whatever the id, so a check can find the mount
      // that holds the plain id `example-<name>`.
      data-example={name}
      data-mode={mode}
      data-fullscreen={fullscreen || undefined}
      className={cn(
        'docs-playground not-prose my-8 scroll-mt-24 overflow-hidden rounded-lg bg-fd-background',
        // Guide panels sit in the narrower column beside "On this page":
        // their toolbar keeps one row by container width (below).
        guide && '@container',
        fullscreen && 'fixed inset-0 z-50 my-0 flex flex-col rounded-none',
      )}
    >
      <header
        className={cn(
          'flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-1.5',
          // Guide panels: one row from 36rem, the example link or picker
          // takes the space left and truncates; below 48rem Storybook and
          // Copy prompt show their icons only. Example pages are unchanged.
          guide && '@xl:flex-nowrap',
          fullscreen && 'shrink-0',
        )}
      >
        {switcher}
        <div
          className={cn(
            'ml-auto flex flex-wrap items-center gap-2',
            guide && '@xl:shrink-0',
            // Phone (D156): row 2 spans the toolbar, More at its end.
            'max-sm:w-full',
          )}
        >
          <div
            role="group"
            aria-label="View mode"
            className="inline-flex h-8 items-center gap-0.5 rounded-md border bg-fd-secondary p-0.5"
          >
            {MODES.map((m) => (
              <Button
                key={m.value}
                type="button"
                variant="ghost"
                size="xs"
                aria-pressed={mode === m.value}
                onClick={() => changeMode(m.value)}
                className="rounded-[min(var(--radius-md),10px)] text-fd-muted-foreground aria-pressed:bg-fd-background aria-pressed:text-fd-foreground aria-pressed:shadow-sm"
              >
                {m.label}
              </Button>
            ))}
          </div>
          {/* dashed like the other groups on this row */}
          <BaseSwitch
            surface="example"
            className="border-dashed border-(--docs-dash)"
          />
          <div
            role="group"
            aria-label="Open example"
            className="st-page-actions inline-flex h-8 shrink-0 items-stretch overflow-hidden rounded-md border bg-fd-secondary max-sm:ml-auto [&>*]:h-full [&>*]:rounded-none [&>*]:border-0"
          >
            {/* On a phone Storybook, Copy prompt and full screen are entries
                of the More menu (D156). */}
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="px-2.5 max-sm:hidden"
            >
              <a
                href={storybookHref}
                target="_blank"
                rel="noreferrer"
                onClick={openStorybook}
              >
                <BookOpenIcon data-icon="inline-start" />
                <span className={cn(guide && '@max-3xl:sr-only')}>
                  Storybook
                </span>
              </a>
            </Button>
            {prompt !== undefined && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="px-2.5 max-sm:hidden"
                onClick={() => void copy('prompt', prompt)}
              >
                {copied === 'prompt' ? (
                  <CheckIcon data-icon="inline-start" />
                ) : (
                  <SparklesIcon data-icon="inline-start" />
                )}
                {/* Both labels share one cell so the button keeps its width
                  while it reads "Copied"; the hidden one is not announced. */}
                <span
                  className={cn(
                    'grid justify-items-start',
                    guide && '@max-3xl:sr-only',
                  )}
                >
                  <span
                    className={cn(
                      'col-start-1 row-start-1',
                      copied === 'prompt' && 'invisible',
                    )}
                  >
                    Copy prompt
                  </span>
                  <span
                    className={cn(
                      'col-start-1 row-start-1',
                      copied !== 'prompt' && 'invisible',
                    )}
                  >
                    Copied
                  </span>
                </span>
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="w-7 border-l max-sm:border-l-0"
                  aria-label="More actions"
                >
                  <ChevronDownIcon className="max-sm:hidden" />
                  <EllipsisIcon className="sm:hidden" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="docs-menu w-52">
                {/* Phone only (D156): the actions the row leaves out, each
                    calling what its button calls. */}
                <DropdownMenuItem asChild className="sm:hidden">
                  <a
                    href={storybookHref}
                    target="_blank"
                    rel="noreferrer"
                    onClick={openStorybook}
                  >
                    <BookOpenIcon />
                    Open in Storybook
                  </a>
                </DropdownMenuItem>
                {/* The copy entries keep the menu open so "Copied" shows. */}
                {prompt !== undefined && (
                  <DropdownMenuItem
                    className="sm:hidden"
                    onSelect={(event) => {
                      event.preventDefault();
                      void copy('prompt', prompt);
                    }}
                  >
                    {copied === 'prompt' ? <CheckIcon /> : <SparklesIcon />}
                    {copied === 'prompt' ? 'Copied' : 'Copy prompt'}
                  </DropdownMenuItem>
                )}
                {installCommand !== undefined && (
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault();
                      void copy('install', installCommand);
                    }}
                  >
                    {copied === 'install' ? <CheckIcon /> : <TerminalIcon />}
                    {copied === 'install' ? 'Copied' : 'Copy install command'}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  className="sm:hidden"
                  onSelect={toggleFullscreen}
                >
                  {fullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
                  {fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                </DropdownMenuItem>
                <DropdownMenuSeparator
                  className={cn(installCommand === undefined && 'sm:hidden')}
                />
                <DropdownMenuItem asChild>
                  <a href={githubUrl} target="_blank" rel="noreferrer">
                    <GitHubIcon />
                    Open in GitHub
                    <ExternalLinkIcon className="ml-auto text-fd-muted-foreground" />
                  </a>
                </DropdownMenuItem>
                <DropdownMenuItem disabled>
                  Open in StackBlitz
                  <span className="ml-auto text-xs text-fd-muted-foreground">
                    soon
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem disabled>
                  Open in CodeSandbox
                  <span className="ml-auto text-xs text-fd-muted-foreground">
                    soon
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {/* Same button as the table toolbar's ST_ToggleFullScreenButton. */}
          <Tooltip open={tooltipOpen}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Toggle full screen"
                aria-pressed={fullscreen}
                className="max-sm:hidden"
                onBlur={() => setTooltipOpen(false)}
                onClick={toggleFullscreen}
                onFocus={() => setTooltipOpen(true)}
                onMouseEnter={() => setTooltipOpen(true)}
                onMouseLeave={() => setTooltipOpen(false)}
              >
                {fullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
              </Button>
            </TooltipTrigger>
            {/* While the tooltip is open or still fading out its Radix layer
                claims Escape, so leave full screen from here as well. */}
            <TooltipContent
              side="bottom"
              onEscapeKeyDown={() => setFullscreen(false)}
            >
              Toggle full screen
            </TooltipContent>
          </Tooltip>
        </div>
      </header>
      {/* Both stacks the live example above its code, full width at every
          size. The example comes first in every mode so the table stays
          mounted (hidden in Code) and keeps its state across views. */}
      <div className={cn(fullscreen && 'min-h-0 flex-1 overflow-auto')}>
        <div
          data-slot="preview"
          className={cn('min-w-0 p-4', mode === 'code' && 'hidden')}
        >
          {children}
        </div>
        {showCode && (
          <div
            data-slot="code"
            className={cn(
              'min-w-0',
              mode === 'both' && '[border-top:var(--docs-rule)]',
            )}
          >
            <CodeExplorer files={files} example={name} base={base} />
          </div>
        )}
      </div>
    </div>
  );
};
