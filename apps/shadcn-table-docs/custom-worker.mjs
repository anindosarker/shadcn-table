// The server handler is a lazy module of its own (wrangler.jsonc rules), so wrangler's bundler does not give it the bare `require` it calls.
import { createRequire } from 'node:module';
import adapter from './.open-next/worker.js';
import { answerExampleApi } from './lib/example-api/index.ts';
import { plainRegistryPath } from './lib/registry-styles.mjs';
import { SITE_HEADERS } from './lib/site-headers.mjs';

const headers = SITE_HEADERS.map(({ key, value }) => [key, value]);

globalThis.require = createRequire(import.meta.url);

async function answerRegistryStyle(request, env, path) {
  const file = await env.ASSETS.fetch(new URL(path, request.url), {
    method: request.method,
    headers: request.headers,
    redirect: 'manual',
  });
  if (file.status === 404) {
    await file.body?.cancel();
    return undefined;
  }
  const answer = new Response(file.body, file);
  for (const [key, value] of headers) answer.headers.set(key, value);
  return answer;
}

// The four example data addresses are answered here, so they never load the server handler (D25).
// A registry style address finds no static file; it gets the plain file of its base without Next.js (D23).
const worker = {
  ...adapter,
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const registryPath =
      (request.method === 'GET' || request.method === 'HEAD') &&
      plainRegistryPath(url.pathname);
    if (registryPath) {
      const answer = await answerRegistryStyle(request, env, registryPath);
      return answer ?? adapter.fetch(request, env, ctx);
    }
    let answer;
    try {
      answer = answerExampleApi(request.method, url);
    } catch (error) {
      console.error(error);
      return new Response(null, { status: 500, headers });
    }
    if (!answer) return adapter.fetch(request, env, ctx);
    return Response.json(answer.body, { status: answer.status, headers });
  },
};

export * from './.open-next/worker.js';
export default worker;
