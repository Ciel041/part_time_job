import { useContext, useState } from 'react';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import {
  Mail,
  Lock,
  Briefcase,
  ShieldCheck,
  Loader2,
  ArrowRight,
  AlertCircle,
  User as UserIcon
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://part-time-job.onrender.com';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Login = () => {
  const { login, sessionNotice, clearSessionNotice } = useContext(AuthContext);
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState('user'); // 'user' | 'admin'
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isAdminMode = authMode === 'admin';

  const validate = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = isAdminMode
        ? 'Please enter your admin email address.'
        : 'Please enter your email or username.';
    } else if (isAdminMode && !EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Please enter your password.';
    }

    return errors;
  };

  const validationErrors = validate();
  const showFieldError = (field) => (touched[field] || submitted) && validationErrors[field];

  const handleModeSwitch = (mode) => {
    setAuthMode(mode);
    setErrorMsg('');
    setSubmitted(false);
    setTouched({});
    clearSessionNotice?.();
  };

  const routeAfterAuth = (authenticatedUser) => {
    if (String(authenticatedUser?.role || '').toLowerCase() === 'admin') {
      navigate('/admin');
    } else if (!authenticatedUser?.role) {
      navigate('/role-selection');
    } else {
      navigate('/dashboard');
    }
  };

  const handleStandardLogin = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setErrorMsg('');
    clearSessionNotice?.();

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setLoading(true);
    try {
      const endpoint = isAdminMode
        ? `${API_BASE_URL}/api/auth/admin/login`
        : `${API_BASE_URL}/api/auth/login`;

      const payload = isAdminMode
        ? { email: email.trim(), password }
        : { email: email.trim(), name: email.trim().split('@')[0], password };

      const res = await axios.post(endpoint, payload);
      login(res.data.user, res.data.token);
      routeAfterAuth(res.data.user);
    } catch (err) {
      console.error(err);
      const msg =
        err.response?.data?.error ||
        (isAdminMode
          ? 'Admin sign-in failed. Please verify your admin credentials.'
          : 'Login failed. Please check your credentials.');
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    setErrorMsg('');
    clearSessionNotice?.();
    try {
      const guestData = {
        email: `guest_${Math.floor(Math.random() * 100000)}@taskmatch.local`,
        name: 'Guest User',
        avatar: ''
      };

      const res = await axios.post(`${API_BASE_URL}/api/auth/login`, guestData);
      login(res.data.user, res.data.token);
      routeAfterAuth(res.data.user);
    } catch (err) {
      console.error(err);
      login({
        id: Date.now().toString(),
        email: 'guest@taskmatch.local',
        name: 'Guest User',
        role: null
      });
      navigate('/role-selection');
    } finally {
      setLoading(false);
    }
  };

  const bannerMessage = errorMsg || sessionNotice;

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-stone-50 via-amber-50/35 to-teal-50/35 px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="max-w-md w-full bg-white p-8 sm:p-10 rounded-2xl shadow-sm border border-stone-200/80"
      >
        <div className="flex flex-col items-center text-center mb-6">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs mb-4 ${
              isAdminMode ? 'bg-amber-600 text-white' : 'bg-teal-700 text-white'
            }`}
          >
            {isAdminMode ? <ShieldCheck size={22} /> : <Briefcase size={22} />}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {isAdminMode ? 'Admin Sign In' : 'Welcome Back'}
          </h1>
          <p className="text-slate-600 text-sm mt-1.5">
            {isAdminMode
              ? 'Sign in with your verified administrator account.'
              : 'Sign in to find neighborhood work or hire trusted local help.'}
          </p>
        </div>

        {/* User / Admin Login Switcher */}
        <div
          className="grid grid-cols-2 gap-1.5 p-1 bg-stone-100 border border-stone-200/80 rounded-xl mb-6"
          role="tablist"
          aria-label="Account login mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isAdminMode}
            onClick={() => handleModeSwitch('user')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
              !isAdminMode
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserIcon size={15} />
            <span>User Login</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isAdminMode}
            onClick={() => handleModeSwitch('admin')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
              isAdminMode
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck size={15} />
            <span>Admin Login</span>
          </button>
        </div>

        {bannerMessage && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-start gap-2"
          >
            <AlertCircle size={17} className="flex-shrink-0 mt-0.5" />
            <span>{bannerMessage}</span>
          </div>
        )}

        <form onSubmit={handleStandardLogin} noValidate className="space-y-4 mb-6">
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold text-slate-700 mb-1.5">
              {isAdminMode ? 'Admin Email' : 'Email / Username'}
            </label>
            <div className="relative">
              <Mail
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                id="login-email"
                type={isAdminMode ? 'email' : 'text'}
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                placeholder={isAdminMode ? 'admin@taskmatch.local' : 'you@example.com'}
                aria-invalid={Boolean(showFieldError('email'))}
                className={`w-full pl-10 pr-4 py-2.5 bg-stone-50/60 border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white outline-none transition-all ${
                  showFieldError('email')
                    ? 'border-red-400 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                    : 'border-stone-200 focus:ring-2 focus:ring-teal-500/30 focus:border-teal-700'
                }`}
              />
            </div>
            {showFieldError('email') && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{validationErrors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                placeholder="••••••••"
                aria-invalid={Boolean(showFieldError('password'))}
                className={`w-full pl-10 pr-4 py-2.5 bg-stone-50/60 border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white outline-none transition-all ${
                  showFieldError('password')
                    ? 'border-red-400 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                    : 'border-stone-200 focus:ring-2 focus:ring-teal-500/30 focus:border-teal-700'
                }`}
              />
            </div>
            {showFieldError('password') && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{validationErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-700 hover:bg-teal-800 text-white px-6 py-3 rounded-xl shadow-xs hover:-translate-y-0.5 transition-all font-semibold text-sm sm:text-base disabled:opacity-70 disabled:hover:translate-y-0 flex items-center justify-center gap-2 mt-2 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>{isAdminMode ? 'Signing in as Admin...' : 'Logging in...'}</span>
              </>
            ) : (
              <>
                <span>{isAdminMode ? 'Log In as Admin' : 'Log In'}</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        {!isAdminMode && (
          <>
            <div className="relative flex items-center py-3 mb-4">
              <div className="flex-grow border-t border-stone-200" />
              <span className="flex-shrink-0 mx-3 text-slate-600 text-xs font-medium uppercase tracking-wider">
                Or continue with
              </span>
              <div className="flex-grow border-t border-stone-200" />
            </div>

            <button
              type="button"
              onClick={handleGuestLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 bg-white border border-stone-200 text-slate-800 hover:bg-stone-50 hover:border-stone-300 hover:-translate-y-0.5 px-6 py-3 rounded-xl shadow-2xs transition-all font-semibold text-sm disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
            >
              <span className="w-5 h-5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center text-xs font-bold">
                G
              </span>
              <span>Continue as Guest</span>
            </button>

            <p className="mt-3 text-center text-xs text-slate-600">
              Guest sessions let you preview TaskMatch without saving permanent account data.
            </p>
          </>
        )}

        <p className="mt-6 pt-5 border-t border-stone-100 text-center text-slate-600 text-sm">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="text-teal-700 font-semibold hover:text-teal-800 hover:underline">
            Sign up
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Login;
