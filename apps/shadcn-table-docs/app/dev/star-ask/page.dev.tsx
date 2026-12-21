import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { IconLibraryProvider } from '@/components/icon-library-selector';
import { ThemeControls } from '@/components/theme-controls';
import { AskCardV1 } from '@/components/star-ask/ask-card/v1';
import { AskCardV2 } from '@/components/star-ask/ask-card/v2';
import { AskCardV3 } from '@/components/star-ask/ask-card/v3';
import { AskCardV4 } from '@/components/star-ask/ask-card/v4';
import { AskCardV5Button } from '@/components/star-ask/ask-card/v5';
import { AskCardV6 } from '@/components/star-ask/ask-card/v6';
import { AskCardV7 } from '@/components/star-ask/ask-card/v7';
import { AskCardV8 } from '@/components/star-ask/ask-card/v8';
import { AskCardV9 } from '@/components/star-ask/ask-card/v9';
import { AskCardV10Button } from '@/components/star-ask/ask-card/v10';
import {
  AskCardV11Actions,
  AskCardV11Button,
} from '@/components/star-ask/ask-card/v11';
import {
  AskCardV12,
  AskCardV12Button,
} from '@/components/star-ask/ask-card/v12';
import {
  AskCardV13,
  AskCardV13Actions,
  AskCardV13Button,
} from '@/components/star-ask/ask-card/v13';
import {
  AskCardV14,
  AskCardV14Actions,
  AskCardV14Button,
} from '@/components/star-ask/ask-card/v14';
import { HeaderButtonV1 } from '@/components/star-ask/header-button/v1';
import { HeaderButtonV2 } from '@/components/star-ask/header-button/v2';
import { HeaderButtonV3 } from '@/components/star-ask/header-button/v3';
import { HeaderButtonV4 } from '@/components/star-ask/header-button/v4';
import { HeaderButtonV5 } from '@/components/star-ask/header-button/v5';
import { HeaderButtonV6 } from '@/components/star-ask/header-button/v6';
import { PreviewRow } from '@/components/star-ask/preview-row';
import { getStarCount } from '@/lib/github-stars';

type Variant = {
  number: string;
  title: string;
  button: ReactNode;
  card?: ReactNode;
  /** The card comes up by itself, with no copy (D35). */
  auto?: boolean;
  /** More header actions after Discord. */
  actions?: ReactNode;
};

const HEADER_BUTTONS: Variant[] = [
  { number: 'v1', title: 'Today', button: <HeaderButtonV1 /> },
  { number: 'v2', title: 'Button with count', button: <HeaderButtonV2 /> },
  { number: 'v3', title: 'Count with hover', button: <HeaderButtonV3 /> },
  { number: 'v4', title: 'One look-at-me', button: <HeaderButtonV4 /> },
  {
    number: 'v5',
    title: 'GSAP: the star draws its outline, fills and throws sparks',
    button: <HeaderButtonV5 />,
  },
  {
    number: 'v6',
    title:
      'GSAP: the GitHub mark morphs into a star and back, the count rolls like a counter',
    button: <HeaderButtonV6 />,
  },
];

const ASK_CARDS: Variant[] = [
  {
    number: 'v1',
    title: 'Plain card',
    button: <HeaderButtonV2 />,
    card: <AskCardV1 />,
  },
  {
    number: 'v2',
    title: 'Card with star',
    button: <HeaderButtonV2 />,
    card: <AskCardV2 />,
  },
  {
    number: 'v3',
    title: 'GSAP: the card rises, the question writes in word by word',
    button: <HeaderButtonV2 />,
    card: <AskCardV3 />,
  },
  {
    number: 'v4',
    title: 'GSAP: a star flies from the copy button into the card',
    button: <HeaderButtonV2 />,
    card: <AskCardV4 />,
  },
  {
    number: 'v5',
    title: 'No card, the header button asks',
    button: <AskCardV5Button />,
  },
  {
    number: 'v6',
    title: 'Auto: plain card',
    button: <HeaderButtonV2 />,
    card: <AskCardV6 />,
    auto: true,
  },
  {
    number: 'v7',
    title: 'Auto: card with star',
    button: <HeaderButtonV2 />,
    card: <AskCardV7 />,
    auto: true,
  },
  {
    number: 'v8',
    title: 'Auto: GSAP words write in',
    button: <HeaderButtonV2 />,
    card: <AskCardV8 />,
    auto: true,
  },
  {
    number: 'v9',
    title: 'Auto: GSAP star flies into the card',
    button: <HeaderButtonV2 />,
    card: <AskCardV9 />,
    auto: true,
  },
  {
    number: 'v10',
    title: 'Auto: no card, the header button asks',
    button: <AskCardV10Button />,
    auto: true,
  },
  {
    number: 'v11',
    title: 'Auto: no word, the star morphs',
    button: <AskCardV11Button />,
    actions: <AskCardV11Actions />,
    auto: true,
  },
  {
    number: 'v12',
    title: 'Auto: the star flies down into the card',
    button: <AskCardV12Button />,
    card: <AskCardV12 />,
    auto: true,
  },
  {
    number: 'v13',
    title: 'Auto: v9 with no word, the star morphs, full header',
    button: <AskCardV13Button />,
    card: <AskCardV13 />,
    actions: <AskCardV13Actions />,
    auto: true,
  },
  {
    number: 'v14',
    title: 'Auto: morph first, then the star flies from the icon',
    button: <AskCardV14Button />,
    card: <AskCardV14 />,
    actions: <AskCardV14Actions />,
    auto: true,
  },
];

const SECTIONS = [
  { id: 'header-button', title: 'Header button', variants: HEADER_BUTTONS },
  { id: 'ask-card', title: 'Ask card', variants: ASK_CARDS },
];

export const metadata: Metadata = {
  title: 'Star ask preview',
  robots: { index: false, follow: false },
};

/** The variants of the star button and the ask card (D32), on `next dev` only. */
export default async function StarAskPreviewPage() {
  const count = await getStarCount();
  return (
    <IconLibraryProvider>
      <main className="flex w-full flex-col gap-10 px-4 py-10 md:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="m-0 text-2xl font-semibold">Star ask preview</h1>
            <p className="m-0 max-w-prose text-sm text-fd-muted-foreground">
              Dev server only. One variant in each row. Replay runs a variant
              again; Reset forgets that its card was closed. A copy in the docs
              piece of a row of &quot;Ask card&quot; v1 to v5 brings up the card
              of that row; v6 to v14 come up by themselves.
            </p>
          </div>
          <ThemeControls />
        </div>
        {SECTIONS.map((section) => (
          <section
            key={section.id}
            aria-labelledby={section.id}
            className="flex flex-col"
          >
            <h2 id={section.id} className="m-0 pb-4 text-xl font-semibold">
              {section.title}
            </h2>
            {section.variants.map((variant) => (
              <PreviewRow
                key={variant.number}
                section={section.title}
                number={variant.number}
                title={variant.title}
                storageKey={`star-ask:${section.id}:${variant.number}`}
                count={count}
                button={variant.button}
                card={variant.card}
                auto={variant.auto}
                actions={variant.actions}
              />
            ))}
          </section>
        ))}
      </main>
    </IconLibraryProvider>
  );
}
