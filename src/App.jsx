import React, { useEffect, useState, useCallback } from 'react';
import { Filter, ArrowUpDown, Star, Briefcase } from 'lucide-react';
import { apiRequest, getToken, setToken } from './api';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import JobCard from './components/JobCard';
import JobDetailModal from './components/JobDetailModal';
import AuthModal from './components/AuthModal';
import ProfileView from './components/ProfileView';
import EmployerDashboard from './components/EmployerDashboard';

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('jobs');
  const [jobs, setJobs] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [authModal, setAuthModal] = useState(null); // 'login' | 'register' | null
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('jobhub_theme') === 'dark');

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('jobhub_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('jobhub_theme', 'light');
    }
  }, [darkMode]);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [jobType, setJobType] = useState('');
  const [experience, setExperience] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const fetchJobs = useCallback(async () => {
    setLoadingJobs(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (locationFilter.trim()) params.set('location', locationFilter.trim());
      if (jobType) params.set('job_type', jobType);
      if (experience) params.set('experience', experience);
      if (category) params.set('category', category);
      if (sortBy) params.set('sort', sortBy);

      const data = await apiRequest(`/jobs?${params.toString()}`);
      setJobs(data.jobs || []);
    } catch {
      setJobs([]);
    } finally {
      setLoadingJobs(false);
    }
  }, [searchQuery, locationFilter, jobType, experience, category, sortBy]);

  const fetchFavorites = useCallback(async () => {
    if (!getToken()) {
      setFavorites([]);
      return;
    }
    try {
      const data = await apiRequest('/favorites');
      setFavorites(data.favorites || []);
    } catch {
      setFavorites([]);
    }
  }, []);

  useEffect(() => {
    if (getToken()) {
      apiRequest('/auth/me')
        .then((data) => setUser(data.user))
        .catch(() => setToken(null));
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    if (user) {
      fetchFavorites();
    } else {
      setFavorites([]);
    }
  }, [user, fetchFavorites]);

  async function handleToggleFavorite(jobId) {
    if (!user) {
      setAuthModal('login');
      return;
    }
    const isFav = favorites.some((f) => f.id === jobId);
    try {
      if (isFav) {
        await apiRequest(`/favorites/${jobId}`, { method: 'DELETE' });
      } else {
        await apiRequest(`/favorites/${jobId}`, { method: 'POST' });
      }
      await fetchFavorites();
    } catch {
      // ignore
    }
  }

  function handleLogout() {
    setToken(null);
    setUser(null);
    setFavorites([]);
    setActiveTab('jobs');
  }

  function clearFilters() {
    setSearchQuery('');
    setLocationFilter('');
    setJobType('');
    setExperience('');
    setCategory('');
    setSortBy('newest');
  }

  const featuredJobs = jobs.filter((j) => j.is_featured === 1);
  const favoriteIds = new Set(favorites.map((f) => f.id));

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors">
      <Navbar
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAuth={(mode) => setAuthModal(mode)}
        onLogout={handleLogout}
        favoritesCount={favorites.length}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      />

      <main className="flex-1">
        {activeTab === 'jobs' && (
          <>
            <Hero
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              locationFilter={locationFilter}
              setLocationFilter={setLocationFilter}
              onSearchSubmit={fetchJobs}
              totalJobs={jobs.length}
            />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
              {/* Featured Jobs */}
              {featuredJobs.length > 0 && !searchQuery && !jobType && !experience && !category && !locationFilter && (
                <section>
                  <div className="flex items-center gap-2 mb-5">
                    <Star className="w-5 h-5 text-amber-500 fill-current" />
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">Featured Opportunities</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                    {featuredJobs.slice(0, 4).map((job) => (
                      <JobCard
                        key={`feat-${job.id}`}
                        job={job}
                        isFavorite={favoriteIds.has(job.id)}
                        onToggleFavorite={handleToggleFavorite}
                        onSelect={setSelectedJob}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Filters & All Jobs */}
              <section className="space-y-6">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200 mr-1">
                      <Filter className="w-4 h-4 text-brand-600" />
                      Filters:
                    </span>

                    <select
                      value={jobType}
                      onChange={(e) => setJobType(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-sm bg-slate-50 text-slate-700 outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="">All Job Types</option>
                      <option value="Full-time">Full-time</option>
                      <option value="Part-time">Part-time</option>
                      <option value="Remote">Remote</option>
                      <option value="Contract">Contract</option>
                      <option value="Internship">Internship</option>
                    </select>

                    <select
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-sm bg-slate-50 text-slate-700 outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="">All Experience</option>
                      <option value="Entry Level">Entry Level</option>
                      <option value="Mid Level">Mid Level</option>
                      <option value="Senior Level">Senior Level</option>
                      <option value="Lead">Lead</option>
                    </select>

                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-sm bg-slate-50 text-slate-700 outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="">All Categories</option>
                      <option value="Engineering">Engineering</option>
                      <option value="Design">Design</option>
                      <option value="Product">Product</option>
                      <option value="Data">Data</option>
                      <option value="Marketing">Marketing</option>
                      <option value="Operations">Operations</option>
                    </select>

                    {(searchQuery || locationFilter || jobType || experience || category) && (
                      <button
                        onClick={clearFilters}
                        className="text-xs font-semibold text-brand-600 hover:underline px-2"
                      >
                        Reset all
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <ArrowUpDown className="w-4 h-4 text-slate-400" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-sm bg-slate-50 text-slate-700 outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="newest">Newest First</option>
                      <option value="salary_high">Highest Salary</option>
                      <option value="salary_low">Lowest Salary</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    All Open Positions ({jobs.length})
                  </h2>
                </div>

                {loadingJobs ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div key={n} className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />
                    ))}
                  </div>
                ) : jobs.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
                    <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
                    <h3 className="text-lg font-semibold text-slate-900">No matching jobs found</h3>
                    <p className="text-sm text-slate-500">Try adjusting your search or filter criteria.</p>
                    <button
                      onClick={clearFilters}
                      className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
                    >
                      Clear Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {jobs.map((job) => (
                      <JobCard
                        key={job.id}
                        job={job}
                        isFavorite={favoriteIds.has(job.id)}
                        onToggleFavorite={handleToggleFavorite}
                        onSelect={setSelectedJob}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}

        {activeTab === 'profile' && user?.role === 'seeker' && (
          <ProfileView
            user={user}
            onUserUpdated={setUser}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onSelectJob={setSelectedJob}
          />
        )}

        {activeTab === 'employer' && user?.role === 'employer' && (
          <EmployerDashboard user={user} onJobsChanged={fetchJobs} />
        )}
      </main>

      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
          <p className="font-semibold text-slate-700 dark:text-slate-200">
            Job<span className="text-brand-600">Hub</span> &mdash; Modern Job Portal
          </p>
          <p>Built with React, Tailwind CSS, Python Flask &amp; SQLite.</p>
        </div>
      </footer>

      {selectedJob && (
        <JobDetailModal
          job={selectedJob}
          user={user}
          isFavorite={favoriteIds.has(selectedJob.id)}
          onToggleFavorite={handleToggleFavorite}
          onClose={() => setSelectedJob(null)}
        />
      )}

      {authModal && (
        <AuthModal
          initialMode={authModal}
          onClose={() => setAuthModal(null)}
          onAuthSuccess={(loggedInUser) => {
            setUser(loggedInUser);
            setAuthModal(null);
            if (loggedInUser.role === 'employer') {
              setActiveTab('employer');
            }
          }}
        />
      )}
    </div>
  );
}
