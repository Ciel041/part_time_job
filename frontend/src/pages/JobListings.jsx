import React, { useState, useEffect, useContext } from 'react';
import { Search, MapPin, DollarSign, Filter, Loader2, CheckCircle } from 'lucide-react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import JobDetailsModal from '../components/JobDetailsModal';

const JobListings = () => {
  const { user } = useContext(AuthContext);
  const [searchTerm, setSearchTerm] = useState('');
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState(200);
  const [applyingTo, setApplyingTo] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  
  const handleApply = async (e, jobId) => {
    e.stopPropagation(); // Prevent card click if we add one later
    
    if (!user) {
      alert("Please log in to apply for tasks.");
      return;
    }
    if (user.role === 'Homeowner') {
      alert("Homeowners cannot apply for tasks. Please log in as a Job Seeker.");
      return;
    }
    
    setApplyingTo(jobId);
    try {
      const userId = user._id || user.id;
      await axios.post(`https://part-time-job.onrender.com/api/jobs/${jobId}/apply`, { userId });
      
      // Update local state to reflect the application
      setJobs(jobs.map(job => {
        if (job._id === jobId) {
          return { ...job, applicants: [...(job.applicants || []), userId] };
        }
        return job;
      }));
    } catch (err) {
      console.error('Error applying:', err);
      alert('Failed to apply. Please try again.');
    } finally {
      setApplyingTo(null);
    }
  };
  
  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      try {
        const params = {};
        if (searchTerm) params.search = searchTerm;
        if (category !== 'All') params.category = category;
        if (maxPrice < 200) params.maxPrice = maxPrice;
        
        const res = await axios.get('https://part-time-job.onrender.com/api/jobs', { params });
        setJobs(res.data);
        setError(null);
      } catch (err) {
        console.error('Error fetching jobs:', err);
        setError('Failed to load jobs. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    const delayDebounceFn = setTimeout(() => {
      fetchJobs();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, category, maxPrice]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col md:flex-row gap-8">
      {/* Sidebar Filters */}
      <aside className="w-full md:w-64 flex-shrink-0">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 sticky top-24">
          <div className="flex items-center space-x-2 mb-6 text-gray-900 font-bold text-lg">
            <Filter size={20} />
            <span>Filters</span>
          </div>
          
          <div className="mb-6">
            <h4 className="font-semibold text-gray-700 mb-3">Category</h4>
            <div className="space-y-2">
              {['All', 'Cleaning', 'Moving', 'Gardening', 'Tutoring'].map(cat => (
                <label key={cat} className="flex items-center space-x-2 text-gray-600 cursor-pointer">
                  <input 
                    type="radio" 
                    name="category"
                    checked={category === cat}
                    onChange={() => setCategory(cat)}
                    className="rounded-full text-primary focus:ring-primary" 
                  />
                  <span>{cat}</span>
                </label>
              ))}
            </div>
          </div>
          
          <div className="mb-6">
            <div className="flex justify-between items-center mb-3">
              <h4 className="font-semibold text-gray-700">Max Price</h4>
              <span className="text-primary font-bold bg-primary/10 px-2 py-1 rounded-lg text-sm">
                {maxPrice === 200 ? '$200+' : `$${maxPrice}`}
              </span>
            </div>
            <input 
              type="range" 
              className="w-full accent-primary h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer" 
              min="10" 
              max="200"
              step="10"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
            />
            <div className="flex justify-between text-xs text-gray-400 mt-2 font-medium">
              <span>$10</span>
              <span>$100</span>
              <span>$200+</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1">
        {/* Search & Sort */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input 
              type="text" 
              placeholder="Search tasks..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>
          <select className="border border-gray-200 rounded-xl px-4 py-2 bg-white text-gray-700 focus:outline-none">
            <option>Most Relevant</option>
            <option>Newest First</option>
            <option>Price: Low to High</option>
            <option>Price: High to Low</option>
          </select>
        </div>

        {/* Job Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-500">
            <Loader2 className="animate-spin mb-4" size={48} />
            <p className="text-lg font-medium">Fetching the latest tasks...</p>
          </div>
        ) : error ? (
          <div className="text-center py-20 text-red-500 bg-red-50 rounded-3xl border border-red-100">
            <p className="text-xl font-bold mb-2">Oops!</p>
            <p>{error}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {jobs.length > 0 ? jobs.map(job => (
              <div 
                key={job._id} 
                onClick={() => setSelectedJob(job)}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-pointer flex flex-col"
              >
                <div className="h-48 overflow-hidden relative">
                  <img 
                    src={job.image || 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=800&q=80'} 
                    alt={job.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                  />
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-semibold text-primary">
                    {job.category}
                  </div>
                </div>
                <div className="p-5 flex flex-col flex-grow">
                  <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-2">{job.title}</h3>
                  <div className="flex items-center text-gray-500 text-sm mb-4 space-x-4">
                    <span className="flex items-center"><MapPin size={16} className="mr-1"/> {job.location}</span>
                  </div>
                  <div className="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-xs font-bold">
                        {job.homeowner?.name ? job.homeowner.name.charAt(0) : 'U'}
                      </div>
                      <span className="text-sm font-medium text-gray-700">{job.homeowner?.name || 'User'}</span>
                    </div>
                    <div className="flex items-center text-secondary font-bold text-lg">
                      <DollarSign size={18} />
                      <span>{job.price}</span>
                    </div>
                  </div>
                  
                  {/* Apply Button */}
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    {(() => {
                      const userId = user?._id || user?.id;
                      const hasApplied = job.applicants?.includes(userId);
                      
                      return (
                        <button 
                          onClick={(e) => handleApply(e, job._id)}
                          disabled={hasApplied || applyingTo === job._id}
                          className={`w-full py-3 rounded-xl font-bold flex items-center justify-center transition-colors ${
                            hasApplied 
                              ? 'bg-green-50 text-green-700 cursor-not-allowed'
                              : 'bg-primary hover:bg-indigo-700 text-white shadow-md shadow-primary/20'
                          }`}
                        >
                          {applyingTo === job._id ? (
                            <Loader2 className="animate-spin" size={20} />
                          ) : hasApplied ? (
                            <>
                              <CheckCircle size={18} className="mr-2" />
                              Applied
                            </>
                          ) : (
                            'Apply Now'
                          )}
                        </button>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )) : (
              <div className="col-span-full py-20 text-center text-gray-500">
                <Search size={48} className="mx-auto mb-4 text-gray-300" />
                <p className="text-xl font-semibold text-gray-700">No jobs found matching your search.</p>
                <p className="mt-2">Try adjusting your filters or search terms.</p>
              </div>
            )}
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
      />
    </div>
  );
};

export default JobListings;

