import type { Metadata, Viewport } from 'next';
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import { ThemeProvider } from '@/components/theme-provider';
import { CookieBanner } from '@/components/cookie-banner';
import { appUrl } from '@/lib/env';
import './globals.css';

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-ui',
  display: 'swap',
});

const display = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: {
    default: 'Qbite — menú digital para WhatsApp',
    template: '%s · Qbite',
  },
  description:
    'Crea tu menú digital con fotos y precios, comparte un link y un QR, y recibe pedidos por WhatsApp. Panel de pedidos, analíticas y planes desde $10 al mes.',
  applicationName: 'Qbite',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg', apple: '/icons/icon-192.png' },
  openGraph: {
    title: 'Qbite — tu menú digital con pedidos por WhatsApp',
    description:
      'Menú digital con fotos, link y QR. Tus clientes piden por WhatsApp y tú gestionas todo desde un panel.',
    type: 'website',
    locale: 'es_ES',
    siteName: 'Qbite',
    images: [{ url: '/screenshots/menu-demo-mobile.png', width: 1080, height: 1920, alt: 'Menú digital de Qbite' }],
  },
  twitter: { card: 'summary_large_image', images: ['/screenshots/menu-demo-mobile.png'] },
};

export const viewport: Viewport = {
  themeColor: '#FFF8F2',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning className={`${sans.variable} ${display.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var k='qbite_ui_theme',v=localStorage.getItem(k)||'light',d=v==='dark';if(d)document.documentElement.classList.add('dark');else document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();",
          }}
        />
      </head>
      <body className="min-h-screen bg-paper text-ink antialiased">
        <ThemeProvider>{children}</ThemeProvider>
        <CookieBanner />
      </body>
    </html>
  );
}
