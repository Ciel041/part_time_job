import { useContext, useState } from 'react';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Navigate } from 'react-router-dom';
import axios from 'axios';
import { Home, Briefcase, Check, ArrowRight, Loader2, AlertCircle } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://part-time-job.onrender.com';

const ROLES = [
  {
    value: 'Homeowner',
    title: 'Homeowner',
    subtitle: 'I want to post tasks and hire reliable local help.',
    icon: Home,
    accent: 'amber',
    bullets: [
      'Post tasks with upfront pricing in minutes',
      'Review applicants from your neighborhood',
      'Coordinate timing via direct task chat'
    ]
  },
  {
    value: 'Worker',
    title: 'Job Seeker',
    subtitle: 'I want to browse flexible tasks and earn money nearby.',
    icon: Briefcase,
    accent: 'teal',
    bullets: [
      'Filter local jobs by category and budget',
      'Apply in one click with zero hidden fees',
      'Track applications and chat with homeowners'
    ]
  }
];

const RoleSelection = () => {
  const { user, token, isAdmin, updateRole } = useContext(AuthContext);
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState(
    user?.role === 'Homeowner' || user?.role === 'Worker' ? user.role : null
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (isAdmin || String(user?.role || '').toLowerCase() === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  const handleContinue = async () => {
    if (!selectedRole || !['Homeowner', 'Worker'].includes(selectedRole)) return;
    setLoading(true);
    setErrorMsg('');

    try {
      if (user?.id !== '1') {
        const res = await axios.post(
          `${API_BASE_URL}/api/auth/select-role`,
          { userId: user._id || user.id, role: selectedRole },
          token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
        );
        updateRole(res.data?.user?.role || selectedRole, res.data?.token);
      } else {
        updateRole(selectedRole);
      }
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      if (err.response) {
        setErrorMsg(err.response?.data?.error || 'Could not update your role. Please try again.');
        return;
      }
      updateRole(selectedRole);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const selectedLabel =
    selectedRole === 'Homeowner'
      ? 'Continue as Homeowner'
      : selectedRole === 'Worker'
      ? 'Continue as Job Seeker'
      : 'Select a Role to Continue';

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-stone-50 via-amber-50/35 to-teal-50/35 px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="max-w-3xl w-full bg-white p-6 sm:p-10 rounded-2xl shadow-sm border border-stone-200/80"
      >
        <div className="text-center max-w-xl mx-auto mb-8">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200/80 mb-3">
            One last step
          </span>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2.5">
            How will you use TaskMatch?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Choose your workspace experience to get tailored tools and dashboards.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-start gap-2"
          >
            <AlertCircle size={17} className="flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-5 mb-8">
          {ROLES.map((role) => {
            const Icon = role.icon;
            const isSelected = selectedRole === role.value;
            const isAmber = role.accent === 'amber';

            return (
              <button
                key={role.value}
                type="button"
                onClick={() => {
                  setSelectedRole(role.value);
                  if (errorMsg) setErrorMsg('');
                }}
                disabled={loading}
                aria-pressed={isSelected}
                className={`relative text-left flex flex-col p-6 sm:p-7 rounded-2xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                  isSelected
                    ? 'border-teal-700 ring-2 ring-teal-700/20 bg-teal-50/30 shadow-md -translate-y-0.5'
                    : 'border-stone-200/90 bg-white hover:border-stone-300 hover:-translate-y-0.5 shadow-2xs'
                }`}
              >
                <span
                  className={`absolute top-5 right-5 w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                    isSelected
                      ? 'bg-teal-700 text-white scale-100'
                      : 'border border-stone-300 bg-white text-transparent'
                  }`}
                >
                  <Check size={14} strokeWidth={3} />
                </span>

                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-5 border ${
                    isAmber
                      ? 'bg-amber-50 text-amber-600 border-amber-200/80'
                      : 'bg-teal-50 text-teal-700 border-teal-200/80'
                  }`}
                >
                  <Icon size={26} />
                </div>

                <h2 className="font-display text-xl font-bold text-slate-900 mb-1.5">
                  {role.title}
                </h2>
                <p className="text-sm text-slate-600 mb-5 leading-relaxed">{role.subtitle}</p>

                <ul className="space-y-2.5 mt-auto pt-4 border-t border-stone-100">
                  {role.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                      <Check
                        size={15}
                        className={`flex-shrink-0 mt-0.5 ${
                          isAmber ? 'text-amber-500' : 'text-teal-700'
                        }`}
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={handleContinue}
            disabled={!selectedRole || loading}
            className="w-full sm:w-auto sm:min-w-[260px] inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 disabled:bg-stone-200 disabled:text-slate-700 text-white px-8 py-3.5 rounded-xl font-semibold text-sm sm:text-base shadow-xs hover:-translate-y-0.5 disabled:hover:translate-y-0 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Saving choice...</span>
              </>
            ) : (
              <>
                <span>{selectedLabel}</span>
                {selectedRole && <ArrowRight size={17} />}
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default RoleSelection;
