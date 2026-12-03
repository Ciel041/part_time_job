import { useState, useEffect, useContext, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  MapPin,
  Clock,
  Calendar,
  SlidersHorizontal,
  Loader2,
  CheckCircle,
  X,
  Briefcase,
  ArrowUpDown,
  AlertCircle,
  RefreshCw,
  Laptop
} from 'lucide-react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import JobDetailsModal from '../components/JobDetailsModal';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://part-time-job.onrender.com';
const CATEGORIES = ['All', 'Cleaning', 'Moving', 'Gardening', 'Tutoring', 'Other'];
const LOCATION_MODES = [
  { id: 'all', label: 'All' },
  { id: 'local', label: 'Local' },
  { id: 'remote', label: 'Remote' }
];

const formatRelativeDate = (dateStr) => {
  if (!dateStr) return 'Recently';
  const created = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now - created) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return created.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const JobListings = () => {
  const { user, isAdmin } = useContext(AuthContext);
  const [searchParams] = useSearchParams();

  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '');
  const [category, setCategory] = useState(() => {
    const initialCat = searchParams.get('category');
    return initialCat && CATEGORIES.includes(initialCat) ? initialCat : 'All';
  });
  const [locationMode, setLocationMode] = useState('all'); // 'all' | 'local' | 'remote'
  const [maxPrice, setMaxPrice] = useState(200);
  const [sortBy, setSortBy] = useState('relevant');

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [applyingTo, setApplyingTo] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const userId = user?._id || user?.id;

  const handleApply = async (e, jobId) => {
    if (e?.stopPropagation) e.stopPropagation();
    setFeedback(null);

    if (!user) {
      setFeedback({
        type: 'error',
        message: 'Please log in as a Job Seeker to apply for tasks.',
        showLoginLink: true
      });
      return;
    }

    if (user.role === 'Homeowner' || isAdmin || String(user.role || '').toLowerCase() === 'admin') {
      setFeedback({
        type: 'error',
        message: 'Only Job Seeker accounts can apply for tasks.'
      });
      return;
    }

    if (!userId) {
      setFeedback({
        type: 'error',
        message: 'Your session is missing an account ID. Please log in again.',
        showLoginLink: true
      });
      return;
    }

    const targetJob = jobs.find((j) => j._id === jobId) || selectedJob;
    if (targetJob?.status && targetJob.status !== 'Open') {
      setFeedback({
        type: 'error',
        message: 'This task is no longer accepting applications.'
      });
      return;
    }

    const alreadyApplied = targetJob?.applicants?.some((a) => String(a?._id || a) === String(userId));
    if (alreadyApplied) return;

    const addApplicantOptimistically = (job) => {
      if (!job || job._id !== jobId) return job;
      const exists = job.applicants?.some((a) => String(a?._id || a) === String(userId));
      if (exists) return job;
      return { ...job, applicants: [...(job.applicants || []), userId] };
    };

    const previousJobs = jobs;
    const previousSelected = selectedJob;

    setJobs((prevJobs) => prevJobs.map(addApplicantOptimistically));
    setSelectedJob((prev) => addApplicantOptimistically(prev));
    setApplyingTo(jobId);

    try {
      const res = await axios.post(`${API_BASE_URL}/api/jobs/${jobId}/apply`, { userId });
      const updatedJob = res.data;

      if (updatedJob && updatedJob._id) {
        setJobs((prevJobs) => prevJobs.map((j) => (j._id === jobId ? updatedJob : j)));
        setSelectedJob((prev) => (prev && prev._id === jobId ? updatedJob : prev));
      }

      setFeedback({
        type: 'success',
        message: 'Application submitted! You can now message the homeowner.'
      });
    } catch (err) {
      console.error('Error applying:', err);
      setJobs(previousJobs);
      setSelectedJob(previousSelected);
      setFeedback({
        type: 'error',
        message: err.response?.data?.error || 'Failed to submit application. Please try again.'
      });
    } finally {
      setApplyingTo(null);
    }
  };

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const fetchJobs = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = {};
        if (searchTerm.trim()) params.search = searchTerm.trim();
        if (category !== 'All') params.category = category;
        if (maxPrice < 200) params.maxPrice = maxPrice;
        if (sortBy !== 'relevant') params.sort = sortBy;

        const res = await axios.get(`${API_BASE_URL}/api/jobs`, {
          params,
          signal: controller.signal
        });
        if (active) {
          setJobs(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        if (axios.isCancel(err) || err.name === 'CanceledError') return;
        console.error('Error fetching jobs:', err);
        if (active) {
          setError(
            err.response?.data?.error ||
              'Failed to load jobs. Please check your connection and try again.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    const delayDebounceFn = setTimeout(() => {
      fetchJobs();
    }, 300);

    return () => {
      active = false;
      clearTimeout(delayDebounceFn);
      controller.abort();
    };
  }, [searchTerm, category, maxPrice, sortBy, retryCount]);

  const displayedJobs = useMemo(() => {
    const filtered = jobs.filter((job) => {
      if (category !== 'All' && job.category !== category) return false;
      if (maxPrice < 200 && Number(job.price || 0) > maxPrice) return false;
      if (locationMode === 'remote') {
        return /remote/i.test(job.location || '');
      }
      if (locationMode === 'local') {
        return !/^\s*remote\s*$/i.test(job.location || '');
      }
      return true;
    });

    if (sortBy === 'priceLowHigh') {
      return [...filtered].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === 'priceHighLow') {
      return [...filtered].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    if (sortBy === 'newest') {
      return [...filtered].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return filtered;
  }, [jobs, category, maxPrice, locationMode, sortBy]);

  const hasActiveFilters =
    searchTerm !== '' ||
    category !== 'All' ||
    locationMode !== 'all' ||
    maxPrice < 200 ||
    sortBy !== 'relevant';

  const clearFilters = () => {
    setSearchTerm('');
    setCategory('All');
    setLocationMode('all');
    setMaxPrice(200);
    setSortBy('relevant');
    setRetryCount((c) => c + 1);
  };

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Page Header */}
      <div className="bg-white border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Browse Neighborhood Tasks
              </h1>
              <p className="text-slate-600 text-sm sm:text-base mt-1">
                Find flexible local or remote work with clear upfront pay from verified homeowners.
              </p>
            </div>
            {!loading && !error && (
              <p className="text-sm font-medium text-slate-600 tabular-nums">
                Showing <span className="font-bold text-slate-900">{displayedJobs.length}</span>{' '}
                {displayedJobs.length === 1 ? 'task' : 'tasks'}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Filter Bar */}
      <div className="sticky top-16 z-30 bg-white/90 backdrop-blur-md border-b border-stone-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                placeholder="Search by task title, description, or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search tasks"
                className="w-full pl-10 pr-9 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-700 transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-stone-200/60 transition-colors"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Remote/Local Toggle, Max Pay, Sort Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              {/* Remote/Local Toggle */}
              <div
                className="inline-flex items-center bg-stone-100 border border-stone-200 rounded-xl p-1 w-full sm:w-auto"
                role="group"
                aria-label="Work location type"
              >
                {LOCATION_MODES.map((mode) => {
                  const active = locationMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setLocationMode(mode.id)}
                      className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center justify-center gap-1 focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                        active
                          ? 'bg-white text-teal-800 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {mode.id === 'remote' && <Laptop size={12} />}
                      {mode.id === 'local' && <MapPin size={12} />}
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between sm:justify-start gap-3 bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 w-full sm:w-auto">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal size={15} className="text-slate-600 flex-shrink-0" />
                  <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
                    Max Pay:
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="200"
                  step="10"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  aria-label="Maximum task pay"
                  className="flex-1 sm:w-24 accent-teal-700 cursor-pointer"
                />
                <span className="text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200/70 px-2 py-0.5 rounded-lg tabular-nums min-w-[46px] text-center">
                  {maxPrice === 200 ? '$200+' : `$${maxPrice}`}
                </span>
              </div>

              <div className="relative w-full sm:w-auto">
                <ArrowUpDown
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort tasks"
                  className="w-full sm:w-auto pl-9 pr-8 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-700 transition-all cursor-pointer"
                >
                  <option value="relevant">Most Relevant</option>
                  <option value="newest">Newest First</option>
                  <option value="priceLowHigh">Pay: Low to High</option>
                  <option value="priceHighLow">Pay: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                    active
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-stone-100 text-slate-700 hover:bg-stone-200/80'
                  }`}
                >
                  {cat}
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-stone-100 whitespace-nowrap transition-colors"
              >
                <X size={13} />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Listings Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {feedback && (
          <div
            role="status"
            className={`mb-6 p-4 rounded-2xl border flex items-center justify-between gap-3 shadow-2xs ${
              feedback.type === 'success'
                ? 'bg-teal-50 border-teal-200 text-teal-900'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm font-medium">
              {feedback.type === 'success' ? (
                <CheckCircle size={18} className="text-teal-700 flex-shrink-0" />
              ) : (
                <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
              )}
              <span>
                {feedback.message}{' '}
                {feedback.showLoginLink && (
                  <Link to="/login" className="underline font-bold hover:text-red-900 ml-1">
                    Log in here
                  </Link>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg hover:bg-black/5 transition-colors flex-shrink-0"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm animate-pulse flex flex-col justify-between min-h-[270px]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="h-6 w-20 bg-stone-200 rounded-full" />
                    <div className="h-8 w-16 bg-amber-100/70 rounded-xl" />
                  </div>
                  <div className="h-6 w-4/5 bg-stone-200 rounded-lg mb-2.5" />
                  <div className="h-4 w-full bg-stone-100 rounded mb-1.5" />
                  <div className="h-4 w-2/3 bg-stone-100 rounded mb-5" />
                  <div className="flex gap-3">
                    <div className="h-4 w-24 bg-stone-100 rounded" />
                    <div className="h-4 w-20 bg-stone-100 rounded" />
                  </div>
                </div>
                <div className="pt-4 mt-5 border-t border-stone-100 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-stone-200" />
                    <div className="h-4 w-28 bg-stone-200 rounded" />
                  </div>
                  <div className="h-10 w-full bg-stone-200 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="bg-white border border-red-200 rounded-2xl p-10 text-center max-w-lg mx-auto shadow-sm"
          >
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
              <Briefcase size={24} />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 mb-2">
              Unable to load tasks
            </h2>
            <p className="text-slate-600 text-sm mb-6">{error}</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                <RefreshCw size={15} />
                <span>Retry</span>
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-5 py-2.5 rounded-xl border border-stone-200 text-slate-700 hover:bg-stone-50 font-semibold text-sm transition-colors"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        ) : displayedJobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedJobs.map((job, idx) => {
              const hasApplied = job.applicants?.some((a) => String(a?._id || a) === String(userId));
              const isInactive = job.status && job.status !== 'Open';
              const homeownerName = job.homeowner?.name || 'Local Homeowner';

              return (
                <motion.article
                  key={job._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.25) }}
                  onClick={() => setSelectedJob(job)}
                  className="bg-white border border-stone-200/80 rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 p-6 flex flex-col cursor-pointer group"
                >
                  {/* Top Row: Category + Prominent Top-Right Pay Rate */}
                  <div className="flex items-start justify-between gap-3 mb-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200/70">
                        {job.category || 'General'}
                      </span>
                      {isInactive && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 text-slate-700 border border-stone-200">
                          {job.status}
                        </span>
                      )}
                    </div>

                    <div className="flex-shrink-0 bg-amber-50 text-amber-800 border border-amber-200/80 px-3 py-1.5 rounded-xl font-display font-bold text-base tabular-nums">
                      ${job.price}
                    </div>
                  </div>

                  {/* Title & Excerpt */}
                  <h2 className="font-display font-bold text-lg text-slate-900 mb-2 line-clamp-2 group-hover:text-teal-800 transition-colors">
                    {job.title}
                  </h2>

                  <p className="text-sm text-slate-600 line-clamp-2 mb-4 leading-relaxed">
                    {job.description || 'View task details for full instructions and requirements.'}
                  </p>

                  {/* Metadata Icons */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 mb-5">
                    <span className="inline-flex items-center gap-1.5">
                      {/remote/i.test(job.location || '') ? (
                        <Laptop size={14} className="text-teal-700 flex-shrink-0" />
                      ) : (
                        <MapPin size={14} className="text-teal-700 flex-shrink-0" />
                      )}
                      <span className="truncate max-w-[140px]">
                        {job.location || 'Local / Remote'}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={14} className="text-amber-600 flex-shrink-0" />
                      <span>{isInactive ? job.status : 'Flexible schedule'}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={14} className="text-slate-500 flex-shrink-0" />
                      <span>{formatRelativeDate(job.createdAt)}</span>
                    </span>
                  </div>

                  {/* Homeowner + Apply Action */}
                  <div className="mt-auto pt-4 border-t border-stone-100 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-teal-50 border border-teal-200/70 text-teal-800 flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {homeownerName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-600 leading-none mb-0.5">Posted by</p>
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {homeownerName}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-slate-600 tabular-nums">
                        {job.applicants?.length || 0}{' '}
                        {(job.applicants?.length || 0) === 1 ? 'applicant' : 'applicants'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleApply(e, job._id)}
                      disabled={hasApplied || isInactive || applyingTo === job._id}
                      className={`w-full py-2.5 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                        hasApplied
                          ? 'bg-teal-50 text-teal-800 border border-teal-200/80 cursor-default'
                          : isInactive
                          ? 'bg-stone-100 text-slate-600 border border-stone-200 cursor-not-allowed'
                          : 'bg-teal-700 hover:bg-teal-800 text-white shadow-xs hover:-translate-y-0.5'
                      }`}
                    >
                      {applyingTo === job._id ? (
                        <>
                          <Loader2 className="animate-spin" size={16} />
                          <span>Applying...</span>
                        </>
                      ) : hasApplied ? (
                        <>
                          <CheckCircle size={16} />
                          <span>Applied</span>
                        </>
                      ) : isInactive ? (
                        <span>{job.status === 'Completed' ? 'Completed' : 'Closed'}</span>
                      ) : (
                        <span>Apply Now</span>
                      )}
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-stone-200/80 rounded-2xl p-12 text-center max-w-lg mx-auto shadow-sm my-6">
            <div className="w-14 h-14 rounded-2xl bg-stone-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
              <Search size={26} />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 mb-2">
              {hasActiveFilters ? 'No tasks match your filters' : 'No open tasks right now'}
            </h2>
            <p className="text-slate-600 text-sm mb-6 leading-relaxed">
              {hasActiveFilters
                ? 'Try widening your maximum pay range, choosing another category, or clearing your search terms.'
                : 'Check back soon—new neighborhood tasks are posted regularly.'}
            </p>
            <button
              type="button"
              onClick={hasActiveFilters ? clearFilters : () => setRetryCount((c) => c + 1)}
              className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition-all shadow-xs focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            >
              {hasActiveFilters ? 'Reset All Filters' : 'Refresh Tasks'}
            </button>
          </div>
        )}
      </main>

      <JobDetailsModal
        isOpen={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        job={selectedJob}
        onApply={handleApply}
        applyingTo={applyingTo}
        user={user}
        feedback={feedback}
      />
    </div>
  );
};

export default JobListings;
