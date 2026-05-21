import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Briefcase, User as UserIcon, LogOut } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center space-x-2 text-primary font-bold text-xl">
            <Briefcase size={28} />
            <span>TaskMatch</span>
          </Link>

          <div className="flex items-center space-x-6">
            <Link to="/jobs" className="text-gray-600 hover:text-primary transition-colors">Browse Jobs</Link>
            
            {user ? (
              <div className="flex items-center space-x-4">
                <Link to="/dashboard" className="text-gray-600 hover:text-primary transition-colors">Dashboard</Link>
                <div className="flex items-center space-x-2 border-l pl-4">
                  <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-primary font-semibold">
                    {user.avatar ? <img src={user.avatar} alt="Avatar" className="w-full h-full rounded-full" /> : <UserIcon size={18} />}
                  </div>
                  <button onClick={handleLogout} className="text-gray-500 hover:text-red-500 transition-colors">
                    <LogOut size={20} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link to="/login" className="text-gray-600 hover:text-primary transition-colors font-medium px-2">
                  Log In
                </Link>
                <Link to="/signup" className="bg-primary text-white px-5 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium">
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
