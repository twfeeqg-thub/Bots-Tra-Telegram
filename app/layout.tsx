import type { Metadata, Viewport } from 'next';
import { Cairo, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cairo',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'مراقب مهام البوتات والمنصات',
  description:
    'تطبيق ويب تقدمي يعمل دون إنترنت لمتابعة مهام البوتات، التنبيهات المجدولة يدوياً، السحوبات، والأرباح.',
  openGraph: {
    title: 'مراقب مهام البوتات والمنصات',
    description:
      'تطبيق ويب تقدمي يعمل دون إنترنت لمتابعة مهام البوتات، التنبيهات المجدولة يدوياً، السحوبات، والأرباح.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'مراقب مهام البوتات والمنصات',
    description:
      'تطبيق ويب تقدمي يعمل دون إنترنت لمتابعة مهام البوتات، التنبيهات المجدولة يدوياً، السحوبات، والأرباح.',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'مهام البوتات',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${ibmPlexMono.variable}`} suppressHydrationWarning>
      <body
        className="min-h-screen bg-slate-50 text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
