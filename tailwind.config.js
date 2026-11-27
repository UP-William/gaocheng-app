/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        card: 'var(--card)',
        panel: 'var(--panel)',
        line: 'var(--line)',
        ink: 'var(--ink)',
        sub: 'var(--sub)',
        mute: 'var(--mute)',
        brand: 'rgb(var(--brand-rgb) / <alpha-value>)',
        brandsoft: 'rgb(var(--brand-2-rgb) / <alpha-value>)',
        brand2: 'rgb(var(--brand-2-rgb) / <alpha-value>)',
        brand3: 'rgb(var(--brand-3-rgb) / <alpha-value>)',
        brand4: 'rgb(var(--brand-4-rgb) / <alpha-value>)',
        sketch: '#8B5CF6',
        material: '#F59E0B',
        model: '#3B82F6',
        build: '#10B981',
        feedback: '#EC4899',
      },
      borderRadius: { xl2: '20px', xl3: '26px', xl4: '32px' },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 8px 32px rgba(0,0,0,.45)',
        brand: '0 8px 24px rgb(var(--brand-rgb) / .35)',
        soft: '0 1px 2px rgba(17,17,16,.04), 0 8px 24px rgba(17,17,16,.05)',
        lift: '0 2px 4px rgba(17,17,16,.04), 0 18px 46px rgba(17,17,16,.12)',
      },
      keyframes: {
        breathe: { '0%,100%': { transform: 'scale(1)', opacity: '.55' }, '50%': { transform: 'scale(1.45)', opacity: '0' } },
        shimmer: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } },
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
      },
      animation: {
        breathe: 'breathe 2s ease-out infinite',
        shimmer: 'shimmer 1.2s infinite',
        floaty: 'floaty 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
