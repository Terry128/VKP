import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import Navbar from './components/Navbar';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import ExamPanel from './components/ExamPanel';
import Optimizer from './components/Optimizer';

import History from './components/History';
import Results from './components/Results';
import './App.css';

function ProtectedRoute({ children, roles }) {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
      <>
        <Navbar />
        <div className="app-container">
          <Routes>
            <Route path="/login" element={
              isAuthenticated ? <Navigate to="/" replace /> : <Login />
            } />
            <Route path="/register" element={
              isAuthenticated ? <Navigate to="/" replace /> : <Register />
            } />

            <Route path="/" element={
              <ProtectedRoute><Dashboard /></ProtectedRoute>
            } />
            <Route path="/exams" element={
              <ProtectedRoute><ExamPanel /></ProtectedRoute>
            } />
            <Route path="/my-results" element={
              <ProtectedRoute roles={['student']}><Results personal /></ProtectedRoute>
            } />
            <Route path="/results" element={
              <ProtectedRoute roles={['manager', 'admin', 'teacher']}><Results /></ProtectedRoute>
            } />
            <Route path="/optimizer" element={
              <ProtectedRoute roles={['manager', 'admin', 'teacher']}>
                <Optimizer />
              </ProtectedRoute>
            } />
            <Route path="/history" element={
              <ProtectedRoute roles={['manager', 'admin', 'teacher']}>
                <History />
              </ProtectedRoute>
            } />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </>
  );
}

export default function App() {
  return (
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
  );
}
