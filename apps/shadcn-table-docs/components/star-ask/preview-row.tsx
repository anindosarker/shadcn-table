'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { RotateCcwIcon, PlayIcon } from 'lucide-react';
import { DynamicCodeBlock } from 'fumadocs-ui/components/dynamic-codeblock';
import {
  FullSearchTrigger,
  SearchTrigger,
} from 'fumadocs-ui/layouts/shared/slots/search-trigger';
import { IntentLink } from '@/components/dev-home/shared/intent-link';
import { DiscordIcon } from '@/components/discord-icon';
import { CopyButton } from '@/components/mdx/copy-button';
import { InstallCommand } from '@/components/mdx/install-command';
import { Button } from '@/components/ui-radix/button';
import { DISCORD_URL, GITHUB_URL, LIBRARY_VERSION } from '@/lib/layout.shared';
import {
  StarAskRowContext,
  removeFlag,
  type StarAskRow,
} from '@/components/star-ask/shared';

type PreviewRowProps = {
  /** The section the variant is in, shown in its sticky heading. */
  section: string;
  /** The number of the variant in its section: `v1`, `v2`, ... */
  number: string;
  /** What the variant is or does. */
  title: string;
  /** The localStorage key of the variant, removed by Reset. */
  storageKey: string;
  count: number;
  /** The star button of the variant's header row. */
  button: ReactNode;
  /** The ask card of the variant, beside the docs piece. */
  card?: ReactNode;
  /** The card comes up by itself, a few seconds after the row is on the screen (D35). */
  auto?: boolean;
  /** More header actions after Discord, as on the live header. */
  actions?: ReactNode;
};

const USAGE_CODE = `const table = useShadcnTable({ columns, data });

return <ShadcnTable table={table} />;`;

/** Seconds an auto row waits once it is on the screen; it stands for the open of a page. */
const AUTO_DELAY_S = 3;

/**
 * One variant: its numbered heading with Replay and Reset, a header row made
 * of the site's header classes, and a docs piece whose copies reach the
 * variant through the row context.
 */
export function PreviewRow({
  section,
  number,
  title,
  storageKey,
  count,
  button,
  card,
  auto = false,
  actions,
}: PreviewRowProps) {
  const headingId = useId();
  const rowRef = useRef<HTMLElement>(null);
  const [header, setHeader] = useState<HTMLElement | null>(null);
  const [run, setRun] = useState(0);
  const [replays, setReplays] = useState(0);
  const [copies, setCopies] = useState(0);
  const [source, setSource] = useState<HTMLElement | null>(null);
  const [forced, setForced] = useState(false);

  const copied = (from: HTMLElement) => {
    setForced(false);
    setSource(from);
    setCopies((n) => n + 1);
  };

  // fumadocs has no copy callback; the only button inside a code block figure is its copy button.
  const onInstallClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    const copy = target.closest('figure button');
    if (copy instanceof HTMLElement) copied(copy);
  };

  const onCodeClick = (event: MouseEvent<HTMLDivElement>) => {
    const copy = (event.target as Element).closest('button');
    if (copy) copied(copy);
  };

  useEffect(() => {
    const node = rowRef.current;
    if (!auto || !node) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        timer = setTimeout(
          () => setCopies((n) => Math.max(n, 1)),
          AUTO_DELAY_S * 1000,
        );
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [auto, run]);

  const replay = () => {
    setReplays((n) => n + 1);
    setRun((n) => n + 1);
    if (card || auto) {
      setForced(true);
      setCopies((n) => n + 1);
    }
  };

  const reset = () => {
    removeFlag(storageKey);
    setCopies(0);
    setSource(null);
    setForced(false);
    setReplays(0);
    setRun((n) => n + 1);
  };

  const row: StarAskRow = {
    count,
    copies,
    source,
    replays,
    storageKey,
    forced,
    header,
  };

  return (
    <section
      ref={rowRef}
      aria-labelledby={headingId}
      className="flex flex-col gap-4 border-t border-dashed pb-8"
    >
      <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b bg-fd-background py-3">
        <h3 id={headingId} className="m-0 text-base font-semibold">
          <span className="font-normal text-fd-muted-foreground">
            {section} ·{' '}
          </span>
          <span className="font-mono text-(--docs-accent)">{number}</span>{' '}
          {title}
        </h3>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={replay}>
            <PlayIcon />
            Replay
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={reset}>
            <RotateCcwIcon />
            Reset
          </Button>
        </div>
      </div>
      <StarAskRowContext value={row}>
        <div className="rounded-xl border bg-fd-background">
          <div className="site-nav-row">
            <div className="flex min-w-0 items-center gap-2 overflow-hidden [grid-area:brand]">
              <IntentLink href="/" className="site-nav-brand">
                <span aria-hidden="true" className="site-nav-slash">
                  {'//'}
                </span>
                <span>shadcn-table</span>
              </IntentLink>
              <a
                href={`${GITHUB_URL}/releases`}
                className="shrink-0 font-mono text-xs text-fd-muted-foreground transition-colors hover:text-(--docs-accent) max-sm:hidden"
              >
                v{LIBRARY_VERSION}
              </a>
            </div>
            <div className="hidden min-w-0 justify-center [grid-area:search] lg:flex">
              <FullSearchTrigger hideIfDisabled className="site-nav-search" />
            </div>
            <div ref={setHeader} className="site-nav-actions">
              <SearchTrigger
                hideIfDisabled
                className="site-nav-icon site-nav-search-sm"
              />
              <div key={run} className="contents">
                {button}
              </div>
              <a
                href={DISCORD_URL}
                aria-label="Discord"
                target="_blank"
                rel="noreferrer"
                className="site-nav-icon max-sm:hidden!"
              >
                <DiscordIcon />
              </a>
              {actions}
            </div>
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-3 text-sm">
            <p className="m-0 text-fd-muted-foreground">
              Install the table with the shadcn CLI:
            </p>
            <div onClickCapture={onInstallClick}>
              <InstallCommand />
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="m-0 text-fd-muted-foreground">Then render it:</p>
              <div onClickCapture={onCodeClick}>
                <CopyButton text={USAGE_CODE} label="Copy code" />
              </div>
            </div>
            <DynamicCodeBlock
              lang="tsx"
              code={USAGE_CODE}
              codeblock={{ allowCopy: false, className: 'my-0' }}
            />
          </div>
          <div key={run} className="relative">
            {card}
          </div>
        </div>
      </StarAskRowContext>
    </section>
  );
}
