import React, { useContext, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Home, Briefcase } from 'lucide-react';

const RoleSelection = () => {
  const { user, updateRole } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleRoleSelect = async (role) => {
    setLoading(true);
    try {
      if (user.id !== '1') { // Real backend
        await axios.post('https://part-time-job.onrender.com/api/auth/select-role', { userId: user._id, role });
      }
      updateRole(role);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      // Fallback
      updateRole(role);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-3xl w-full bg-white p-10 rounded-3xl shadow-xl text-center">
        <h2 className="text-4xl font-extrabold text-gray-900 mb-4">How do you want to use TaskMatch?</h2>
        <p className="text-lg text-gray-500 mb-10">Select your account type to continue.</p>
        
        <div className="grid md:grid-cols-2 gap-6">
          <button 
            onClick={() => handleRoleSelect('Homeowner')}
            disabled={loading}
            className="group relative flex flex-col items-center p-8 border-2 border-gray-200 rounded-2xl hover:border-primary hover:bg-indigo-50 transition-all duration-300"
          >
            <div className="w-20 h-20 bg-indigo-100 text-primary rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Home size={40} />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Homeowner</h3>
            <p className="text-gray-500 text-sm">I want to post tasks and hire local talent.</p>
            <div className="mt-6 bg-primary text-white px-6 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity font-medium">
              Continue as Homeowner
            </div>
          </button>

          <button 
            onClick={() => handleRoleSelect('Worker')}
            disabled={loading}
            className="group relative flex flex-col items-center p-8 border-2 border-gray-200 rounded-2xl hover:border-secondary hover:bg-emerald-50 transition-all duration-300"
          >
            <div className="w-20 h-20 bg-emerald-100 text-secondary rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Briefcase size={40} />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Job Seeker</h3>
            <p className="text-gray-500 text-sm">I want to find tasks and earn money.</p>
            <div className="mt-6 bg-secondary text-white px-6 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity font-medium">
              Continue as Job Seeker
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoleSelection;
