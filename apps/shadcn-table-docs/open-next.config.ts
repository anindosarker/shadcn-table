import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

// Every route with content is prebuilt and never revalidated, so the
// read-only cache in the Worker's static files serves it; no R2, KV, queue or
// tag cache (spec 11, 1.6.2).
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
