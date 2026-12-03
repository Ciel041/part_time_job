import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import RoleSelection from './pages/RoleSelection';
import JobListings from './pages/JobListings';
import Dashboard from './pages/Dashboard';
import ChatBox from './components/ChatBox';

const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));

const RouteLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center bg-stone-50">
    <div className="animate-spin rounded-full h-10 w-10 border-2 border-stone-200 border-t-teal-700"></div>
  </div>
);

// Protected Route wrapper with role and admin enforcement
const ProtectedRoute = ({ children, requireRole = false, requireAdmin = false }) => {
  const { user, loading, isAdmin } = React.useContext(AuthContext);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-stone-200 border-t-teal-700"></div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const userIsAdmin = isAdmin || String(user.role || '').toLowerCase() === 'admin';

  if (requireAdmin) {
    if (!userIsAdmin) {
      return <Navigate to={user.role ? '/dashboard' : '/role-selection'} replace />;
    }
    return children;
  }

  if (userIsAdmin) {
    return <Navigate to="/admin" replace />;
  }

  if (requireRole && !user.role) {
    return <Navigate to="/role-selection" replace />;
  }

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
        <div className="min-h-screen flex flex-col bg-stone-50 text-slate-900">
          <Navbar />
          <main className="flex-grow">
            <Suspense fallback={<RouteLoader />}>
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
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin={true}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route path="/jobs" element={<JobListings />} />
              </Routes>
            </Suspense>
          </main>

          <AnimatePresence>
            {activeChat && (
              <ChatBox
                key={`${activeChat.jobId}-${activeChat.applicantId || activeChat.homeownerId}`}
                jobId={activeChat.jobId}
                homeownerId={activeChat.homeownerId}
                applicantId={activeChat.applicantId}
                jobTitle={activeChat.jobTitle}
                onClose={() => setActiveChat(null)}
              />
            )}
          </AnimatePresence>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
