import { useContext, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import {
  Briefcase,
  User as UserIcon,
  LogOut,
  Menu,
  X,
  Home,
  LayoutDashboard,
  Search,
  ShieldCheck,
  PlusCircle
} from 'lucide-react';

const Navbar = () => {
  const { user, isAdmin, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const userIsAdmin = isAdmin || String(user?.role || '').toLowerCase() === 'admin';
  const isHomeowner = user?.role === 'Homeowner';

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const handlePostTaskClick = () => {
    setMobileMenuOpen(false);
    if (location.pathname === '/dashboard') {
      window.dispatchEvent(new CustomEvent('openPostJob'));
    } else {
      navigate('/dashboard?post=1');
    }
  };

  const isActive = (path) => location.pathname === path;

  const getRoleBadge = () => {
    if (!user) return null;
    if (userIsAdmin) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] lg:text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300/80 whitespace-nowrap">
          <ShieldCheck size={12} className="text-amber-700" />
          Admin
        </span>
      );
    }
    if (isHomeowner) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] lg:text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 whitespace-nowrap">
          <Home size={12} className="text-amber-600" />
          Homeowner
        </span>
      );
    }
    if (user.role === 'Worker' || user.role === 'Job Seeker') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] lg:text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200/80 whitespace-nowrap">
          <Briefcase size={12} className="text-teal-700" />
          Job Seeker
        </span>
      );
    }
    return (
      <Link
        to="/role-selection"
        onClick={() => setMobileMenuOpen(false)}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] lg:text-xs font-semibold bg-stone-100 text-slate-700 border border-stone-200 hover:bg-stone-200/70 transition-colors whitespace-nowrap"
      >
        Choose Role
      </Link>
    );
  };

  const primaryWorkspacePath = userIsAdmin ? '/admin' : '/dashboard';
  const primaryWorkspaceLabel = userIsAdmin ? 'Admin' : 'Dashboard';

  return (
    <nav className="bg-white/85 backdrop-blur-md border-b border-stone-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Brand Logo */}
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 group focus:outline-none focus:ring-2 focus:ring-teal-500/30 rounded-xl px-1 py-1 -ml-1"
          >
            <div className="w-9 h-9 rounded-xl bg-teal-700 group-hover:bg-teal-800 text-white flex items-center justify-center shadow-xs transition-colors">
              <Briefcase size={18} strokeWidth={2.2} />
            </div>
            <span className="font-display font-extrabold text-xl tracking-tight text-slate-900">
              Task<span className="text-teal-700">Match</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1.5 lg:gap-2">
            <Link
              to="/jobs"
              className={`relative px-2.5 lg:px-3.5 py-2 rounded-xl text-xs lg:text-sm font-medium transition-all flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                isActive('/jobs')
                  ? 'bg-teal-50 text-teal-800 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-stone-100/80'
              }`}
            >
              <Search size={15} />
              <span>Browse Jobs</span>
              {isActive('/jobs') && (
                <span className="absolute bottom-0.5 left-2.5 right-2.5 lg:left-3.5 lg:right-3.5 h-0.5 bg-teal-700 rounded-full" />
              )}
            </Link>

            {user ? (
              <>
                <Link
                  to={primaryWorkspacePath}
                  className={`relative px-2.5 lg:px-3.5 py-2 rounded-xl text-xs lg:text-sm font-medium transition-all flex items-center gap-1.5 whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                    isActive(primaryWorkspacePath)
                      ? 'bg-teal-50 text-teal-800 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-stone-100/80'
                  }`}
                >
                  {userIsAdmin ? <ShieldCheck size={15} /> : <LayoutDashboard size={15} />}
                  <span>{primaryWorkspaceLabel}</span>
                  {isActive(primaryWorkspacePath) && (
                    <span className="absolute bottom-0.5 left-2.5 right-2.5 lg:left-3.5 lg:right-3.5 h-0.5 bg-teal-700 rounded-full" />
                  )}
                </Link>

                {isHomeowner && (
                  <button
                    type="button"
                    onClick={handlePostTaskClick}
                    className="inline-flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white px-3 lg:px-3.5 py-2 rounded-xl text-xs lg:text-sm font-semibold shadow-xs hover:-translate-y-0.5 transition-all whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-teal-500/30 ml-0.5 lg:ml-1"
                  >
                    <PlusCircle size={15} />
                    <span>Post a Task</span>
                  </button>
                )}

                <div className="flex items-center gap-2 lg:gap-3 border-l border-stone-200 pl-2.5 lg:pl-4 ml-1 lg:ml-2">
                  {getRoleBadge()}

                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-teal-50 border border-teal-200/70 rounded-full flex items-center justify-center text-teal-800 font-semibold text-sm overflow-hidden">
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.name || 'User avatar'}
                          className="w-full h-full object-cover"
                        />
                      ) : user.name ? (
                        <span>{user.name.charAt(0).toUpperCase()}</span>
                      ) : (
                        <UserIcon size={16} />
                      )}
                    </div>
                    {user.name && (
                      <span className="hidden xl:inline text-sm font-medium text-slate-700 max-w-[130px] truncate">
                        {user.name}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Log out"
                    title="Log out"
                    className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  >
                    <LogOut size={18} />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2.5 ml-3 pl-3 border-l border-stone-200">
                <Link
                  to="/login"
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                    isActive('/login')
                      ? 'bg-stone-100 text-slate-900'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-stone-100/80'
                  }`}
                >
                  Log In
                </Link>
                <Link
                  to="/signup"
                  className="bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-xs hover:-translate-y-0.5 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="md:hidden flex items-center gap-2">
            {user && getRoleBadge()}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-stone-100 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* Animated Mobile Dropdown Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="md:hidden overflow-hidden border-t border-stone-200/80 bg-white/95 backdrop-blur-md shadow-sm"
          >
            <div className="px-4 py-4 space-y-2">
              <Link
                to="/jobs"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive('/jobs')
                    ? 'bg-teal-50 text-teal-800 font-semibold'
                    : 'text-slate-700 hover:bg-stone-100'
                }`}
              >
                <Search size={17} />
                <span>Browse Jobs</span>
              </Link>

              {user ? (
                <>
                  <Link
                    to={primaryWorkspacePath}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive(primaryWorkspacePath)
                        ? 'bg-teal-50 text-teal-800 font-semibold'
                        : 'text-slate-700 hover:bg-stone-100'
                    }`}
                  >
                    {userIsAdmin ? <ShieldCheck size={17} /> : <LayoutDashboard size={17} />}
                    <span>{primaryWorkspaceLabel}</span>
                  </Link>

                  {isHomeowner && (
                    <button
                      type="button"
                      onClick={handlePostTaskClick}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors"
                    >
                      <PlusCircle size={17} />
                      <span>Post a Task</span>
                    </button>
                  )}

                  <div className="pt-3 mt-2 border-t border-stone-200/80 flex items-center justify-between gap-3 px-1">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 bg-teal-50 border border-teal-200/70 rounded-full flex items-center justify-center text-teal-800 font-semibold text-sm flex-shrink-0 overflow-hidden">
                        {user.avatar ? (
                          <img
                            src={user.avatar}
                            alt={user.name || 'User avatar'}
                            className="w-full h-full object-cover"
                          />
                        ) : user.name ? (
                          <span>{user.name.charAt(0).toUpperCase()}</span>
                        ) : (
                          <UserIcon size={16} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {user.name || 'Neighbor'}
                        </p>
                        {user.email && (
                          <p className="text-xs text-slate-600 truncate">{user.email}</p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 transition-colors flex-shrink-0"
                    >
                      <LogOut size={15} />
                      <span>Log Out</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="pt-3 mt-2 border-t border-stone-200/80 grid grid-cols-2 gap-2.5">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center px-4 py-2.5 rounded-xl border border-stone-200 text-slate-700 font-semibold text-sm hover:bg-stone-50 transition-colors"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition-colors"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
