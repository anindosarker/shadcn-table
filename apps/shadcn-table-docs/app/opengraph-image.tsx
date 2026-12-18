import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { siteName } from '@/lib/shared';

export const revalidate = false;

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = siteName;

/** The home page social card, drawn before the build by lib/share-images.mjs. */
export default async function Image() {
  const png = await readFile(
    join(process.cwd(), 'build/share-images/opengraph-image.png'),
  );
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': contentType },
  });
}
