import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Lamon Game | Orbital Analytics HUD',
  description: 'Bảng điều khiển lưu lượng truy cập và thống kê tải game Lamon Game',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/images/logo.png', type: 'image/png' },
      { url: '/images/logo.webp', type: 'image/webp' },
    ],
    shortcut: '/favicon.ico',
    apple: '/icons/apple-180.png',
  },
  appleWebApp: {
    capable: true,
    title: 'Lamon Admin',
    statusBarStyle: 'black',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  themeColor: '#030814',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className="dark">
      <body className="min-h-screen bg-[#030814] text-slate-100 antialiased selection:bg-cyan-500 selection:text-slate-950 font-sans">
        {children}
      </body>
    </html>
  );
}
