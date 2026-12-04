import React from 'react';
import { Search, MapPin, Sparkles } from 'lucide-react';

export default function Hero({ searchQuery, setSearchQuery, locationFilter, setLocationFilter, onSearchSubmit, totalJobs }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(99,102,241,0.25),_transparent_50%)]" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs sm:text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4 text-indigo-300" />
            <span>{totalJobs}+ curated opportunities waiting for you</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Find Your Next{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-cyan-300">
              Dream Career
            </span>{' '}
            at JobHub
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto">
            Explore verified roles from top tech companies and startups, or post your open positions to connect with talented candidates.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit();
            }}
            className="mt-8 bg-white p-2 rounded-2xl shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <div className="flex-1 flex items-center gap-2.5 px-3 py-2">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Job title, company, or keyword..."
                className="w-full text-slate-900 placeholder-slate-400 text-sm sm:text-base focus:outline-none"
              />
            </div>

            <div className="hidden sm:block w-px h-8 bg-slate-200" />

            <div className="flex-1 flex items-center gap-2.5 px-3 py-2 border-t sm:border-t-0 border-slate-100">
              <MapPin className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="City, state, or Remote..."
                className="w-full text-slate-900 placeholder-slate-400 text-sm sm:text-base focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm sm:text-base transition shadow-sm shrink-0"
            >
              Search Jobs
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
