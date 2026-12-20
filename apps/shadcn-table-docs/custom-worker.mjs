// The server handler is a lazy module of its own (wrangler.jsonc rules), so wrangler's bundler does not give it the bare `require` it calls.
import { createRequire } from 'node:module';
import adapter from './.open-next/worker.js';
import { answerExampleApi } from './lib/example-api/index.ts';
import { SITE_HEADERS } from './lib/site-headers.mjs';

const headers = SITE_HEADERS.map(({ key, value }) => [key, value]);

globalThis.require = createRequire(import.meta.url);

// The four example data addresses are answered here, so they never load the server handler (D25).
const worker = {
  ...adapter,
  async fetch(request, env, ctx) {
    let answer;
    try {
      answer = answerExampleApi(request.method, new URL(request.url));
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
