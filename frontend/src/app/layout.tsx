import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Illajwala — Live Clinic Tokens, Hybrid Rx & WhatsApp Automation',
  description:
    'Clinic-first queue engine, 1-click billing, camera Rx capture, and real-time WhatsApp patient tracking for modern clinics.',
  appleWebApp: {
    capable: true,
    title: 'Illajwala',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#059669',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh overflow-x-hidden bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
