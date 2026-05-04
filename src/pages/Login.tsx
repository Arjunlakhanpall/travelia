import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PANEL_IMG =
  'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=85';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to="/app" replace />;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setPending(true);
    setTimeout(() => {
      const ok = login(email, password);
      setPending(false);
      if (!ok) {
        setError('Email or password is incorrect. Create an account if you are new.');
        return;
      }
      navigate('/app');
    }, 400);
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] bg-[#fafaf8]">
      <div className="relative hidden min-h-screen lg:block">
        <img src={PANEL_IMG} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#061510]/95 via-[#0c1814]/55 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-12 text-white">
          <p className="font-display text-3xl font-semibold leading-snug">Step back into your planner.</p>
          <p className="mt-3 max-w-sm text-sm text-white/75 leading-relaxed">
            Hotels with real photography, live maps data, and itineraries tuned for India — pick up where you left off.
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 py-14 sm:px-12 lg:px-16 xl:px-24">
        <Link
          to="/"
          className="mb-10 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-[#00aa6c] transition-colors w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to welcome
        </Link>

        <div className="mx-auto w-full max-w-[420px]">
          <div className="flex items-center gap-3 mb-10">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00aa6c] to-[#008a59] text-white shadow-lg shadow-[#00aa6c]/25">
              <Compass className="h-6 w-6" />
            </span>
            <div>
              <p className="font-display text-2xl font-semibold text-[#1a1a1a]">Travelia</p>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-400">Sign in</p>
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-gray-200/80 bg-white/90 p-8 shadow-[0_24px_80px_-12px_rgba(0,0,0,0.12)] backdrop-blur-sm">
            <h1 className="font-display text-2xl font-semibold text-[#1a1a1a]">Welcome back</h1>
            <p className="mt-2 text-sm text-gray-600 leading-relaxed">
              Access your India planner — stays, weather, and sights in one calm workspace.
            </p>

            <form onSubmit={submit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-gray-200 bg-[#fafaf8] px-4 py-3.5 text-[#1a1a1a] outline-none transition focus:border-[#00aa6c] focus:bg-white focus:ring-4 focus:ring-[#00aa6c]/12"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-gray-200 bg-[#fafaf8] px-4 py-3.5 text-[#1a1a1a] outline-none transition focus:border-[#00aa6c] focus:bg-white focus:ring-4 focus:ring-[#00aa6c]/12"
                  placeholder="••••••••"
                />
              </div>
              {error && (
                <p className="text-sm text-red-700 bg-red-50 rounded-xl px-4 py-3 border border-red-100" role="alert">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={pending}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00aa6c] to-[#009959] py-4 font-semibold text-white shadow-lg shadow-[#00aa6c]/28 hover:shadow-xl hover:shadow-[#00aa6c]/35 disabled:opacity-60 transition-all"
              >
                {pending && <Loader2 className="h-5 w-5 animate-spin" />}
                Sign in
              </button>
            </form>

            <p className="mt-8 text-center text-sm text-gray-600">
              New here?{' '}
              <Link to="/signup" className="font-semibold text-[#00aa6c] hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
