import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Compass, LogOut, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200/80 bg-white/75 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
      <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/app" className="flex items-center gap-3 shrink-0 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#00aa6c] to-[#008a59] text-white shadow-lg shadow-[#00aa6c]/25 ring-1 ring-black/5 transition group-hover:shadow-[#00aa6c]/35">
            <Compass className="h-5 w-5" aria-hidden />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-[#1a1a1a]">
            Travelia
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-gray-600">
          <NavLink
            to="/app"
            end
            className={({ isActive }) =>
              `rounded-full px-4 py-2 transition-colors ${isActive ? 'bg-emerald-50 text-[#008f5a] font-semibold' : 'hover:bg-black/[0.03]'}`
            }
          >
            Planner
          </NavLink>
          <span className="flex items-center gap-1 rounded-full px-3 py-2 text-gray-400">
            <MapPin className="h-4 w-4" />
            Destinations
          </span>
        </nav>

        <div className="flex items-center gap-3">
          {user && (
            <span className="hidden sm:inline text-sm text-gray-600 truncate max-w-[140px]">
              Hi, <strong className="text-[#1a1a1a]">{user.name}</strong>
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:border-[#00aa6c]/40 hover:text-[#00aa6c] transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
