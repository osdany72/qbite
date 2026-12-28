import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

/**
 * Configuración de OpenNext para Cloudflare Workers (plan gratuito).
 *
 * - La landing (`/`) es estática (SSG): se sirve desde Static Assets con el
 *   caché incremental de solo lectura, sin R2, KV ni D1.
 * - El menú público, el panel y las APIs son dinámicos (SSR): funcionan sin
 *   configurar caché ni colas de revalidación.
 */
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
