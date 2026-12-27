import { Suspense, lazy } from 'react';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import { CircularProgress } from '@mui/material';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';

const AppLayout = lazy(() => import('../layout/AppLayout').then((module) => ({ default: module.AppLayout })));
const Budget = lazy(() => import('../pages/Budget/Budget').then((module) => ({ default: module.Budget })));
const Dashboard = lazy(() => import('../pages/Dashboard/Dashboard').then((module) => ({ default: module.Dashboard })));
const ForgotPassword = lazy(() => import('../pages/ForgotPassword/ForgotPassword').then((module) => ({ default: module.ForgotPassword })));
const Login = lazy(() => import('../pages/Login/Login').then((module) => ({ default: module.Login })));
const Playground = lazy(() => import('../pages/Playground/Playground').then((module) => ({ default: module.Playground })));
const Register = lazy(() => import('../pages/Register/Register').then((module) => ({ default: module.Register })));
const ResetPassword = lazy(() => import('../pages/ResetPassword/ResetPassword').then((module) => ({ default: module.ResetPassword })));
const Usage = lazy(() => import('../pages/Usage/Usage').then((module) => ({ default: module.Usage })));

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/playground" element={<Playground />} />
            <Route path="/usage" element={<Usage />} />
            <Route path="/budget" element={<Budget />} />
          </Route>
        </Route>
        <Route index element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
}

function RouteLoading() {
  return (
    <main aria-live="polite" className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="flex items-center gap-4 rounded-2xl border border-slate-800 bg-surface px-5 py-4 shadow-xl shadow-black/20" role="status">
        <span className="relative flex size-10 items-center justify-center rounded-xl bg-indigo-400/10 text-indigo-200">
          <AutoAwesomeRoundedIcon fontSize="small" />
          <CircularProgress aria-label="Loading workspace" className="absolute inset-0" size={40} thickness={2} />
        </span>
        <span><span className="block text-sm font-semibold text-slate-100">Opening your workspace</span><span className="mt-0.5 block text-xs text-slate-500">Preparing your secure session</span></span>
      </div>
    </main>
  );
}
