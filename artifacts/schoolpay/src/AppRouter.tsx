import { Switch, Route } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import Home from "@/pages/home";
import Login from "@/pages/login";
import NotFound from "@/pages/not-found";

// Admin Pages
import AdminDashboard from "@/pages/admin/dashboard";
import AdminStudents from "@/pages/admin/students";

export default function AppRouter() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      
      {/* Protected Routes inside AppLayout */}
      <Route path="/admin/*">
        <ProtectedRoute role="admin">
          <AppLayout>
            <Switch>
              <Route path="/admin/dashboard" component={AdminDashboard} />
              <Route path="/admin/students" component={AdminStudents} />
              <Route component={NotFound} />
            </Switch>
          </AppLayout>
        </ProtectedRoute>
      </Route>
      
      {/* Parent Routes */}
      <Route path="/parent/*">
        <ProtectedRoute role="parent">
          <AppLayout>
            <Switch>
              <Route component={NotFound} />
            </Switch>
          </AppLayout>
        </ProtectedRoute>
      </Route>
      
      {/* Root */}
      <Route path="/">
        <ProtectedRoute>
          <Home />
        </ProtectedRoute>
      </Route>
      
      {/* Catch-all */}
      <Route component={NotFound} />
    </Switch>
  );
}
