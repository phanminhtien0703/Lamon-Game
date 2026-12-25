// Build: node admin-dashboard/node_modules/tailwindcss/lib/cli.js -c assets/css/pages/doi-diem-tailwind.config.js -i scratch/input.css -o assets/css/pages/doi-diem-tailwind.min.css --minify  (chạy từ thư mục gốc; input.css gồm 3 dòng @tailwind base/components/utilities)
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './games/than-ma-giang-the/doi-diem/index.html','./components/sidebottom.js','./components/tmgt-widgets.js',
  ],
  safelist: [
    'bg-amber-500/15', 'text-amber-300', 'border-amber-500/30',
    'bg-purple-500/15', 'text-purple-300', 'border-purple-500/30',
    'bg-rose-500/15', 'text-rose-300', 'border-rose-500/30',
    'bg-cyan-500/15', 'text-cyan-300', 'border-cyan-500/30',
    'bg-teal-500/15', 'text-teal-300', 'border-teal-500/30',
    'bg-emerald-500/15', 'text-emerald-300', 'border-emerald-500/30',
    'bg-blue-500/15', 'text-blue-300', 'border-blue-500/30',
    'bg-red-500/15', 'text-red-300', 'border-red-500/30',
    'bg-indigo-500/15', 'text-indigo-300', 'border-indigo-500/30',
    'bg-yellow-500/15', 'text-yellow-300', 'border-yellow-500/30',
    'bg-slate-700/30', 'text-slate-300', 'border-slate-600/30',
    'ring-2', 'ring-emerald-500/80', 'border-emerald-500/50', 'bg-slate-900/90', 'shadow-emerald-950/40',
    'opacity-60', 'opacity-0', 'pointer-events-none', 'translate-x-full', 'scale-95', 'scale-100',
    'cursor-zoom-in', 'cursor-grab', 'cursor-grabbing', 'animate-spin', 'animate-pulse'
  ],
  theme: {
    extend: {
      colors: {
        brand: {
                            flame: '#0284c7',
                            'flame-hover': '#0369a1',
                            gold: '#fbbf24',
                            'gold-light': '#fde68a',
                            emerald: '#059669',
                            'emerald-dark': '#047857',
                            dark: '#07090f',
                            surface: '#0e121b',
                            'surface-card': '#0e121b',
                            'surface-hover': '#131b2b',
                            border: 'rgba(255, 255, 255, 0.1)',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif']
      }
    }
  },
  plugins: [],
}
