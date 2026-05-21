import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import RoleSelection from './pages/RoleSelection';

import JobListings from './pages/JobListings';
import Dashboard from './pages/Dashboard';
import ChatBox from './components/ChatBox';

// Simple Protected Route wrapper
const ProtectedRoute = ({ children, requireRole = false }) => {
  const { user, loading } = React.useContext(AuthContext);
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" />;
  if (requireRole && !user.role) return <Navigate to="/role-selection" />;
  return children;
};


function App() {
  const [activeChat, setActiveChat] = React.useState(null);

  React.useEffect(() => {
    const handleOpenChat = (e) => {
      setActiveChat(e.detail);
    };
    window.addEventListener('openChat', handleOpenChat);
    return () => window.removeEventListener('openChat', handleOpenChat);
  }, []);

  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen flex flex-col bg-gray-50">
          <Navbar />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route 
                path="/role-selection" 
                element={
                  <ProtectedRoute>
                    <RoleSelection />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/dashboard" 
                element={
                  <ProtectedRoute requireRole={true}>
                    <Dashboard />
                  </ProtectedRoute>
                } 
              />
              <Route path="/jobs" element={<JobListings />} />
            </Routes>
          </main>
          
          {activeChat && (
            <ChatBox 
              jobId={activeChat.jobId}
              homeownerId={activeChat.homeownerId}
              applicantId={activeChat.applicantId}
              jobTitle={activeChat.jobTitle}
              onClose={() => setActiveChat(null)}
            />
          )}
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
