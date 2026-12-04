import React from 'react';
import { Briefcase, Heart, User, Building2, LogOut, LogIn, Moon, Sun } from 'lucide-react';

export default function Navbar({ user, activeTab, setActiveTab, onOpenAuth, onLogout, favoritesCount, darkMode, onToggleDarkMode }) {
  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <button
          onClick={() => setActiveTab('jobs')}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm group-hover:bg-brand-700 transition">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Job<span className="text-brand-600 dark:text-brand-500">Hub</span>
            </span>
          </div>
        </button>

        <nav className="hidden md:flex items-center gap-1">
          <button
            onClick={() => setActiveTab('jobs')}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === 'jobs'
                ? 'bg-brand-50 text-brand-700'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Find Jobs
          </button>

          {user?.role === 'seeker' && (
            <button
              onClick={() => setActiveTab('profile')}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
                activeTab === 'profile'
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Heart className="w-4 h-4" />
              Saved & Profile
              {favoritesCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-brand-100 text-brand-700 font-semibold">
                  {favoritesCount}
                </span>
              )}
            </button>
          )}

          {user?.role === 'employer' && (
            <button
              onClick={() => setActiveTab('employer')}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
                activeTab === 'employer'
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Building2 className="w-4 h-4" />
              Employer Dashboard
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleDarkMode}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setActiveTab(user.role === 'employer' ? 'employer' : 'profile')}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition text-sm"
              >
                <User className="w-4 h-4 text-brand-600" />
                <span className="font-medium text-slate-800 max-w-[120px] truncate">{user.name}</span>
                <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 capitalize">
                  {user.role}
                </span>
              </button>
              <button
                onClick={onLogout}
                title="Sign out"
                className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition flex items-center gap-1.5"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-brand-600 text-white hover:bg-brand-700 shadow-sm transition"
              >
                Post a Job / Join
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
