import React, { useContext, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const Login = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Standard Login handler
  const handleStandardLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const userData = {
        email: email,
        name: email.split('@')[0], // Simple name extraction for MVP
        password: password
      };
      
      const res = await axios.post('https://part-time-job.onrender.com/api/auth/login', userData);
      login(res.data.user);
      
      if (!res.data.user.role) {
        navigate('/role-selection');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  // Anonymous Guest Login handler
  const handleGuestLogin = async () => {
    setLoading(true);
    try {
      const guestData = {
        email: `guest_${Math.floor(Math.random() * 100000)}@taskmatch.local`,
        name: 'Guest User',
        avatar: '',
      };
      
      const res = await axios.post('https://part-time-job.onrender.com/api/auth/login', guestData);
      login(res.data.user);
      
      if (!res.data.user.role) {
        navigate('/role-selection');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      // Fallback
      login({ id: Date.now().toString(), email: 'guest@taskmatch.local', name: 'Guest User', role: null });
      navigate('/role-selection');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white p-10 rounded-3xl shadow-xl border border-gray-100">
        <h2 className="text-3xl font-bold text-gray-900 mb-2 text-center">Welcome Back</h2>
        <p className="text-gray-500 mb-8 text-center">Sign in or continue as a guest to find work or hire talent.</p>
        
        <form onSubmit={handleStandardLogin} className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email / Username</label>
            <input 
              type="text" 
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Password</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
            />
          </div>
          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-2xl shadow-md transition-all font-bold text-lg disabled:opacity-70 mt-4"
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        <p className="text-center text-gray-600 text-sm mb-6">
          Don't have an account? <Link to="/signup" className="text-indigo-600 font-bold hover:underline">Sign up</Link>
        </p>

        <div className="relative flex items-center py-5">
          <div className="flex-grow border-t border-gray-200"></div>
          <span className="flex-shrink-0 mx-4 text-gray-400 text-sm">Or</span>
          <div className="flex-grow border-t border-gray-200"></div>
        </div>
        
        <button 
          onClick={handleGuestLogin}
          disabled={loading}
          className="w-full flex items-center justify-center space-x-3 bg-white border-2 border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300 px-8 py-3 rounded-2xl transition-all font-bold text-lg disabled:opacity-70"
        >
          <span>Continue as Guest</span>
        </button>
        <p className="mt-4 text-center text-xs text-gray-400">Guest accounts are temporary and will not save your data permanently.</p>
      </div>
    </div>
  );

};

export default Login;
