'use client';

import { createContext, use, useMemo } from 'react';
import { DocsLayout, type DocsLayoutProps } from 'fumadocs-ui/layouts/notebook';
import { FrameworkProvider, type Framework } from 'fumadocs-core/framework';
import {
  useParams,
  usePathname as useNextPathname,
  useRouter,
} from 'next/navigation';
import Image from 'next/image';
import { withMoreExamples } from '@/lib/more-examples';
import { resolveDocsPathname } from '@/lib/page-tree-utils';
import { IntentLink } from '@/components/dev-home/shared/intent-link';

const DocsPathname = createContext('');

function useDocsPathname() {
  return use(DocsPathname);
}

/**
 * fumadocs' DocsLayout with the "More examples" rows put back into the page
 * tree in the browser (lib/more-examples.ts): the server sends the folder
 * without them (lib/source.ts `sidebarTree`), so a story page's payload
 * stays small, while the sidebar, the breadcrumb and the page switchers see
 * the whole tree, on the server render as after hydration.
 *
 * Its FrameworkProvider gives fumadocs and the docs components
 * (`usePathname` of fumadocs-core/framework) the resolved pathname: an
 * address inside a section that has no page, such as `/docs/examples`,
 * reads as the section's first page, so the chrome never falls back to the
 * whole tree (v1.1.x D1). Its Link is IntentLink, so the sidebar, the
 * page footer, the links of the page text, the cards and the breadcrumb
 * load their page on intent (v1.1.x D11). The other values are those of
 * fumadocs' NextProvider; the browser address is left as it is.
 */
export function DocsTreeLayout({ tree, ...props }: DocsLayoutProps) {
  const full = useMemo(() => withMoreExamples(tree), [tree]);
  const nextPathname = useNextPathname();
  const pathname = useMemo(
    () => resolveDocsPathname(full, nextPathname),
    [full, nextPathname],
  );
  return (
    <DocsPathname value={pathname}>
      <FrameworkProvider
        usePathname={useDocsPathname}
        useRouter={useRouter}
        useParams={useParams}
        // NextProvider's Image, and the intent link (D11) for every fumadocs
        // link; fumadocs types them more loosely
        Link={IntentLink as Framework['Link']}
        Image={Image as Framework['Image']}
      >
        <DocsLayout {...props} tree={full} />
      </FrameworkProvider>
    </DocsPathname>
  );
}
