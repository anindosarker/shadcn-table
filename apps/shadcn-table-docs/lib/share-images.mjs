// The share images (app/opengraph-image.tsx, app/apple-icon.tsx and
// app/og/docs/[...slug]/route.tsx serve them), drawn before `next build` (the
// `prebuild` script), so that the server code has no `next/og`: on Cloudflare
// its wasm imports keep the server handler from loading as a module of its own
// (spec 11, 1.6.6).
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { createElement } from 'react';
import { frontmatter } from 'fumadocs-core/content/md/frontmatter';
import { getSlugs } from 'fumadocs-core/source';
import {
  appName,
  getPageImageUrl,
  siteDescription,
  siteName,
} from './shared.ts';

// `next` has no exports map, so Node resolves fumadocs-ui's `next/og` import
// only with the file extension a bundler would add.
registerHooks({
  resolve: (specifier, context, next) =>
    next(specifier === 'next/og' ? 'next/og.js' : specifier, context),
});
const { ImageResponse } = await import('next/og');
const { generateOGImage } = await import('fumadocs-ui/og');

const outDir = 'build/share-images';
const contentDir = 'content/docs';

async function write(path, response) {
  const file = join(outDir, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(await response.arrayBuffer()));
}

/** The home page social card, drawn like the docs cards. */
function homeCard() {
  return generateOGImage({
    title: siteName,
    description: siteDescription,
    site: appName,
  });
}

/** Same mark as app/icon.svg: two slanted emerald strokes on black. */
function appleIcon() {
  return new ImageResponse(
    createElement(
      'div',
      {
        style: {
          width: '100%',
          height: '100%',
          display: 'flex',
          background: '#000',
        },
      },
      createElement(
        'svg',
        { width: '180', height: '180', viewBox: '0 0 32 32' },
        createElement('path', {
          d: 'M7 25h4l6-18h-4zM15 25h4l6-18h-4z',
          fill: '#00d492',
        }),
      ),
    ),
    { width: 180, height: 180 },
  );
}

/** One card per docs page, at the address of `getPageImageUrl`. */
async function docsCards() {
  const files = (await readdir(contentDir, { recursive: true })).filter(
    (file) => /\.mdx?$/.test(file),
  );
  for (const file of files) {
    const { data } = frontmatter(
      await readFile(join(contentDir, file), 'utf8'),
    );
    const { segments } = getPageImageUrl({ slugs: getSlugs(file) });
    await write(
      join('og/docs', ...segments),
      generateOGImage({
        title: data.title,
        description: data.description,
        site: appName,
      }),
    );
  }
  return files.length;
}

await write('opengraph-image.png', homeCard());
await write('apple-icon.png', appleIcon());
console.log(`share-images: 2 site images, ${await docsCards()} docs cards`);
