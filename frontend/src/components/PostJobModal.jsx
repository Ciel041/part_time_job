import { useState, useContext, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Loader2, DollarSign, MapPin, Briefcase, AlertCircle } from 'lucide-react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://part-time-job.onrender.com';

const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'Cleaning',
  price: '',
  location: '',
  image: ''
};

const PostJobModal = ({ isOpen, onClose, userId, onJobPosted }) => {
  const { user } = useContext(AuthContext);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const validate = (values) => {
    const errs = {};
    if (!values.title.trim()) {
      errs.title = 'Please enter a clear task title.';
    } else if (values.title.trim().length < 3) {
      errs.title = 'Title should be at least 3 characters.';
    }

    const numericPrice = Number(values.price);
    if (!values.price || Number.isNaN(numericPrice) || numericPrice <= 0) {
      errs.price = 'Enter a pay rate greater than $0.';
    }

    if (!values.location.trim()) {
      errs.location = 'Please provide a neighborhood, city, or "Remote".';
    }

    if (!values.description.trim()) {
      errs.description = 'Please describe what needs to be done.';
    } else if (values.description.trim().length < 10) {
      errs.description = 'Add a little more detail (at least 10 characters).';
    }
    return errs;
  };

  const validationErrors = validate(formData);
  const showFieldError = (field) => (touched[field] || submitted) && validationErrors[field];

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (error) setError(null);
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const resolvedUserId = userId || user?._id || user?.id;
    if (!resolvedUserId) {
      setError('Please sign in with a valid Homeowner account before posting.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await axios.post(`${API_BASE_URL}/api/jobs`, {
        ...formData,
        title: formData.title.trim(),
        location: formData.location.trim(),
        description: formData.description.trim(),
        price: Number(formData.price),
        homeowner: resolvedUserId,
        homeownerEmail: user?.email
      });
      setFormData(INITIAL_FORM);
      setTouched({});
      setSubmitted(false);
      onJobPosted(res.data);
      onClose();
    } catch (err) {
      console.error('Error posting job:', err);
      setError(err.response?.data?.error || 'Failed to post task. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-job-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="bg-white w-full max-w-lg rounded-2xl border border-stone-200/90 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-stone-200/80 bg-stone-50/70 flex justify-between items-center flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200/80 text-teal-700 flex items-center justify-center">
                  <Briefcase size={20} />
                </div>
                <div>
                  <h2 id="post-job-title" className="font-display text-xl font-extrabold text-slate-900">
                    Post a New Task
                  </h2>
                  <p className="text-xs text-slate-600">Share task details &amp; upfront pay with locals</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-stone-200/60 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                <X size={20} />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5 overflow-y-auto flex-1">
              {error && (
                <div
                  role="alert"
                  className="p-3.5 bg-red-50 text-red-700 rounded-xl text-sm font-medium border border-red-200 flex items-center gap-2"
                >
                  <AlertCircle size={17} className="flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Task Title */}
              <div>
                <label htmlFor="task-title" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Task Title
                </label>
                <input
                  id="task-title"
                  required
                  type="text"
                  placeholder="e.g. Weekend Lawn Mowing & Edging"
                  value={formData.title}
                  onChange={(e) => handleFieldChange('title', e.target.value)}
                  onBlur={() => handleBlur('title')}
                  className={`w-full px-4 py-2.5 bg-stone-50/50 border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white outline-none transition-all ${
                    showFieldError('title')
                      ? 'border-red-400 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                      : 'border-stone-200 focus:ring-2 focus:ring-teal-500/30 focus:border-teal-700'
                  }`}
                />
                {showFieldError('title') && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{validationErrors.title}</p>
                )}
              </div>

              {/* Category + Pay Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="task-category"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="task-category"
                    value={formData.category}
                    onChange={(e) => handleFieldChange('category', e.target.value)}
                    className="w-full px-4 py-2.5 bg-stone-50/50 border border-stone-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-teal-500/30 focus:border-teal-700 outline-none transition-all cursor-pointer"
                  >
                    <option value="Cleaning">Cleaning</option>
                    <option value="Moving">Moving</option>
                    <option value="Gardening">Gardening</option>
                    <option value="Tutoring">Tutoring</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="task-price" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Pay Rate (USD)
                  </label>
                  <div className="relative">
                    <DollarSign
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                    />
                    <input
                      id="task-price"
                      required
                      type="number"
                      min="1"
                      step="1"
                      placeholder="50"
                      value={formData.price}
                      onChange={(e) => handleFieldChange('price', e.target.value)}
                      onBlur={() => handleBlur('price')}
                      className={`w-full pl-9 pr-4 py-2.5 bg-stone-50/50 border rounded-xl text-sm font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 focus:bg-white outline-none transition-all ${
                        showFieldError('price')
                          ? 'border-red-400 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                          : 'border-stone-200 focus:ring-2 focus:ring-teal-500/30 focus:border-teal-700'
                      }`}
                    />
                  </div>
                  {showFieldError('price') && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">{validationErrors.price}</p>
                  )}
                </div>
              </div>

              {/* Location */}
              <div>
                <label htmlFor="task-location" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Location
                </label>
                <div className="relative">
                  <MapPin
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    id="task-location"
                    required
                    type="text"
                    placeholder="e.g. Oakwood, Austin TX or Remote"
                    value={formData.location}
                    onChange={(e) => handleFieldChange('location', e.target.value)}
                    onBlur={() => handleBlur('location')}
                    className={`w-full pl-10 pr-4 py-2.5 bg-stone-50/50 border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white outline-none transition-all ${
                      showFieldError('location')
                        ? 'border-red-400 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                        : 'border-stone-200 focus:ring-2 focus:ring-teal-500/30 focus:border-teal-700'
                    }`}
                  />
                </div>
                {showFieldError('location') && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{validationErrors.location}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="task-description" className="block text-sm font-semibold text-slate-700">
                    Description
                  </label>
                  <span className="text-xs text-slate-600">Include tools, timing &amp; expectations</span>
                </div>
                <textarea
                  id="task-description"
                  required
                  rows="4"
                  placeholder="Describe what needs to be done, preferred timing, and whether supplies are provided..."
                  value={formData.description}
                  onChange={(e) => handleFieldChange('description', e.target.value)}
                  onBlur={() => handleBlur('description')}
                  className={`w-full px-4 py-3 bg-stone-50/50 border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white outline-none transition-all resize-none ${
                    showFieldError('description')
                      ? 'border-red-400 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
                      : 'border-stone-200 focus:ring-2 focus:ring-teal-500/30 focus:border-teal-700'
                  }`}
                />
                {showFieldError('description') && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {validationErrors.description}
                  </p>
                )}
              </div>

              {/* Sticky Footer Buttons */}
              <div className="pt-3 border-t border-stone-200/80 flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl border border-stone-200 text-slate-700 hover:bg-stone-50 font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-teal-700 hover:bg-teal-800 text-white py-3 px-6 rounded-xl font-semibold text-sm sm:text-base shadow-xs hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:hover:translate-y-0 flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      <span>Posting Task...</span>
                    </>
                  ) : (
                    <span>Post Task Now</span>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PostJobModal;
