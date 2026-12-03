import { useContext, useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import {
  PlusCircle,
  Clock,
  CheckCircle,
  FileText,
  Search,
  MessageSquare,
  Calendar,
  MapPin,
  Users,
  Briefcase,
  AlertCircle,
  RefreshCw,
  Loader2,
  RotateCcw
} from 'lucide-react';
import PostJobModal from '../components/PostJobModal';
import JobDetailsModal from '../components/JobDetailsModal';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://part-time-job.onrender.com';

const Dashboard = () => {
  const { user, token } = useContext(AuthContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [activeTab, setActiveTab] = useState('all');

  const isHomeowner = user?.role === 'Homeowner';

  // Open PostJobModal when triggered from Navbar CTA (?post=1 or openPostJob custom event)
  useEffect(() => {
    if (!isHomeowner) return;

    if (searchParams.get('post') === '1') {
      const timer = setTimeout(() => {
        setIsModalOpen(true);
        const next = new URLSearchParams(searchParams);
        next.delete('post');
        setSearchParams(next, { replace: true });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isHomeowner, searchParams, setSearchParams]);

  useEffect(() => {
    if (!isHomeowner) return;
    const handleOpenPostJob = () => setIsModalOpen(true);
    window.addEventListener('openPostJob', handleOpenPostJob);
    return () => window.removeEventListener('openPostJob', handleOpenPostJob);
  }, [isHomeowner]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const loadJobs = async () => {
      if (!user) {
        if (active) setLoading(false);
        return;
      }

      if (active) {
        setLoading(true);
        setError(null);
      }

      try {
        const userId = user._id || user.id || user.email;
        let endpoint = `${API_BASE_URL}/api/jobs/user/${encodeURIComponent(userId)}`;

        if (isHomeowner && user.email) {
          endpoint += `?email=${encodeURIComponent(user.email)}`;
        } else if (user.role === 'Job Seeker' || user.role === 'Worker') {
          endpoint = `${API_BASE_URL}/api/jobs/applied/${encodeURIComponent(userId)}`;
        }

        const res = await axios.get(endpoint, { signal: controller.signal });
        if (active) {
          setJobs(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        if (axios.isCancel(err) || err.name === 'CanceledError') return;
        console.error('Error fetching dashboard jobs:', err);
        if (active) {
          setError(
            err.response?.data?.error ||
              'Could not load your tasks. Please check your connection and try again.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadJobs();
    return () => {
      active = false;
      controller.abort();
    };
  }, [user, isHomeowner, retryCount]);

  const handleStatusUpdate = async (jobId, nextStatus) => {
    setActionError(null);
    const previousJobs = jobs;

    setJobs((prev) =>
      prev.map((j) => ((j._id || j.id) === jobId ? { ...j, status: nextStatus } : j))
    );
    setUpdatingStatusId(jobId);

    try {
      const res = await axios.patch(
        `${API_BASE_URL}/api/jobs/${jobId}/status`,
        { status: nextStatus },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );
      if (res.data && (res.data._id || res.data.id)) {
        setJobs((prev) => prev.map((j) => ((j._id || j.id) === jobId ? res.data : j)));
      }
    } catch (err) {
      console.error('Error updating job status:', err);
      setJobs(previousJobs);
      setActionError(err.response?.data?.error || 'Failed to update task status. Please try again.');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const metrics = useMemo(() => {
    const openOnlyCount = jobs.filter(
      (j) => (j.status || 'Open') === 'Open' && (j.applicants?.length || 0) === 0
    ).length;
    const inProgressCount = jobs.filter((j) =>
      isHomeowner
        ? (j.status || 'Open') === 'Open' && (j.applicants?.length || 0) > 0
        : (j.status || 'Open') === 'Open'
    ).length;
    const activeCount = jobs.filter((j) => (j.status || 'Open') === 'Open').length;
    const completedCount = jobs.filter((j) => j.status === 'Completed').length;
    const closedCount = jobs.filter((j) => j.status === 'Closed').length;
    const totalApplicants = jobs.reduce((acc, curr) => acc + (curr.applicants?.length || 0), 0);
    return {
      openOnlyCount,
      inProgressCount,
      activeCount,
      completedCount,
      closedCount,
      totalApplicants
    };
  }, [jobs, isHomeowner]);

  const filteredJobs = useMemo(() => {
    if (activeTab === 'open') {
      return jobs.filter((j) =>
        isHomeowner
          ? (j.status || 'Open') === 'Open' && (j.applicants?.length || 0) === 0
          : (j.status || 'Open') === 'Open'
      );
    }
    if (activeTab === 'in_progress') {
      return jobs.filter((j) =>
        isHomeowner
          ? (j.status || 'Open') === 'Open' && (j.applicants?.length || 0) > 0
          : j.status === 'Closed'
      );
    }
    if (activeTab === 'completed') {
      return jobs.filter((j) => j.status === 'Completed');
    }
    return jobs;
  }, [jobs, activeTab, isHomeowner]);

  const renderSkeletonList = () => (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm animate-pulse"
        >
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="space-y-2 flex-1">
              <div className="h-5 w-24 bg-stone-200 rounded-full" />
              <div className="h-6 w-2/3 bg-stone-200 rounded-lg" />
            </div>
            <div className="h-8 w-16 bg-amber-100/70 rounded-xl" />
          </div>
          <div className="h-4 w-48 bg-stone-100 rounded" />
        </div>
      ))}
    </div>
  );

  const renderErrorBanner = () => (
    <div
      role="alert"
      className="bg-white border border-red-200 rounded-2xl p-8 sm:p-10 text-center shadow-sm"
    >
      <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
        <AlertCircle size={24} />
      </div>
      <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
        Unable to load your dashboard
      </h3>
      <p className="text-sm text-slate-600 mb-5 max-w-md mx-auto">{error}</p>
      <button
        type="button"
        onClick={() => setRetryCount((c) => c + 1)}
        className="inline-flex items-center gap-2 bg-teal-700 hover:bg-teal-800 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30"
      >
        <RefreshCw size={15} />
        <span>Retry</span>
      </button>
    </div>
  );

  const renderAnimatedTabs = (tabs, layoutScope) => (
    <div className="inline-flex items-center bg-stone-200/60 p-1 rounded-xl border border-stone-200/80 self-start sm:self-auto max-w-full overflow-x-auto">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`relative px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
              isActive ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={`dashboardTab-${layoutScope}`}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 bg-white rounded-lg shadow-2xs"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
            <span
              className={`relative z-10 px-1.5 py-0.5 rounded-md text-[11px] tabular-nums ${
                isActive ? 'bg-teal-50 text-teal-800' : 'bg-stone-200/70 text-slate-600'
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );

  if (isHomeowner) {
    const tabs = [
      { id: 'all', label: 'All', count: jobs.length },
      { id: 'open', label: 'Open', count: metrics.openOnlyCount },
      { id: 'in_progress', label: 'In Progress', count: metrics.inProgressCount },
      { id: 'completed', label: 'Completed', count: metrics.completedCount }
    ];

    return (
      <div className="min-h-screen bg-stone-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          {/* Role-Aware Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 mb-2">
                Homeowner Workspace
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Welcome, {user.name}
              </h1>
              <p className="text-slate-600 text-sm sm:text-base mt-1">
                Manage your posted tasks, review applicants, and chat with helpers.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 text-white px-5 py-3 rounded-xl font-semibold text-sm sm:text-base shadow-xs hover:-translate-y-0.5 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30 self-start sm:self-auto"
            >
              <PlusCircle size={18} />
              <span>Post a Task</span>
            </button>
          </div>

          <PostJobModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            userId={user._id || user.id}
            onJobPosted={(newJob) => {
              setJobs((prev) => [newJob, ...prev]);
              if (activeTab === 'completed' || activeTab === 'in_progress') {
                setActiveTab('all');
              }
              setIsModalOpen(false);
            }}
          />

          {/* Top 3-Metric KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-8">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200/80 flex items-center gap-4">
              <div className="w-12 h-12 bg-teal-50 border border-teal-200/70 text-teal-700 rounded-2xl flex items-center justify-center flex-shrink-0">
                <FileText size={22} />
              </div>
              <div>
                <p className="text-slate-600 text-sm font-medium">Active Posts</p>
                <h3 className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                  {loading ? '—' : metrics.activeCount}
                </h3>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200/80 flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-50 border border-amber-200/70 text-amber-600 rounded-2xl flex items-center justify-center flex-shrink-0">
                <Users size={22} />
              </div>
              <div>
                <p className="text-slate-600 text-sm font-medium">Total Applicants</p>
                <h3 className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                  {loading ? '—' : metrics.totalApplicants}
                </h3>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200/80 flex items-center gap-4">
              <div className="w-12 h-12 bg-teal-50 border border-teal-200/70 text-teal-700 rounded-2xl flex items-center justify-center flex-shrink-0">
                <CheckCircle size={22} />
              </div>
              <div>
                <p className="text-slate-600 text-sm font-medium">Completed Tasks</p>
                <h3 className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                  {loading ? '—' : metrics.completedCount}
                </h3>
              </div>
            </div>
          </div>

          {actionError && (
            <div
              role="alert"
              className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <AlertCircle size={17} className="flex-shrink-0" />
                <span>{actionError}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="text-xs font-bold underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Section Header + Animated Status Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <h2 className="font-display text-xl font-bold text-slate-900">Your Posted Tasks</h2>
            {renderAnimatedTabs(tabs, 'homeowner')}
          </div>

          {/* Job List */}
          {loading ? (
            renderSkeletonList()
          ) : error ? (
            renderErrorBanner()
          ) : filteredJobs.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 sm:p-12 text-center border border-dashed border-stone-300 shadow-2xs">
              <div className="w-12 h-12 rounded-2xl bg-stone-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
                <Briefcase size={22} />
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
                {jobs.length === 0 ? "You haven't posted any tasks yet" : 'No tasks in this status'}
              </h3>
              <p className="text-sm text-slate-600 mb-5 max-w-md mx-auto">
                {jobs.length === 0
                  ? 'Post a quick household or part-time task to start receiving applications from locals.'
                  : 'Switch status tabs above or post a new task to get started.'}
              </p>
              {jobs.length === 0 && (
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center gap-2 bg-teal-700 hover:bg-teal-800 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all"
                >
                  <PlusCircle size={17} />
                  <span>Post a Task</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredJobs.map((job) => {
                const jobId = job._id || job.id;
                const isCompleted = job.status === 'Completed';
                const hasApplicants = (job.applicants?.length || 0) > 0;
                const displayStatus = isCompleted
                  ? 'Completed'
                  : job.status === 'Closed'
                  ? 'Closed'
                  : hasApplicants
                  ? 'In Progress'
                  : 'Open';
                const isUpdating = updatingStatusId === jobId;

                return (
                  <motion.div
                    key={jobId}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="bg-white rounded-2xl shadow-sm border border-stone-200/80 overflow-hidden hover:shadow-md transition-all"
                  >
                    <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {job.category && (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-100 text-slate-700 border border-stone-200/70">
                              {job.category}
                            </span>
                          )}
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              displayStatus === 'Completed'
                                ? 'bg-stone-100 text-slate-700 border border-stone-200'
                                : displayStatus === 'In Progress'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
                                : 'bg-teal-50 text-teal-800 border border-teal-200/80'
                            }`}
                          >
                            {displayStatus}
                          </span>
                        </div>

                        <h3 className="font-display font-bold text-lg text-slate-900">
                          {job.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar size={14} className="text-slate-500" />
                            {new Date(job.createdAt).toLocaleDateString()}
                          </span>
                          {job.location && (
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin size={14} className="text-teal-700" />
                              {job.location}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Users size={14} className="text-amber-600" />
                            {job.applicants?.length || 0}{' '}
                            {(job.applicants?.length || 0) === 1 ? 'Applicant' : 'Applicants'}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 flex-shrink-0">
                        <span className="font-display font-bold text-lg text-amber-800 bg-amber-50 border border-amber-200/80 px-3.5 py-1.5 rounded-xl tabular-nums">
                          ${job.price}
                        </span>

                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() =>
                            handleStatusUpdate(jobId, isCompleted ? 'Open' : 'Completed')
                          }
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                            isCompleted
                              ? 'bg-white border-stone-200 text-slate-700 hover:bg-stone-50'
                              : 'bg-teal-50 border-teal-200/80 text-teal-800 hover:bg-teal-700 hover:text-white'
                          }`}
                        >
                          {isUpdating ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : isCompleted ? (
                            <RotateCcw size={14} />
                          ) : (
                            <CheckCircle size={14} />
                          )}
                          <span>{isCompleted ? 'Reopen Task' : 'Mark Completed'}</span>
                        </button>
                      </div>
                    </div>

                    {job.applicants && job.applicants.length > 0 && (
                      <div className="px-5 sm:px-6 pb-5 pt-4 border-t border-stone-100 bg-stone-50/60">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-3">
                          Applicants ({job.applicants.length})
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {job.applicants.map((app, index) => {
                            const applicantName = app?.name || 'Job Seeker';
                            const applicantId = app?._id || app;
                            return (
                              <div
                                key={applicantId || index}
                                className="flex items-center justify-between gap-3 bg-white border border-stone-200/80 px-3.5 py-2.5 rounded-xl"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-7 h-7 rounded-full bg-teal-50 border border-teal-200/70 text-teal-800 flex items-center justify-center text-xs font-bold flex-shrink-0">
                                    {applicantName.charAt(0).toUpperCase()}
                                  </div>
                                  <span className="text-sm font-medium text-slate-800 truncate">
                                    {applicantName}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    window.dispatchEvent(
                                      new CustomEvent('openChat', {
                                        detail: {
                                          jobId,
                                          homeownerId: user._id || user.id,
                                          applicantId,
                                          jobTitle: job.title
                                        }
                                      })
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 text-xs bg-teal-50 text-teal-800 border border-teal-200/80 px-3 py-1.5 rounded-lg font-semibold hover:bg-teal-700 hover:text-white transition-colors flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                                >
                                  <MessageSquare size={13} />
                                  <span>Chat</span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Job Seeker Dashboard
  const seekerTabs = [
    { id: 'all', label: 'All', count: jobs.length },
    { id: 'open', label: 'Open', count: metrics.activeCount },
    { id: 'in_progress', label: 'In Progress', count: metrics.closedCount },
    { id: 'completed', label: 'Completed', count: metrics.completedCount }
  ];

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Role-Aware Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200/80 mb-2">
              Job Seeker Workspace
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Welcome back, {user?.name}
            </h1>
            <p className="text-slate-600 text-sm sm:text-base mt-1">
              Track your task applications and message homeowners directly.
            </p>
          </div>

          <Link
            to="/jobs"
            className="inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 text-white px-5 py-3 rounded-xl font-semibold text-sm sm:text-base shadow-xs hover:-translate-y-0.5 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30 self-start sm:self-auto"
          >
            <Search size={18} />
            <span>Browse Jobs</span>
          </Link>
        </div>

        {/* Top 3-Metric KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200/80 flex items-center gap-4">
            <div className="w-12 h-12 bg-teal-50 border border-teal-200/70 text-teal-700 rounded-2xl flex items-center justify-center flex-shrink-0">
              <FileText size={22} />
            </div>
            <div>
              <p className="text-slate-600 text-sm font-medium">Applications Sent</p>
              <h3 className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                {loading ? '—' : jobs.length}
              </h3>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200/80 flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-50 border border-amber-200/70 text-amber-600 rounded-2xl flex items-center justify-center flex-shrink-0">
              <Clock size={22} />
            </div>
            <div>
              <p className="text-slate-600 text-sm font-medium">Active / Pending</p>
              <h3 className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                {loading ? '—' : metrics.activeCount}
              </h3>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200/80 flex items-center gap-4">
            <div className="w-12 h-12 bg-teal-50 border border-teal-200/70 text-teal-700 rounded-2xl flex items-center justify-center flex-shrink-0">
              <CheckCircle size={22} />
            </div>
            <div>
              <p className="text-slate-600 text-sm font-medium">Completed Jobs</p>
              <h3 className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                {loading ? '—' : metrics.completedCount}
              </h3>
            </div>
          </div>
        </div>

        {/* Section Header + Animated Status Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h2 className="font-display text-xl font-bold text-slate-900">Your Recent Applications</h2>
          {renderAnimatedTabs(seekerTabs, 'seeker')}
        </div>

        {/* Applications List */}
        {loading ? (
          renderSkeletonList()
        ) : error ? (
          renderErrorBanner()
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 sm:p-12 text-center border border-dashed border-stone-300 shadow-2xs">
            <div className="w-12 h-12 rounded-2xl bg-stone-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
              <Search size={22} />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
              {jobs.length === 0
                ? "You haven't applied to any tasks yet"
                : 'No applications in this status'}
            </h3>
            <p className="text-sm text-slate-600 mb-5 max-w-md mx-auto">
              {jobs.length === 0
                ? 'Explore local tasks with clear upfront pay and apply in a single click.'
                : 'Try switching status tabs or browse new tasks nearby.'}
            </p>
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 bg-teal-700 hover:bg-teal-800 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all"
            >
              <Search size={17} />
              <span>Browse Jobs</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredJobs.map((job) => {
              const jobId = job._id || job.id;
              const isCompleted = job.status === 'Completed';
              const isInProgress = job.status === 'Closed';

              return (
                <motion.div
                  key={jobId}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setSelectedJob(job)}
                  className="bg-white rounded-2xl shadow-sm border border-stone-200/80 p-5 sm:p-6 hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {job.category && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-100 text-slate-700 border border-stone-200/70">
                            {job.category}
                          </span>
                        )}
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isCompleted
                              ? 'bg-teal-50 text-teal-800 border border-teal-200/80'
                              : isInProgress
                              ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
                              : 'bg-amber-50 text-amber-800 border border-amber-200/80'
                          }`}
                        >
                          {isCompleted
                            ? 'Completed'
                            : isInProgress
                            ? 'In Progress'
                            : 'Open · Pending Review'}
                        </span>
                      </div>

                      <h3 className="font-display font-bold text-lg text-slate-900">{job.title}</h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar size={14} className="text-slate-500" />
                          Posted {new Date(job.createdAt).toLocaleDateString()}
                        </span>
                        {job.location && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin size={14} className="text-teal-700" />
                            {job.location}
                          </span>
                        )}
                        {job.homeowner?.name && (
                          <span className="text-slate-700 font-medium">
                            Homeowner: {job.homeowner.name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                      <span className="font-display font-bold text-lg text-amber-800 bg-amber-50 border border-amber-200/80 px-3.5 py-1.5 rounded-xl tabular-nums">
                        ${job.price}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.dispatchEvent(
                            new CustomEvent('openChat', {
                              detail: {
                                jobId,
                                homeownerId: job.homeowner?._id || job.homeowner,
                                applicantId: user._id || user.id,
                                jobTitle: job.title
                              }
                            })
                          );
                        }}
                        className="inline-flex items-center gap-2 bg-teal-50 hover:bg-teal-700 text-teal-800 hover:text-white border border-teal-200/80 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                      >
                        <MessageSquare size={16} />
                        <span>Message Homeowner</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        <JobDetailsModal
          isOpen={!!selectedJob}
          onClose={() => setSelectedJob(null)}
          job={selectedJob}
          user={user}
        />
      </div>
    </div>
  );
};

export default Dashboard;
