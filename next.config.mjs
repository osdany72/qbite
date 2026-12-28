import withPWAInit from 'next-pwa';

const withPWA = withPWAInit({
  dest: 'public',
  register: true,
  skipWaiting: true,
  // El service worker solo se genera en builds de producción (no en `next dev`).
  disable: process.env.NODE_ENV === 'development',
  // Evita precachear imágenes grandes de demo/capturas para no inflar la instalación PWA.
  publicExcludes: ['!demo/**/*', '!screenshots/**/*'],
  buildExcludes: [/app-build-manifest\.json$/, /middleware-manifest\.json$/],
  runtimeCaching: [
    {
      urlPattern: ({ url }) => url.pathname.startsWith('/demo/') || url.pathname.startsWith('/screenshots/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'qbite-images',
        expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    {
      urlPattern: ({ url }) => url.pathname.startsWith('/m/'),
      handler: 'NetworkFirst',
      options: {
        cacheName: 'qbite-menus',
        networkTimeoutSeconds: 4,
        expiration: { maxEntries: 12, maxAgeSeconds: 60 * 60 * 24 },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
  ],
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // Las fotos se comprimen en el navegador antes de subir (límite de 2 MB por archivo).
      bodySizeLimit: '3mb',
    },
  },
  async headers() {
    return [
      {
        source: '/manifest.webmanifest',
        headers: [{ key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' }],
      },
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default withPWA(nextConfig);
