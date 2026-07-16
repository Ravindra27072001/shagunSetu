import { Navigate, useLocation } from 'react-router-dom';
import { getToken } from '../utils/authStorage.js';

export default function PrivateRoute({ children, adminOnly }) {
  const location = useLocation();
  const token = getToken();

  if (!token) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (adminOnly) {
    try {
      const raw = localStorage.getItem('shagunsetu_user');
      const u = raw ? JSON.parse(raw) : null;
      if (u?.role !== 'admin') {
        return <Navigate to="/home" replace />;
      }
    } catch {
      return <Navigate to="/home" replace />;
    }
  }

  return children;
}
