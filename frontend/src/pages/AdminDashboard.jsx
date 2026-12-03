import { useContext, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import axios from 'axios';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  CheckCircle2,
  FileText,
  Search,
  RefreshCw,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  ShieldCheck,
  Trash2,
  AlertCircle,
  Loader2,
  TrendingUp
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://part-time-job.onrender.com';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'jobs', label: 'Jobs & Moderation', icon: Briefcase }
];

const STATUS_COLORS = {
  Open: '#0F766E',
  Completed: '#D97706',
  Closed: '#64748B'
};

const AdminDashboard = () => {
  const { user, token } = useContext(AuthContext);

  const [activeSection, setActiveSection] = useState('overview'); // 'overview' | 'users' | 'jobs'
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [busyJobId, setBusyJobId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyUserId, setBusyUserId] = useState(null);

  const currentUserId = user?._id || user?.id;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const loadAdminData = async () => {
      if (active) {
        setLoading(true);
        setError(null);
      }

      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;

      try {
        const [usersRes, jobsRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/jobs/admin/users`, {
            headers,
            signal: controller.signal
          }),
          axios.get(`${API_BASE_URL}/api/jobs/admin/jobs`, {
            headers,
            signal: controller.signal
          })
        ]);

        if (active) {
          setUsers(Array.isArray(usersRes.data?.users) ? usersRes.data.users : []);
          setJobs(Array.isArray(jobsRes.data?.jobs) ? jobsRes.data.jobs : []);
        }
      } catch (err) {
        if (axios.isCancel(err) || err.name === 'CanceledError') return;
        console.error('Admin dashboard load error:', err);
        if (active) {
          setError(
            err.response?.data?.error ||
              'Failed to load admin analytics. Verify you are signed in with a valid Admin JWT and backend endpoints are reachable.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAdminData();
    return () => {
      active = false;
      controller.abort();
    };
  }, [token, retryCount]);

  // Metrics
  const kpis = useMemo(() => {
    const totalUsers = users.length;
    const activeJobs = jobs.filter((j) => (j.status || 'Open') === 'Open').length;
    const totalApplications = jobs.reduce((sum, j) => sum + (j.applicants?.length || 0), 0);
    const completedJobs = jobs.filter((j) => j.status === 'Completed').length;
    const completionRate = jobs.length > 0 ? Math.round((completedJobs / jobs.length) * 100) : 0;

    return {
      totalUsers,
      activeJobs,
      totalApplications,
      completionRate,
      completedJobs
    };
  }, [users, jobs]);

  // Recharts Data: Category breakdown
  const categoryChartData = useMemo(() => {
    const categories = ['Cleaning', 'Gardening', 'Moving', 'Tutoring', 'Other'];
    const map = new Map(categories.map((c) => [c, { category: c, jobs: 0, applications: 0 }]));

    jobs.forEach((job) => {
      const cat = categories.includes(job.category) ? job.category : 'Other';
      const entry = map.get(cat);
      entry.jobs += 1;
      entry.applications += job.applicants?.length || 0;
    });

    return Array.from(map.values());
  }, [jobs]);

  // Recharts Data: Job status distribution
  const statusChartData = useMemo(() => {
    const open = jobs.filter((j) => (j.status || 'Open') === 'Open').length;
    const completed = jobs.filter((j) => j.status === 'Completed').length;
    const closed = jobs.filter((j) => j.status === 'Closed').length;

    return [
      { name: 'Open', value: open, color: STATUS_COLORS.Open },
      { name: 'Completed', value: completed, color: STATUS_COLORS.Completed },
      { name: 'Closed', value: closed, color: STATUS_COLORS.Closed }
    ].filter((item) => item.value > 0);
  }, [jobs]);

  // Filtered tables
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'All') {
        if (roleFilter === 'Unassigned' && u.role !== null && u.role !== undefined) return false;
        if (roleFilter !== 'Unassigned' && u.role !== roleFilter) return false;
      }
      if (!q) return true;
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, searchQuery]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((j) => {
      const status = j.status || 'Open';
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        (j.title || '').toLowerCase().includes(q) ||
        (j.category || '').toLowerCase().includes(q) ||
        (j.location || '').toLowerCase().includes(q) ||
        (j.homeowner?.name || '').toLowerCase().includes(q)
      );
    });
  }, [jobs, statusFilter, searchQuery]);

  // Moderation handlers
  const handleJobStatusChange = async (jobId, nextStatus) => {
    setActionError(null);
    const prevJobs = jobs;
    setJobs((prev) => prev.map((j) => (j._id === jobId ? { ...j, status: nextStatus } : j)));
    setBusyJobId(jobId);

    try {
      const res = await axios.patch(
        `${API_BASE_URL}/api/jobs/admin/jobs/${jobId}/status`,
        { status: nextStatus },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );
      if (res.data?.job) {
        setJobs((prev) => prev.map((j) => (j._id === jobId ? res.data.job : j)));
      }
    } catch (err) {
      console.error('Admin status update error:', err);
      setJobs(prevJobs);
      setActionError(err.response?.data?.error || 'Could not update job status.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleJobDelete = async (jobId) => {
    setActionError(null);
    const prevJobs = jobs;
    setJobs((prev) => prev.filter((j) => j._id !== jobId));
    setConfirmDeleteId(null);
    setBusyJobId(jobId);

    try {
      await axios.delete(
        `${API_BASE_URL}/api/jobs/admin/jobs/${jobId}`,
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );
    } catch (err) {
      console.error('Admin delete job error:', err);
      setJobs(prevJobs);
      setActionError(err.response?.data?.error || 'Could not delete job.');
    } finally {
      setBusyJobId(null);
    }
  };

  const handleUserRoleChange = async (targetUserId, nextRoleValue) => {
    setActionError(null);
    const normalizedRole = nextRoleValue === 'Unassigned' ? null : nextRoleValue;
    const prevUsers = users;
    setUsers((prev) =>
      prev.map((u) => (u._id === targetUserId ? { ...u, role: normalizedRole } : u))
    );
    setBusyUserId(targetUserId);

    try {
      const res = await axios.patch(
        `${API_BASE_URL}/api/jobs/admin/users/${targetUserId}/role`,
        { role: normalizedRole },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );
      if (res.data?.user) {
        setUsers((prev) => prev.map((u) => (u._id === targetUserId ? res.data.user : u)));
      }
    } catch (err) {
      console.error('Admin role update error:', err);
      setUsers(prevUsers);
      setActionError(err.response?.data?.error || 'Could not update user role.');
    } finally {
      setBusyUserId(null);
    }
  };

  const kpiCards = [
    {
      label: 'Total Users',
      value: kpis.totalUsers,
      sub: `${users.filter((u) => u.role === 'Homeowner').length} Homeowners · ${
        users.filter((u) => u.role === 'Worker').length
      } Seekers`,
      icon: Users,
      accent: 'teal'
    },
    {
      label: 'Active Jobs',
      value: kpis.activeJobs,
      sub: `${jobs.length} total posted tasks`,
      icon: Briefcase,
      accent: 'amber'
    },
    {
      label: 'Applications',
      value: kpis.totalApplications,
      sub: 'Across all neighborhood tasks',
      icon: FileText,
      accent: 'teal'
    },
    {
      label: 'Completion Rate',
      value: `${kpis.completionRate}%`,
      sub: `${kpis.completedJobs} completed tasks`,
      icon: CheckCircle2,
      accent: 'amber'
    }
  ];

  const renderSidebarLinks = (isMobile = false) => (
    <nav className="space-y-1.5 px-3 py-4 flex-1">
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
        const active = activeSection === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => {
              setActiveSection(id);
              if (isMobile) setMobileDrawerOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
              active
                ? 'bg-teal-50 text-teal-800 border border-teal-200/70'
                : 'text-slate-600 hover:text-slate-900 hover:bg-stone-100/80 border border-transparent'
            } ${!isMobile && sidebarCollapsed ? 'justify-center px-2' : ''}`}
            title={!isMobile && sidebarCollapsed ? label : undefined}
          >
            <Icon size={18} className={active ? 'text-teal-700 flex-shrink-0' : 'flex-shrink-0'} />
            {(isMobile || !sidebarCollapsed) && <span className="truncate">{label}</span>}
          </button>
        );
      })}
    </nav>
  );

  const showUsersTable = activeSection === 'overview' || activeSection === 'users';
  const showJobsTable = activeSection === 'overview' || activeSection === 'jobs';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-stone-50 flex">
      {/* Collapsible White Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-white border-r border-stone-200 transition-all duration-200 flex-shrink-0 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div
          className={`h-16 px-4 border-b border-stone-200/80 flex items-center ${
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-teal-700" />
              <span className="font-display font-bold text-sm text-slate-900">Admin Console</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-stone-100 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          >
            {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        {renderSidebarLinks(false)}

        {!sidebarCollapsed && (
          <div className="p-4 m-3 rounded-2xl bg-stone-50 border border-stone-200/80">
            <p className="text-xs font-semibold text-slate-700 truncate">{user?.name || 'Admin'}</p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">{user?.email}</p>
          </div>
        )}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileDrawerOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-72 max-w-[85vw] h-full bg-white border-r border-stone-200 flex flex-col shadow-2xl"
            >
              <div className="h-16 px-4 border-b border-stone-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={18} className="text-teal-700" />
                  <span className="font-display font-bold text-base text-slate-900">
                    Admin Console
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close admin navigation"
                  className="p-2 rounded-xl text-slate-500 hover:bg-stone-100"
                >
                  <X size={18} />
                </button>
              </div>
              {renderSidebarLinks(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Responsive Top Bar */}
        <header className="bg-white border-b border-stone-200/80 px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open admin menu"
                className="lg:hidden p-2 rounded-xl border border-stone-200 text-slate-700 hover:bg-stone-50"
              >
                <Menu size={18} />
              </button>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  Marketplace Operations
                </h1>
                <p className="text-xs sm:text-sm text-slate-600">
                  Real-time overview of community users, tasks, and moderation.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter users or tasks..."
                  aria-label="Search users or tasks"
                  className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-700 transition-all"
                />
              </div>

              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                disabled={loading}
                aria-label="Refresh admin data"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 text-slate-700 text-sm font-semibold transition-colors flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin text-teal-700' : ''} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>
        </header>

        {/* Body */}
        <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
          {error && (
            <div
              role="alert"
              className="bg-white border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-base">
                    Unable to load admin data
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold self-start sm:self-auto"
              >
                <RefreshCw size={14} />
                <span>Retry</span>
              </button>
            </div>
          )}

          {actionError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-center justify-between gap-2"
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

          {/* 4 Animated KPI Analytics Cards */}
          {activeSection === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
                {kpiCards.map((card, idx) => {
                  const Icon = card.icon;
                  const isAmber = card.accent === 'amber';
                  return (
                    <motion.div
                      key={card.label}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: idx * 0.05 }}
                      className="bg-white border border-stone-200/80 rounded-2xl shadow-sm p-5 sm:p-6 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                          {card.label}
                        </p>
                        <p className="font-display text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
                          {loading ? '—' : card.value}
                        </p>
                        <p className="text-xs text-slate-600 mt-1.5 truncate">{card.sub}</p>
                      </div>

                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 border ${
                          isAmber
                            ? 'bg-amber-50 border-amber-200/80 text-amber-600'
                            : 'bg-teal-50 border-teal-200/80 text-teal-700'
                        }`}
                      >
                        <Icon size={20} />
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Recharts Analytics Section */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.15 }}
                  className="xl:col-span-7 bg-white border border-stone-200/80 rounded-2xl shadow-sm p-5 sm:p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="font-display font-bold text-lg text-slate-900">
                        Tasks &amp; Applications by Category
                      </h2>
                      <p className="text-xs text-slate-600">
                        Supply of posted jobs vs. neighborhood applicant demand
                      </p>
                    </div>
                    <TrendingUp size={18} className="text-teal-700 flex-shrink-0" />
                  </div>

                  <div className="h-[260px] w-full">
                    {loading ? (
                      <div className="h-full w-full rounded-xl bg-stone-100 animate-pulse" />
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={categoryChartData}
                          margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                          <XAxis
                            dataKey="category"
                            tick={{ fill: '#475569', fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fill: '#475569', fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#ffffff',
                              borderColor: '#e7e5e4',
                              borderRadius: '12px',
                              fontSize: '12px'
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '12px' }} />
                          <Bar
                            dataKey="jobs"
                            name="Jobs"
                            fill="#0F766E"
                            radius={[6, 6, 0, 0]}
                            maxBarSize={32}
                          />
                          <Bar
                            dataKey="applications"
                            name="Applications"
                            fill="#D97706"
                            radius={[6, 6, 0, 0]}
                            maxBarSize={32}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.2 }}
                  className="xl:col-span-5 bg-white border border-stone-200/80 rounded-2xl shadow-sm p-5 sm:p-6"
                >
                  <div className="mb-4">
                    <h2 className="font-display font-bold text-lg text-slate-900">
                      Job Status Distribution
                    </h2>
                    <p className="text-xs text-slate-600">
                      Breakdown of open, completed, and closed tasks
                    </p>
                  </div>

                  <div className="h-[260px] w-full flex items-center justify-center">
                    {loading ? (
                      <div className="h-44 w-44 rounded-full bg-stone-100 animate-pulse" />
                    ) : statusChartData.length === 0 ? (
                      <p className="text-sm text-slate-500">No jobs recorded yet.</p>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={statusChartData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="46%"
                            innerRadius={56}
                            outerRadius={86}
                            paddingAngle={3}
                          >
                            {statusChartData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#ffffff',
                              borderColor: '#e7e5e4',
                              borderRadius: '12px',
                              fontSize: '12px'
                            }}
                          />
                          <Legend verticalAlign="bottom" height={32} wrapperStyle={{ fontSize: '12px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </motion.div>
              </div>
            </>
          )}

          {/* Searchable Users Management Table */}
          {showUsersTable && (
            <section className="bg-white border border-stone-200/80 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-stone-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-lg text-slate-900">
                    Users Directory{' '}
                    <span className="text-sm font-medium text-slate-600 tabular-nums">
                      ({filteredUsers.length})
                    </span>
                  </h2>
                  <p className="text-xs text-slate-600">
                    Manage neighborhood accounts and assign roles
                  </p>
                </div>

                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  aria-label="Filter users by role"
                  className="px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                >
                  <option value="All">All Roles</option>
                  <option value="Homeowner">Homeowner</option>
                  <option value="Worker">Job Seeker</option>
                  <option value="admin">Admin</option>
                  <option value="Unassigned">Unassigned</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b border-stone-200/80 bg-stone-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      <th className="py-3 px-5">User</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Joined</th>
                      <th className="py-3 px-5 text-right">Role Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-sm">
                    {loading ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <tr key={i} className="animate-pulse">
                          <td className="py-3.5 px-5">
                            <div className="h-4 w-32 bg-stone-200 rounded" />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="h-4 w-44 bg-stone-100 rounded" />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="h-5 w-20 bg-stone-200 rounded-full" />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="h-4 w-20 bg-stone-100 rounded" />
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="h-8 w-28 bg-stone-200 rounded-lg ml-auto" />
                          </td>
                        </tr>
                      ))
                    ) : filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-slate-500 text-sm">
                          No users match your search or role filter.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const isSelf = String(u._id) === String(currentUserId);
                        const isBusy = busyUserId === u._id;
                        const roleLabel =
                          u.role === 'Worker'
                            ? 'Job Seeker'
                            : u.role === 'admin'
                            ? 'Admin'
                            : u.role || 'Unassigned';

                        return (
                          <tr key={u._id} className="hover:bg-stone-50/60 transition-colors">
                            <td className="py-3.5 px-5">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-teal-50 border border-teal-200/70 text-teal-800 flex items-center justify-center text-xs font-bold flex-shrink-0">
                                  {(u.name || 'U').charAt(0).toUpperCase()}
                                </div>
                                <span className="font-semibold text-slate-900">
                                  {u.name || 'Unnamed User'}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600">{u.email}</td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  u.role === 'admin'
                                    ? 'bg-amber-100 text-amber-900 border border-amber-300/80'
                                    : u.role === 'Homeowner'
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
                                    : u.role === 'Worker'
                                    ? 'bg-teal-50 text-teal-800 border border-teal-200/80'
                                    : 'bg-stone-100 text-slate-700 border border-stone-200'
                                }`}
                              >
                                {roleLabel}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 tabular-nums text-xs">
                              {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <div className="inline-flex items-center gap-2">
                                {isBusy && <Loader2 size={14} className="animate-spin text-teal-700" />}
                                <select
                                  aria-label={`Change role for ${u.name || u.email}`}
                                  disabled={isSelf || isBusy}
                                  value={u.role || 'Unassigned'}
                                  onChange={(e) => handleUserRoleChange(u._id, e.target.value)}
                                  className="px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-semibold text-slate-700 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                                >
                                  <option value="Homeowner">Homeowner</option>
                                  <option value="Worker">Job Seeker</option>
                                  <option value="admin">Admin</option>
                                  <option value="Unassigned">Unassigned</option>
                                </select>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Searchable Jobs Management Table */}
          {showJobsTable && (
            <section className="bg-white border border-stone-200/80 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-stone-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-lg text-slate-900">
                    Jobs &amp; Moderation{' '}
                    <span className="text-sm font-medium text-slate-600 tabular-nums">
                      ({filteredJobs.length})
                    </span>
                  </h2>
                  <p className="text-xs text-slate-600">
                    Update task status or remove flagged postings
                  </p>
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter jobs by status"
                  className="px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                >
                  <option value="All">All Statuses</option>
                  <option value="Open">Open</option>
                  <option value="Completed">Completed</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[720px]">
                  <thead>
                    <tr className="border-b border-stone-200/80 bg-stone-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      <th className="py-3 px-5">Task</th>
                      <th className="py-3 px-4">Homeowner</th>
                      <th className="py-3 px-4">Pay</th>
                      <th className="py-3 px-4">Applicants</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-5 text-right">Moderation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-sm">
                    {loading ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <tr key={i} className="animate-pulse">
                          <td className="py-3.5 px-5">
                            <div className="h-4 w-44 bg-stone-200 rounded" />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="h-4 w-28 bg-stone-100 rounded" />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="h-6 w-14 bg-amber-100/70 rounded-lg" />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="h-4 w-10 bg-stone-100 rounded" />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="h-8 w-24 bg-stone-200 rounded-lg" />
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="h-8 w-20 bg-stone-200 rounded-lg ml-auto" />
                          </td>
                        </tr>
                      ))
                    ) : filteredJobs.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-8 text-center text-slate-500 text-sm">
                          No jobs match your search or status filter.
                        </td>
                      </tr>
                    ) : (
                      filteredJobs.map((job) => {
                        const isBusy = busyJobId === job._id;
                        const isConfirming = confirmDeleteId === job._id;

                        return (
                          <tr key={job._id} className="hover:bg-stone-50/60 transition-colors">
                            <td className="py-3.5 px-5">
                              <p className="font-semibold text-slate-900 max-w-[240px] truncate">
                                {job.title}
                              </p>
                              <p className="text-xs text-slate-500">
                                {job.category} · {job.location || 'Local'}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-slate-700">
                              {job.homeowner?.name || job.homeownerEmail || 'Homeowner'}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="inline-block font-display font-bold text-xs text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-lg tabular-nums">
                                ${job.price}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-700 tabular-nums">
                              {job.applicants?.length || 0}
                            </td>
                            <td className="py-3.5 px-4">
                              <select
                                aria-label={`Change status for ${job.title}`}
                                disabled={isBusy}
                                value={job.status || 'Open'}
                                onChange={(e) => handleJobStatusChange(job._id, e.target.value)}
                                className="px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                              >
                                <option value="Open">Open</option>
                                <option value="Completed">Completed</option>
                                <option value="Closed">Closed</option>
                              </select>
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              {isConfirming ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleJobDelete(job._id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-slate-700 text-xs font-semibold"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(job._id)}
                                  aria-label={`Delete ${job.title}`}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 bg-red-50/70 hover:bg-red-100 text-xs font-semibold transition-colors"
                                >
                                  {isBusy ? (
                                    <Loader2 size={13} className="animate-spin" />
                                  ) : (
                                    <Trash2 size={13} />
                                  )}
                                  <span>Remove</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
