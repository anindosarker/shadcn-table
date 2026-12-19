import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** The app/icon.svg mark, drawn before the build by lib/share-images.mjs. */
export default async function AppleIcon() {
  const png = await readFile(
    join(process.cwd(), 'build/share-images/apple-icon.png'),
  );
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': contentType },
  });
}
