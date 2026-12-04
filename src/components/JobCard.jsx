import React from 'react';
import { MapPin, DollarSign, Clock, Award, Heart, Star } from 'lucide-react';

export default function JobCard({ job, isFavorite, onToggleFavorite, onSelect }) {
  return (
    <div
      onClick={() => onSelect(job)}
      className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 hover:border-brand-300 dark:hover:border-brand-500 hover:shadow-md transition cursor-pointer flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-50 to-indigo-100 text-brand-700 font-bold flex items-center justify-center text-lg border border-brand-100 shrink-0">
              {job.company?.charAt(0).toUpperCase() || 'J'}
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition line-clamp-1">
                {job.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{job.company}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(job.id);
            }}
            title={isFavorite ? 'Remove from saved' : 'Save job'}
            className={`p-2 rounded-lg transition shrink-0 ${
              isFavorite
                ? 'text-rose-500 bg-rose-50 hover:bg-rose-100'
                : 'text-slate-400 hover:text-rose-500 hover:bg-slate-100'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {job.is_featured === 1 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
              <Star className="w-3 h-3 fill-current" />
              Featured
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
            <Clock className="w-3 h-3" />
            {job.job_type}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
            <Award className="w-3 h-3" />
            {job.experience}
          </span>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 truncate max-w-[55%]">
          <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="truncate">{job.location}</span>
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
          <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
          {job.salary_display}
        </span>
      </div>
    </div>
  );
}
