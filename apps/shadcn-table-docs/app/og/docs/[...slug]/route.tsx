import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { source } from '@/lib/source';
import { notFound } from 'next/navigation';
import { getPageImageUrl } from '@/lib/shared';

export const revalidate = false;
export const dynamicParams = false;

/** The page's social card, drawn before the build by lib/share-images.mjs. */
export async function GET(
  _req: Request,
  { params }: RouteContext<'/og/docs/[...slug]'>,
) {
  const { slug } = await params;
  const page = source.getPage(slug.slice(0, -1));
  if (!page) notFound();
  const { segments } = getPageImageUrl(page);
  if (slug.at(-1) !== segments.at(-1)) notFound();

  const png = await readFile(
    join(process.cwd(), 'build/share-images/og/docs', ...segments),
  );
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png' },
  });
}

export function generateStaticParams() {
  return source.getPages().map((page) => ({
    lang: page.locale,
    slug: getPageImageUrl(page).segments,
  }));
}
