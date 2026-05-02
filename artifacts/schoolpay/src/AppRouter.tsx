import { Switch, Route, Redirect } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import Login from "@/pages/login";
import NotFound from "@/pages/not-found";

// Admin Pages
import AdminDashboard from "@/pages/admin/dashboard";
import AdminStudents from "@/pages/admin/students/index";
import AdminStudentNew from "@/pages/admin/students/new";
import AdminStudentDetail from "@/pages/admin/students/[id]";
import AdminFees from "@/pages/admin/fees";
import AdminPayments from "@/pages/admin/payments";
import AdminNotifications from "@/pages/admin/notifications";

// Super Admin Pages
import SuperAdminDashboard from "@/pages/superadmin/dashboard";
import SuperAdminSchools from "@/pages/superadmin/schools";

// Parent Pages
import ParentDashboard from "@/pages/parent/dashboard";
import ParentPayments from "@/pages/parent/payments";
import ParentPay from "@/pages/parent/pay";

function AdminPage({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute role="admin">
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

function SuperAdminPage({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute role="superadmin">
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

function ParentPage({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute role="parent">
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

export default function AppRouter() {
  return (
    <Switch>
      <Route path="/login" component={Login} />

      {/* Super Admin Routes */}
      <Route path="/superadmin/dashboard">
        <SuperAdminPage><SuperAdminDashboard /></SuperAdminPage>
      </Route>
      <Route path="/superadmin/schools">
        <SuperAdminPage><SuperAdminSchools /></SuperAdminPage>
      </Route>

      {/* Admin Routes — most specific first */}
      <Route path="/admin/students/new">
        <AdminPage><AdminStudentNew /></AdminPage>
      </Route>
      <Route path="/admin/students/:id">
        <AdminPage><AdminStudentDetail /></AdminPage>
      </Route>
      <Route path="/admin/students">
        <AdminPage><AdminStudents /></AdminPage>
      </Route>
      <Route path="/admin/fees">
        <AdminPage><AdminFees /></AdminPage>
      </Route>
      <Route path="/admin/payments">
        <AdminPage><AdminPayments /></AdminPage>
      </Route>
      <Route path="/admin/notifications">
        <AdminPage><AdminNotifications /></AdminPage>
      </Route>
      <Route path="/admin/dashboard">
        <AdminPage><AdminDashboard /></AdminPage>
      </Route>

      {/* Parent Routes */}
      <Route path="/parent/dashboard">
        <ParentPage><ParentDashboard /></ParentPage>
      </Route>
      <Route path="/parent/payments">
        <ParentPage><ParentPayments /></ParentPage>
      </Route>
      <Route path="/parent/pay">
        <ParentPage><ParentPay /></ParentPage>
      </Route>

      {/* Root redirect */}
      <Route path="/">
        <ProtectedRoute>
          <RootRedirect />
        </ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";
import { useLocation } from "wouter";
import React from "react";

function RootRedirect() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      setLocation("/login");
    } else if (user.role === "parent") {
      setLocation("/parent/dashboard");
    } else if (user.role === "super_admin") {
      setLocation("/superadmin/dashboard");
    } else {
      setLocation("/admin/dashboard");
    }
  }, [user, isLoading, setLocation]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
    </div>
  );
}
