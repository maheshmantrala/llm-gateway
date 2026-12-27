import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getAuthRedirectTarget } from '../utils/routeRedirect';

export function PublicRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    return <Navigate replace to={getAuthRedirectTarget(location.state)} />;
  }

  return <Outlet />;
}
