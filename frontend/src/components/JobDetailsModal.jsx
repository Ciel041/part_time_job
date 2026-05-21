import React from 'react';
import { X, MapPin, DollarSign, Calendar, User, FileText } from 'lucide-react';

const JobDetailsModal = ({ isOpen, onClose, job, onApply, applyingTo, user }) => {
  if (!isOpen || !job) return null;

  const userId = user?._id || user?.id;
  const hasApplied = job.applicants?.includes(userId);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
        {/* Header Image */}
        <div className="h-48 relative flex-shrink-0">
          <img 
            src={job.image || 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=800&q=80'} 
            alt={job.title} 
            className="w-full h-full object-cover" 
          />
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors backdrop-blur-md"
          >
            <X size={24} />
          </button>
          <div className="absolute bottom-4 left-4 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm px-4 py-1.5 rounded-full text-sm font-bold text-primary shadow-sm">
            {job.category}
          </div>
        </div>

        {/* Content */}
        <div className="p-8 overflow-y-auto">
          <div className="flex justify-between items-start mb-6">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white leading-tight">{job.title}</h2>
            <div className="flex items-center text-green-600 font-bold text-2xl bg-green-50 dark:bg-green-900/30 px-4 py-2 rounded-2xl">
              <DollarSign size={24} />
              <span>{job.price}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="flex items-center space-x-3 text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl">
              <div className="bg-indigo-100 dark:bg-indigo-900/50 p-2 rounded-xl text-indigo-600 dark:text-indigo-400">
                <MapPin size={20} />
              </div>
              <span className="font-medium">{job.location}</span>
            </div>
            <div className="flex items-center space-x-3 text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 p-4 rounded-2xl">
              <div className="bg-blue-100 dark:bg-blue-900/50 p-2 rounded-xl text-blue-600 dark:text-blue-400">
                <Calendar size={20} />
              </div>
              <span className="font-medium">
                {new Date(job.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>

          <div className="mb-8">
            <div className="flex items-center space-x-2 mb-3 text-gray-900 dark:text-white font-bold text-lg">
              <FileText size={20} className="text-primary" />
              <h3>Task Description</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap bg-gray-50 dark:bg-gray-800/50 p-6 rounded-2xl border border-gray-100 dark:border-gray-700">
              {job.description || "No description provided."}
            </p>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center font-bold text-xl">
                {job.homeowner?.name ? job.homeowner.name.charAt(0) : 'U'}
              </div>
              <div>
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Posted by</p>
                <p className="font-bold text-gray-900 dark:text-white">{job.homeowner?.name || 'User'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 flex-shrink-0 flex gap-4">
          <button 
            onClick={(e) => onApply(e, job._id)}
            disabled={hasApplied || applyingTo === job._id}
            className={`flex-1 py-4 rounded-2xl font-bold text-lg flex items-center justify-center transition-all shadow-lg ${
              hasApplied 
                ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400 cursor-not-allowed shadow-none'
                : 'bg-primary hover:bg-indigo-700 text-white hover:shadow-primary/25 hover:-translate-y-0.5'
            }`}
          >
            {applyingTo === job._id ? (
              <span className="flex items-center"><svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> Applying...</span>
            ) : hasApplied ? (
              'Application Submitted'
            ) : (
              'Apply for this Task'
            )}
          </button>
          
          {hasApplied && (
            <button 
              onClick={() => window.dispatchEvent(new CustomEvent('openChat', { 
                detail: { jobId: job._id, homeownerId: job.homeowner?._id || job.homeowner, jobTitle: job.title } 
              }))}
              className="flex-1 py-4 bg-indigo-100 text-indigo-700 hover:bg-indigo-200 rounded-2xl font-bold text-lg flex items-center justify-center transition-all"
            >
              Message Poster
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default JobDetailsModal;
