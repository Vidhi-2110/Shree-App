import { Sparkles } from 'lucide-react'

// The page around the sign-in card: soft background, the brand at the top left and the big wordmark.
export default function LoginShell({ children }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-white via-pink-50 to-purple-200">
      {/* Soft background glows and wave */}
      <div className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-pink-200/50 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-[28rem] w-[28rem] rounded-full bg-purple-300/50 blur-3xl" />
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 w-full" viewBox="0 0 1440 400" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="wave" x1="0" x2="1">
            <stop offset="0" stopColor="#fbcfe8" stopOpacity="0.1" />
            <stop offset="0.6" stopColor="#d8b4fe" stopOpacity="0.55" />
            <stop offset="1" stopColor="#c084fc" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <path d="M0 260 C 300 120 600 360 900 230 S 1300 120 1440 200 V400 H0 Z" fill="url(#wave)" />
      </svg>

      <div className="relative flex items-center gap-2 px-8 py-6 text-indigo-600">
        <Sparkles size={26} />
        <span className="text-xl font-semibold tracking-tight text-slate-800">Shree</span>
      </div>

      <div className="relative mx-auto flex max-w-6xl flex-col items-center justify-center gap-10 px-6 pb-16 pt-4 lg:min-h-[calc(100vh-88px)] lg:flex-row lg:justify-between">
        <div className="hidden lg:block">
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.4em] text-slate-400">Admin</p>
          <h2 className="text-8xl font-semibold tracking-tight text-brand-purple-strong">shree</h2>
          <p className="mt-2 text-xs font-medium uppercase tracking-[0.4em] text-slate-400">Control center</p>
        </div>
        {children}
      </div>
    </div>
  )
}
