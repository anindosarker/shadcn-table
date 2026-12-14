'use client';

import { IntentLink } from '@/components/dev-home/shared/intent-link';
import { Dune } from './dune';
import { GITHUB_URL } from '@/components/dev-home/v4/nav';
import { DISCORD_URL } from '@/lib/layout.shared';
import { FIRST_EXAMPLE_URL } from '@/lib/examples-entry.mjs';
import { useBase } from '@/components/base-selector';
import { storybookUrl } from '@/components/mdx/storybook-link';
import type { Base } from '@/lib/install';
import { trackOutboundClicked, trackStorybookOpened } from '@/lib/analytics';

const COLUMNS = [
  {
    head: 'Docs',
    links: [
      { label: 'Get Started', href: '/docs/getting-started/install' },
      { label: 'Examples', href: FIRST_EXAMPLE_URL },
      { label: 'Guides', href: '/docs/guides' },
      { label: 'API', href: '/docs/api' },
    ],
  },
  {
    head: 'Source',
    links: [
      {
        label: 'GitHub',
        href: GITHUB_URL,
        track: () =>
          trackOutboundClicked({ target: 'github', surface: 'footer' }),
      },
      {
        label: 'Discord',
        href: DISCORD_URL,
        track: () =>
          trackOutboundClicked({ target: 'discord', surface: 'footer' }),
      },
      { label: 'TanStack Table', href: 'https://tanstack.com/table' },
      { label: 'shadcn/ui', href: 'https://ui.shadcn.com' },
      {
        label: 'Storybook',
        href: storybookUrl,
        track: (base: Base) =>
          trackStorybookOpened({ base, surface: 'footer' }),
      },
    ],
  },
] as const;

/**
 * v4's ledge footer with the wordmark pointed at the homepage: a low dune off the
 * footer rule, then mono link columns beside the wordmark and licence line.
 */
export function Footer() {
  const base = useBase();
  return (
    <footer className="v4-footer">
      <Dune fps={6} className="v4-footer-dune" />
      <div className="v4-shell v4-footer-grid">
        <div className="v4-footer-brand">
          <IntentLink href="/" className="v4-wordmark">
            <span aria-hidden="true" className="v4-wordmark-slash">
              {'//'}
            </span>
            <span>shadcn-table</span>
          </IntentLink>
          <p>
            MIT licensed. Built on TanStack Table and shadcn/ui. Ported from
            Material React Table.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.head} aria-label={col.head} className="v4-footer-col">
            <h2>{col.head}</h2>
            <ul>
              {col.links.map((l) => {
                // the Storybook link carries one URL per base and opens the selected one
                const href = typeof l.href === 'string' ? l.href : l.href[base];
                return (
                  <li key={l.label}>
                    {href.startsWith('http') ? (
                      <a
                        href={href}
                        className="v4-footer-link"
                        onClick={'track' in l ? () => l.track(base) : undefined}
                      >
                        {l.label}
                      </a>
                    ) : (
                      <IntentLink href={href} className="v4-footer-link">
                        {l.label}
                      </IntentLink>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </div>
      <div className="v4-shell v4-footer-base">
        <span>MIT License</span>
      </div>
    </footer>
  );
}
