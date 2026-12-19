import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/admin/dashboard',
    name: 'Lamon Game Admin',
    short_name: 'Lamon Admin',
    description: 'Bảng điều khiển quản trị Lamon Game',
    lang: 'vi',
    start_url: '/admin/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#030814',
    theme_color: '#030814',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
