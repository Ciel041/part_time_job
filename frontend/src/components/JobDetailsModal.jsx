import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  MapPin,
  Calendar,
  Clock,
  FileText,
  ShieldCheck,
  CheckCircle,
  Loader2,
  MessageSquare,
  AlertCircle
} from 'lucide-react';

const JobDetailsModal = ({ isOpen, onClose, job, onApply, applyingTo, user, feedback }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const userId = user?._id || user?.id;
  const hasApplied = job?.applicants?.some((a) => String(a?._id || a) === String(userId));
  const isInactive = job?.status && job.status !== 'Open';
  const homeownerName = job?.homeowner?.name || 'Local Homeowner';
  const coverImage = job?.image || job?.images?.[0];
  const isHomeownerViewer =
    user?.role === 'Homeowner' || String(user?.role || '').toLowerCase() === 'admin';

  const handleOpenChat = () => {
    if (!job) return;
    window.dispatchEvent(
      new CustomEvent('openChat', {
        detail: {
          jobId: job._id,
          homeownerId: job.homeowner?._id || job.homeowner,
          applicantId: userId,
          jobTitle: job.title
        }
      })
    );
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && job && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="bg-white w-full max-w-2xl rounded-2xl border border-stone-200/90 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Optional Image Banner if provided */}
            {coverImage && (
              <div className="h-44 sm:h-52 relative flex-shrink-0 bg-stone-100">
                <img src={coverImage} alt={job.title} className="w-full h-full object-cover" />
              </div>
            )}

            {/* Structured Header */}
            <div className="px-6 pt-6 pb-5 border-b border-stone-200/80 bg-stone-50/60 flex-shrink-0">
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200/80">
                    {job.category || 'General'}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                      job.status === 'Completed' || job.status === 'Closed'
                        ? 'bg-stone-200/80 text-slate-700'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                    }`}
                  >
                    {job.status || 'Open'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="p-2 -mt-1 -mr-1 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-stone-200/60 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <h2
                  id="job-modal-title"
                  className="font-display text-2xl sm:text-[1.7rem] font-extrabold text-slate-900 leading-tight"
                >
                  {job.title}
                </h2>

                <div className="self-start flex-shrink-0 bg-amber-50 text-amber-800 border border-amber-200/90 px-4 py-2 rounded-xl font-display font-extrabold text-xl sm:text-2xl tabular-nums shadow-2xs">
                  ${job.price}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <MapPin size={15} className="text-teal-700 flex-shrink-0" />
                  <span>{job.location || 'Local / Remote'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Clock size={15} className="text-amber-600 flex-shrink-0" />
                  <span>{isInactive ? job.status : 'Flexible schedule'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Calendar size={15} className="text-slate-500 flex-shrink-0" />
                  <span>Posted {new Date(job.createdAt).toLocaleDateString()}</span>
                </span>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {feedback && (
                <div
                  role="status"
                  className={`p-3.5 rounded-xl border text-sm font-medium flex items-center gap-2 ${
                    feedback.type === 'success'
                      ? 'bg-teal-50 border-teal-200 text-teal-900'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle size={17} className="text-teal-700 flex-shrink-0" />
                  ) : (
                    <AlertCircle size={17} className="text-red-600 flex-shrink-0" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              {/* Task Description */}
              <div>
                <div className="flex items-center gap-2 mb-2.5 text-slate-900 font-display font-bold text-base">
                  <FileText size={18} className="text-teal-700" />
                  <h3>Task Description</h3>
                </div>
                <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-5">
                  <p className="text-slate-700 text-sm sm:text-base leading-relaxed whitespace-pre-wrap">
                    {job.description || 'No description provided.'}
                  </p>
                </div>
              </div>

              {/* Homeowner Info Card */}
              <div className="bg-white border border-stone-200/80 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 shadow-2xs">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-teal-700 text-white flex items-center justify-center font-display font-bold text-lg flex-shrink-0">
                    {homeownerName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Posted by Homeowner
                    </p>
                    <p className="font-display font-bold text-slate-900 text-base truncate">
                      {homeownerName}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200/70 flex-shrink-0">
                  <ShieldCheck size={14} className="text-teal-700" />
                  <span>Verified</span>
                </span>
              </div>
            </div>

            {/* Sticky Footer Actions */}
            <div className="px-6 py-4 border-t border-stone-200/80 bg-stone-50/80 flex-shrink-0 flex flex-col sm:flex-row gap-3">
              {onApply && !isHomeownerViewer && (
                <button
                  type="button"
                  onClick={(e) => onApply(e, job._id)}
                  disabled={hasApplied || isInactive || applyingTo === job._id}
                  className={`flex-1 py-3 px-5 rounded-xl font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                    hasApplied
                      ? 'bg-teal-50 text-teal-800 border border-teal-200/80 cursor-default'
                      : isInactive
                      ? 'bg-stone-200 text-slate-600 cursor-not-allowed'
                      : 'bg-teal-700 hover:bg-teal-800 text-white shadow-xs hover:-translate-y-0.5'
                  }`}
                >
                  {applyingTo === job._id ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      <span>Applying...</span>
                    </>
                  ) : hasApplied ? (
                    <>
                      <CheckCircle size={18} />
                      <span>Application Submitted</span>
                    </>
                  ) : isInactive ? (
                    <span>{job.status === 'Completed' ? 'Task Completed' : 'Applications Closed'}</span>
                  ) : (
                    <span>Apply for this Task</span>
                  )}
                </button>
              )}

              {hasApplied && (
                <button
                  type="button"
                  onClick={handleOpenChat}
                  className="flex-1 py-3 px-5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/90 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                >
                  <MessageSquare size={18} />
                  <span>Message Poster</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default JobDetailsModal;
