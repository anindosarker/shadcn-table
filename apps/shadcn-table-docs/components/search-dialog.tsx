'use client';

import * as React from 'react';
import type { SharedProps } from 'fumadocs-ui/contexts/search';

/** The prerendered index of app/search-index.json/route.ts. */
const SEARCH_INDEX_URL = '/search-index.json';

const subscribe = () => () => {};

const StaticSearchDialog = React.lazy(async () => {
  const [parts, { staticClient, useStaticSearch }, { useI18n }] =
    await Promise.all([
      import('fumadocs-ui/components/dialog/search'),
      import('fumadocs-core/search/client/orama-static'),
      import('fumadocs-ui/contexts/i18n'),
    ]);

  /**
   * fumadocs' default search dialog (search-default.js) with the static
   * client: it searches the index of /search-index.json, in the browser.
   */
  function StaticSearch(props: SharedProps) {
    const { locale } = useI18n();
    const search = useStaticSearch({ locale, from: SEARCH_INDEX_URL });
    const { open } = props;

    React.useEffect(() => {
      if (!open) return;
      // A blank query matches nothing: it only loads the index useStaticSearch reads.
      const client = staticClient({ locale, from: SEARCH_INDEX_URL });
      Promise.resolve(client.search(' ')).catch(() => {});
    }, [open, locale]);

    return (
      <parts.SearchDialog {...search} {...props}>
        <parts.SearchDialogOverlay />
        <parts.SearchDialogContent>
          <parts.SearchDialogHeader>
            <parts.SearchDialogIcon />
            <parts.SearchDialogInput />
            <parts.SearchDialogClose />
          </parts.SearchDialogHeader>
          <parts.SearchDialogList />
        </parts.SearchDialogContent>
        <parts.SearchDialogFooter />
      </parts.SearchDialog>
    );
  }

  return { default: StaticSearch };
});

/**
 * The search dialog, rendered only in the browser.
 *
 * Closed, the dialog still renders its backdrop and footer into the server
 * HTML, inside a Suspense boundary that hydrates after the rest of the page.
 * A modal Radix popup opened before that (the theme panel's Sheet, a menu)
 * marks those not-yet-hydrated elements `aria-hidden`, and their hydration
 * then fails on the extra attributes. Rendering nothing on the server and in
 * the hydration pass leaves no server HTML to change; the dialog mounts right
 * after, and the open state lives in fumadocs' SearchProvider, so a search
 * opened in between shows once it mounts.
 */
export function SearchDialog(props: SharedProps) {
  const inBrowser = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return inBrowser ? <StaticSearchDialog {...props} /> : null;
}
