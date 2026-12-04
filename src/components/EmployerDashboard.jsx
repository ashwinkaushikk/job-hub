import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Users, Briefcase, FileText } from 'lucide-react';
import { apiRequest } from '../api';

const EMPTY_FORM = {
  title: '',
  company: '',
  location: '',
  salary_min: '80000',
  salary_max: '120000',
  job_type: 'Full-time',
  experience: 'Mid Level',
  category: 'Engineering',
  description: '',
  requirements: '',
};

export default function EmployerDashboard({ user, onJobsChanged }) {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM, company: user.company_name || '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadDashboard() {
    try {
      const [jobsData, appsData] = await Promise.all([
        apiRequest('/employer/jobs'),
        apiRequest('/employer/applications'),
      ]);
      setJobs(jobsData.jobs || []);
      setApplications(appsData.applications || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, company: user.company_name || '' });
    setError('');
    setShowForm(true);
  }

  function openEdit(job) {
    setEditingId(job.id);
    setForm({
      title: job.title,
      company: job.company,
      location: job.location,
      salary_min: String(job.salary_min),
      salary_max: String(job.salary_max),
      job_type: job.job_type,
      experience: job.experience,
      category: job.category,
      description: job.description,
      requirements: job.requirements || '',
    });
    setError('');
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/jobs/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
      } else {
        await apiRequest('/jobs', {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      setShowForm(false);
      await loadDashboard();
      onJobsChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(jobId) {
    if (!window.confirm('Are you sure you want to delete this job posting?')) return;
    try {
      await apiRequest(`/jobs/${jobId}`, { method: 'DELETE' });
      await loadDashboard();
      onJobsChanged?.();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleStatusChange(appId, status) {
    try {
      await apiRequest(`/applications/${appId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      await loadDashboard();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Employer Dashboard</h1>
          <p className="text-sm text-slate-600">
            Manage job postings and review candidate applications for {user.company_name || user.name}.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 flex items-center gap-2 self-start shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          Post New Job
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            {editingId ? 'Edit Job Posting' : 'Create New Job Posting'}
          </h2>
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Job Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Senior React Developer"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Company *</label>
                <input
                  type="text"
                  required
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Location *</label>
                <input
                  type="text"
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Remote or New York, NY"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Min Salary (USD) *</label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={form.salary_min}
                  onChange={(e) => setForm({ ...form, salary_min: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Max Salary (USD) *</label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={form.salary_max}
                  onChange={(e) => setForm({ ...form, salary_max: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Job Type</label>
                <select
                  value={form.job_type}
                  onChange={(e) => setForm({ ...form, job_type: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                >
                  <option>Full-time</option>
                  <option>Part-time</option>
                  <option>Remote</option>
                  <option>Contract</option>
                  <option>Internship</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Experience</label>
                <select
                  value={form.experience}
                  onChange={(e) => setForm({ ...form, experience: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                >
                  <option>Entry Level</option>
                  <option>Mid Level</option>
                  <option>Senior Level</option>
                  <option>Lead</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                >
                  <option>Engineering</option>
                  <option>Design</option>
                  <option>Product</option>
                  <option>Data</option>
                  <option>Marketing</option>
                  <option>Operations</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Job Description *</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Requirements (one per line)
              </label>
              <textarea
                rows={3}
                value={form.requirements}
                onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingId ? 'Update Job' : 'Publish Job'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Posted Jobs */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-200 flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-brand-600" />
          <h2 className="text-lg font-bold text-slate-900">Your Job Postings ({jobs.length})</h2>
        </div>
        {jobs.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-sm">No jobs posted yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {jobs.map((job) => (
              <div key={job.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-slate-900">{job.title}</h3>
                  <p className="text-sm text-slate-600">
                    {job.location} &bull; {job.job_type} &bull; {job.salary_display}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                    {job.application_count || 0} Applications
                  </span>
                  <button
                    onClick={() => openEdit(job)}
                    className="p-2 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition"
                    title="Edit job"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(job.id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
                    title="Delete job"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Received Applications */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-200 flex items-center gap-2">
          <Users className="w-5 h-5 text-brand-600" />
          <h2 className="text-lg font-bold text-slate-900">Applications Received ({applications.length})</h2>
        </div>
        {applications.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-sm">No applications received yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {applications.map((app) => (
              <div key={app.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{app.applicant_name}</h3>
                    <span className="text-xs text-slate-500">({app.applicant_email})</span>
                  </div>
                  <p className="text-sm text-brand-600 font-medium">Applied for: {app.job_title}</p>
                  {app.cover_letter && (
                    <p className="text-sm text-slate-600 line-clamp-2">{app.cover_letter}</p>
                  )}
                  {app.resume_filename && (
                    <a
                      href={`/api/uploads/${app.resume_filename}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      View Resume
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={app.status}
                    onChange={(e) => handleStatusChange(app.id, e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-medium bg-white outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Reviewed">Reviewed</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
