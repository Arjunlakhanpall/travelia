import { Link, Navigate } from 'react-router-dom';
import { Compass, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const HERO_BG =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=2400&q=85';

export default function Landing() {
  const { user } = useAuth();

  if (user) return <Navigate to="/app" replace />;

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-[#0c1210]">
      <img
        src={HERO_BG}
        alt=""
        className="absolute inset-0 h-full w-full object-cover scale-105 motion-safe:animate-[pulse-soft_24s_ease-in-out_infinite]"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#041109]/92 via-[#0c1814]/78 to-[#050807]/95" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-20%,rgba(0,170,108,0.35),transparent_55%)]" />

      <header className="relative z-10 flex items-center justify-between px-6 py-6 md:px-12">
        <div className="flex items-center gap-3 text-white">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#00aa6c] shadow-lg shadow-[#00aa6c]/30 ring-1 ring-white/20">
            <Compass className="h-6 w-6" aria-hidden />
          </span>
          <span className="font-display text-2xl font-semibold tracking-tight">Travelia</span>
        </div>
        <Link
          to="/login"
          className="text-sm font-medium text-white/80 hover:text-white transition-colors"
        >
          Sign in →
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-20 pt-6 text-center md:px-12">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.28em] text-emerald-200/95 backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
          Welcome
        </p>

        <h1 className="mt-8 font-display text-5xl font-bold tracking-tight text-white md:text-7xl md:leading-[1.05] max-w-4xl">
          Your India journey,
          <span className="block bg-gradient-to-r from-emerald-300 via-white to-teal-200 bg-clip-text text-transparent">
            beautifully planned.
          </span>
        </h1>

        <p className="mt-8 max-w-xl text-lg leading-relaxed text-white/78 md:text-xl md:leading-relaxed">
          We blend live mapped stays, weather, and curated sights — so you spend less time tab‑hopping
          and more time discovering rooftops, coastlines, and chai breaks worth remembering.
        </p>

        <p className="mt-4 font-display text-lg italic text-emerald-200/90 md:text-xl">
          “Go farther. Stay curious. Come home with stories.”
        </p>

        <div className="mt-12 flex w-full max-w-md flex-col gap-4 sm:max-w-none sm:flex-row sm:justify-center">
          <Link
            to="/login"
            className="inline-flex items-center justify-center rounded-2xl border border-white/25 bg-white/10 px-8 py-4 text-base font-semibold text-white backdrop-blur-md transition hover:bg-white/18 hover:border-white/40"
          >
            Sign in
          </Link>
          <Link
            to="/signup"
            className="inline-flex items-center justify-center rounded-2xl bg-[#00aa6c] px-8 py-4 text-base font-semibold text-white shadow-xl shadow-[#00aa6c]/35 transition hover:bg-[#009959] hover:shadow-[#00aa6c]/45"
          >
            Create account
          </Link>
        </div>

        <p className="mt-14 max-w-lg text-xs leading-relaxed text-white/45">
          Hero photo via{' '}
          <a
            href="https://unsplash.com"
            className="underline decoration-white/30 hover:text-white/70"
            target="_blank"
            rel="noreferrer"
          >
            Unsplash
          </a>
          — illustrative imagery paired with real mapped listings inside the app.
        </p>
      </main>

      <style>{`
        @keyframes pulse-soft {
          0%, 100% { transform: scale(1.05); }
          50% { transform: scale(1.08); }
        }
      `}</style>
    </div>
  );
}
