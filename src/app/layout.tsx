import type { Metadata, Viewport } from 'next';
import { Anuphan, Bai_Jamjuree } from 'next/font/google';
import './globals.css';
import verification from '../../data/legacy-verification.json';
import { siteOrigin } from '@/lib/seo';

const body = Anuphan({ subsets: ['thai', 'latin'], variable: '--font-body', display: 'swap' });
const display = Bai_Jamjuree({ subsets: ['thai', 'latin'], weight: ['500', '600', '700'], variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  verification,
  metadataBase: new URL(siteOrigin()),
  robots: process.env.VSC_CONTENT_SOURCE === 'local' ? { index: false, follow: false } : undefined,
  title: 'เวสสุวรรณ คอนสตรัคชั่น (1984)',
  description: 'รับเหมาก่อสร้างและเช่าเครื่องจักร พะเยา เชียงราย',
};

export const viewport: Viewport = { themeColor: '#fbfbf8' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" data-scroll-behavior="smooth" className={`${body.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
