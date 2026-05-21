import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { PlusCircle, Clock, CheckCircle, FileText } from 'lucide-react';
import PostJobModal from '../components/PostJobModal';
import axios from 'axios';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchJobs = async () => {
    if (!user) {
      console.log('Dashboard: No user found, skipping fetch');
      return;
    }
    try {
      const userId = user._id || user.id || user.email;
      console.log('Dashboard: Fetching jobs for identifier:', userId);
      
      let endpoint = `https://part-time-job.onrender.com/api/jobs/user/${userId}`;
      if (user.role === 'Job Seeker' || user.role === 'Worker') {
        endpoint = `https://part-time-job.onrender.com/api/jobs/applied/${userId}`;
      }
      
      const res = await axios.get(endpoint);
      console.log('Dashboard: Jobs fetched:', res.data.length);
      setJobs(res.data);
    } catch (err) {
      console.error('Error fetching jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [user]);

  if (user?.role === 'Homeowner') {
    const activePosts = jobs.filter(j => j.status !== 'Completed').length;
    const totalApplicants = jobs.reduce((acc, curr) => acc + (curr.applicants?.length || 0), 0);
    const completedTasks = jobs.filter(j => j.status === 'Completed').length;

    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Welcome, {user.name}</h1>
            <p className="text-gray-500">Manage your posted tasks and review applicants.</p>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-primary text-white px-6 py-3 rounded-xl font-medium flex items-center space-x-2 hover:bg-indigo-700 transition-colors"
          >
            <PlusCircle size={20} />
            <span>Post a New Task</span>
          </button>
        </div>

        <PostJobModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          userId={user._id || user.id} 
          onJobPosted={(newJob) => {
            setJobs([newJob, ...jobs]);
            setIsModalOpen(false);
          }}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
              <FileText size={24} />
            </div>
            <div>
              <p className="text-gray-500 text-sm font-medium">Active Posts</p>
              <h3 className="text-2xl font-bold">{loading ? '...' : activePosts}</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
            <div className="w-12 h-12 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center">
              <Clock size={24} />
            </div>
            <div>
              <p className="text-gray-500 text-sm font-medium">Total Applicants</p>
              <h3 className="text-2xl font-bold">{loading ? '...' : totalApplicants}</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
            <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
              <CheckCircle size={24} />
            </div>
            <div>
              <p className="text-gray-500 text-sm font-medium">Completed Tasks</p>
              <h3 className="text-2xl font-bold">{loading ? '...' : completedTasks}</h3>
            </div>
          </div>
        </div>

        <h2 className="text-xl font-bold mb-4">Your Recent Posts</h2>
        {jobs.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-dashed border-gray-300">
            <p className="text-gray-500">You haven't posted any tasks yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map(job => (
              <div key={job._id || job.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                  <h3 className="font-semibold text-lg">{job.title}</h3>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    job.status === 'Completed' ? 'bg-gray-100 text-gray-700' : 'bg-green-100 text-green-700'
                  }`}>
                    {job.status || 'Open'}
                  </span>
                </div>
                <div className="p-6 text-gray-500 flex justify-between items-center">
                  <span>{new Date(job.createdAt).toLocaleDateString()} • {job.applicants?.length || 0} Applicants</span>
                  <span className="font-bold text-gray-900">${job.price}</span>
                </div>
                {job.applicants && job.applicants.length > 0 && (
                  <div className="px-6 pb-6 pt-0">
                    <p className="text-sm font-semibold mb-2 text-gray-700">Applicants:</p>
                    <div className="space-y-2">
                      {job.applicants.map(app => (
                        <div key={app._id} className="flex justify-between items-center bg-gray-50 p-2 rounded-lg">
                          <span className="text-sm font-medium">{app.name || 'Job Seeker'}</span>
                          <button 
                            onClick={() => window.dispatchEvent(new CustomEvent('openChat', { 
                              detail: { jobId: job._id || job.id, homeownerId: user._id || user.id, applicantId: app._id || app, jobTitle: job.title } 
                            }))}
                            className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full font-bold hover:bg-indigo-200 transition-colors"
                          >
                            Chat
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Welcome back, {user?.name}</h1>
        <p className="text-gray-500">Track your applications and upcoming tasks.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
            <FileText size={24} />
          </div>
          <div>
            <p className="text-gray-500 text-sm font-medium">Applications Sent</p>
            <h3 className="text-2xl font-bold">{loading ? '...' : jobs.length}</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="w-12 h-12 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-gray-500 text-sm font-medium">Interviews/Pending</p>
            <h3 className="text-2xl font-bold">{loading ? '...' : jobs.filter(j => j.status !== 'Completed').length}</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-gray-500 text-sm font-medium">Completed Jobs</p>
            <h3 className="text-2xl font-bold">{loading ? '...' : jobs.filter(j => j.status === 'Completed').length}</h3>
          </div>
        </div>
      </div>

      <h2 className="text-xl font-bold mb-4">Your Recent Applications</h2>
      {jobs.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-dashed border-gray-300">
          <p className="text-gray-500">You haven't applied to any tasks yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map(job => (
            <div key={job._id || job.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <h3 className="font-semibold text-lg">{job.title}</h3>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  job.status === 'Completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {job.status === 'Completed' ? 'Completed' : 'Pending Review'}
                </span>
              </div>
              <div className="p-6 text-gray-500 flex justify-between items-center">
                <span>Posted on {new Date(job.createdAt).toLocaleDateString()}</span>
                <span className="font-bold text-gray-900">${job.price}</span>
              </div>
              <div className="px-6 pb-6">
                <button 
                  onClick={() => window.dispatchEvent(new CustomEvent('openChat', { 
                    detail: { jobId: job._id || job.id, homeownerId: job.homeowner?._id || job.homeowner, applicantId: user._id || user.id, jobTitle: job.title } 
                  }))}
                  className="w-full text-sm bg-indigo-50 text-indigo-700 py-3 rounded-xl font-bold hover:bg-indigo-100 transition-colors"
                >
                  Message Homeowner
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
