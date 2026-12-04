'use client';

import { createContext, use, useMemo } from 'react';
import { DocsLayout, type DocsLayoutProps } from 'fumadocs-ui/layouts/notebook';
import { FrameworkProvider, type Framework } from 'fumadocs-core/framework';
import type * as PageTree from 'fumadocs-core/page-tree';
import {
  useParams,
  usePathname as useNextPathname,
  useRouter,
} from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { withMoreExamples } from '@/lib/more-examples';
import { resolveDocsPathname } from '@/lib/page-tree-utils';

const FullTree = createContext<PageTree.Root | null>(null);

/** The browser pathname, resolved on the docs tree (resolveDocsPathname). */
function useDocsPathname() {
  const pathname = useNextPathname();
  const tree = use(FullTree);
  return useMemo(
    () => (tree ? resolveDocsPathname(tree, pathname) : pathname),
    [tree, pathname],
  );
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
 * whole tree (v1.1.x D1). The other values are those of fumadocs'
 * NextProvider; the browser address is left as it is.
 */
export function DocsTreeLayout({ tree, ...props }: DocsLayoutProps) {
  const full = useMemo(() => withMoreExamples(tree), [tree]);
  return (
    <FullTree value={full}>
      <FrameworkProvider
        usePathname={useDocsPathname}
        useRouter={useRouter}
        useParams={useParams}
        // the components NextProvider passes; fumadocs types them more loosely
        Link={Link as Framework['Link']}
        Image={Image as Framework['Image']}
      >
        <DocsLayout {...props} tree={full} />
      </FrameworkProvider>
    </FullTree>
  );
}
