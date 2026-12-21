import { lazy, Suspense, type ReactNode } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import Home from '../pages/Home';
import NotFound from '../pages/NotFound';
import type { UserRole } from '../types';
import { auth } from '../services/auth';

// Loaded on demand so first-time visitors do not download maps, charts and dashboards.
const Login = lazy(() => import('../pages/Login'));
const Signup = lazy(() => import('../pages/auth/Signup'));
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('../pages/auth/ResetPassword'));
const AdminOverview = lazy(() => import('../pages/AdminOverview'));
const RestaurantOverview = lazy(() => import('../pages/RestaurantOverview'));
const CustomerOverview = lazy(() => import('../pages/CustomerOverview'));
const Restaurants = lazy(() => import('../pages/Restaurants'));
const RestaurantDetail = lazy(() => import('../pages/RestaurantDetail'));
const Orders = lazy(() => import('../pages/Orders'));
const Reservations = lazy(() => import('../pages/Reservations'));
const Analytics = lazy(() => import('../pages/Analytics'));
const Reports = lazy(() => import('../pages/Reports'));
const Settings = lazy(() => import('../pages/Settings'));
const Customers = lazy(() => import('../pages/Customers'));

function getStoredRole(): UserRole | null {
  const session = auth.getSession();
  if (!session?.authenticated) return null;
  if (session.role === 'super-admin' || session.role === 'restaurant-admin' || session.role === 'customer') {
    return session.role;
  }
  return null;
}

function getStoredName(): string {
  return auth.getSession()?.username || 'Sarah Anderson';
}

function getDashboardPath(role: UserRole): string {
  if (role === 'super-admin') return '/admin';
  if (role === 'restaurant-admin') return '/restaurant';
  return '/customer';
}

function ProtectedDashboard({
  role,
  title,
  children,
}: {
  role: UserRole;
  title: string;
  children: ReactNode;
}) {
  const storedRole = getStoredRole();
  if (!storedRole) return <Navigate to="/login" replace />;
  // Keep authenticated users inside their own dashboard when a role-specific route is opened.
  if (storedRole !== role) return <Navigate to={getDashboardPath(storedRole)} replace />;

  return (
    <DashboardLayout userRole={role} userName={getStoredName()} title={title}>
      {children}
    </DashboardLayout>
  );
}

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: ReactNode;
}) {
  const storedRole = getStoredRole();
  if (!storedRole) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(storedRole)) return <Navigate to={getDashboardPath(storedRole)} replace />;

  return <>{children}</>;
}

// Public route that preserves authentication when navigating from protected areas
function PublicRoute({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh]" role="status" aria-label="Loading" />}>
    <Routes>
      <Route path="/" element={<PublicRoute><Home /></PublicRoute>} />
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
      <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
      <Route path="/reset-password" element={<PublicRoute><ResetPassword /></PublicRoute>} />
      <Route path="/restaurants" element={<PublicRoute><Restaurants /></PublicRoute>} />
      <Route path="/restaurants/:id" element={<PublicRoute><RestaurantDetail /></PublicRoute>} />

      <Route
        path="/admin"
        element={
          <ProtectedDashboard role="super-admin" title="Overview">
            <AdminOverview />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/restaurant"
        element={
          <ProtectedDashboard role="restaurant-admin" title="Overview">
            <RestaurantOverview />
          </ProtectedDashboard>
        }
      />
      <Route
        path="/customer"
        element={
          <ProtectedDashboard role="customer" title="Overview">
            <CustomerOverview />
          </ProtectedDashboard>
        }
      />

      <Route 
        path="/orders" 
        element={
          <ProtectedRoute allowedRoles={['customer', 'restaurant-admin', 'super-admin']}>
            <Orders />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/reservations" 
        element={
          <ProtectedRoute allowedRoles={['customer', 'restaurant-admin', 'super-admin']}>
            <Reservations />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/analytics" 
        element={
          <ProtectedRoute allowedRoles={['restaurant-admin', 'super-admin']}>
            <Analytics />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/reports" 
        element={
          <ProtectedRoute allowedRoles={['customer', 'restaurant-admin', 'super-admin']}>
            <Reports />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/customers" 
        element={
          <ProtectedRoute allowedRoles={['restaurant-admin', 'super-admin']}>
            <Customers />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/settings" 
        element={
          <ProtectedRoute allowedRoles={['customer', 'restaurant-admin', 'super-admin']}>
            <Settings />
          </ProtectedRoute>
        } 
      />

      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  );
}
