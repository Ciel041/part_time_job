import { useContext, useState } from 'react';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { User, Mail, Lock, Briefcase, Loader2, ArrowRight, AlertCircle } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://part-time-job.onrender.com';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Signup = () => {
  const { login, clearSessionNotice } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const validate = () => {
    const errors = {};
    if (!name.trim()) {
      errors.name = 'Please enter your full name.';
    } else if (name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }

    if (!email.trim()) {
      errors.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Please create a password.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    return errors;
  };

  const validationErrors = validate();
  const showFieldError = (field) => (touched[field] || submitted) && validationErrors[field];

  const handleSignup = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setErrorMsg('');
    clearSessionNotice?.();

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setLoading(true);
    try {
      const userData = {
        name: name.trim(),
        email: email.trim(),
        password
      };

      const res = await axios.post(`${API_BASE_URL}/api/auth/register`, userData);
      login(res.data.user, res.data.token);

      navigate('/role-selection');
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.error || 'Registration failed. Please try again.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-stone-50 via-amber-50/35 to-teal-50/35 px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="max-w-md w-full bg-white p-8 sm:p-10 rounded-2xl shadow-sm border border-stone-200/80"
      >
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-12 h-12 rounded-2xl bg-teal-700 text-white flex items-center justify-center shadow-xs mb-4">
            <Briefcase size={22} />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Create an Account
          </h1>
          <p className="text-slate-600 text-sm mt-1.5">
            Join your local TaskMatch community to post tasks or earn nearby.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-start gap-2"
          >
            <AlertCircle size={17} className="flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSignup} noValidate className="space-y-4">
          <div>
            <label htmlFor="signup-name" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                id="signup-name"
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                placeholder="Maya Lin"
                aria-invalid={Boolean(showFieldError('name'))}
                className={`w-full pl-10 pr-4 py-2.5 bg-stone-50/60 border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white outline-none transition-all ${
                  showFieldError('name')
                    ? 'border-red-400 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                    : 'border-stone-200 focus:ring-2 focus:ring-teal-500/30 focus:border-teal-700'
                }`}
              />
            </div>
            {showFieldError('name') && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{validationErrors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                placeholder="you@example.com"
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
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="signup-password" className="block text-sm font-semibold text-slate-700">
                Password
              </label>
              <span className="text-xs text-slate-600">Min. 6 characters</span>
            </div>
            <div className="relative">
              <Lock
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                id="signup-password"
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
                <span>Creating account...</span>
              </>
            ) : (
              <>
                <span>Create Account</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 pt-5 border-t border-stone-100 text-center text-slate-600 text-sm">
          Already have an account?{' '}
          <Link to="/login" className="text-teal-700 font-semibold hover:text-teal-800 hover:underline">
            Log in
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Signup;
