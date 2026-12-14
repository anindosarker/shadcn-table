'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ComponentProps } from 'react';

/**
 * The link of every internal page of the site, the docs layout's fumadocs
 * links included (components/docs-tree-layout.tsx): it loads its page on
 * intent (pointer, touch or focus) instead of on entering the viewport, so
 * a view loads no page the reader may never open (v1.1.x D11). Link's own
 * `prefetch={false}` turns hover prefetch off too and wins over a `prefetch`
 * the caller passes.
 */
export function IntentLink({
  href,
  onPointerEnter,
  onTouchStart,
  onFocus,
  ...props
}: Omit<ComponentProps<typeof Link>, 'href'> & {
  href: string;
}) {
  const router = useRouter();
  const prefetch = () => router.prefetch(href);
  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        prefetch();
      }}
      onTouchStart={(event) => {
        onTouchStart?.(event);
        prefetch();
      }}
      onFocus={(event) => {
        onFocus?.(event);
        prefetch();
      }}
    />
  );
}
