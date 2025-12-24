import React, { useEffect } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from '@/store/authStore';
import MainLayout from '@/components/layout/MainLayout';
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';
import PatientsPage from '@/pages/PatientsPage';
import ApprovalsPage from '@/pages/ApprovalsPage';
import VisitsPage from '@/pages/VisitsPage';
import VisitDetailsPage from '@/pages/VisitDetailsPage';
import VisitEditorPage from '@/pages/VisitEditorPage';
import InvoicesPage from '@/pages/InvoicesPage';
import ReportsPage from '@/pages/ReportsPage';
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// Protected Route Component (supports optional role/permission checks)
const ProtectedRoute: React.FC<{ children: React.ReactNode; requiredRoles?: string[]; requiredPermission?: string }> = ({ children, requiredRoles, requiredPermission }) => {
  const { user, loading, hasRole, hasPermission } = useAuthStore();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRoles && !hasRole(requiredRoles)) {
    return <Navigate to="/dashboard" replace />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// Public Route Component (redirect to dashboard if already logged in)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuthStore();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

const App = () => {
  const { initialize } = useAuthStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <HashRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            } />

            {/* Protected Routes */}
            <Route path="/" element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="patients" element={<PatientsPage />} />
              <Route path="approvals" element={<ProtectedRoute requiredRoles={["admin", "branch_manager"]}><ApprovalsPage /></ProtectedRoute>} />
              <Route path="visits" element={<ProtectedRoute requiredPermission="view_visits"><VisitsPage /></ProtectedRoute>} />
              <Route path="visits/new" element={<ProtectedRoute requiredPermission="create_visits"><VisitEditorPage /></ProtectedRoute>} />
              <Route path="visits/:id" element={<ProtectedRoute requiredPermission="view_visits"><VisitDetailsPage /></ProtectedRoute>} />
              <Route path="visits/:id/edit" element={<ProtectedRoute requiredPermission="create_visits"><VisitDetailsPage /></ProtectedRoute>} />
              <Route path="billing/invoices" element={<ProtectedRoute requiredPermission="view_invoices"><InvoicesPage /></ProtectedRoute>} />
              <Route path="reports" element={<ProtectedRoute requiredPermission="view_reports"><ReportsPage /></ProtectedRoute>} />
            </Route>

            {/* Catch-all route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </HashRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
