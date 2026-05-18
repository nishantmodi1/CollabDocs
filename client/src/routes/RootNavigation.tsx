import { Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from '../pages/authPage/LoginPage';
import SignupPage from '../pages/authPage/SignupPage';
import HomePage from '../pages/HomePage';
import ProtectedRoute from './ProtectedRoute';
import EditorPage from '../pages/EditorPage';
import ProfilePage from '../pages/authPage/ProfilePage';

const RootNavigation = () => {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Protected routes — must be logged in */}
      <Route path="/dashboard" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
      <Route path="/editor/:id" element={<ProtectedRoute><EditorPage /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>}/>
    </Routes>
  );
};

export default RootNavigation;
