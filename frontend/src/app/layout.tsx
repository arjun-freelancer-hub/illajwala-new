import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Illajwala — Live Clinic Tokens, Hybrid Rx & WhatsApp Automation',
  description:
    'Clinic-first queue engine, 1-click billing, camera Rx capture, and real-time WhatsApp patient tracking for modern clinics.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
