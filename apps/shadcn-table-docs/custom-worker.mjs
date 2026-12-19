// The server handler is a lazy module of its own (wrangler.jsonc rules), so wrangler's bundler does not give it the bare `require` it calls.
import { createRequire } from 'node:module';

globalThis.require = createRequire(import.meta.url);

export * from './.open-next/worker.js';
export { default } from './.open-next/worker.js';
