import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";

type Role = "admin" | "superadmin" | "parent";

export function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: Role }) {
  const { user, isLoading, isAdmin, isSuperAdmin, isParent } = useAuth();
  const [, setLocation] = useLocation();

  React.useEffect(() => {
    if (isLoading) return;

    if (!user) {
      setLocation("/login");
      return;
    }

    if (role === "superadmin" && !isSuperAdmin) {
      setLocation(isAdmin ? "/admin/dashboard" : "/parent/dashboard");
    }
    if (role === "admin" && !isAdmin) {
      setLocation(isParent ? "/parent/dashboard" : "/login");
    }
    if (role === "parent" && !isParent) {
      setLocation(isSuperAdmin ? "/superadmin/dashboard" : "/admin/dashboard");
    }
  }, [user, isLoading, setLocation, role, isAdmin, isSuperAdmin, isParent]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) return null;
  if (role === "superadmin" && !isSuperAdmin) return null;
  if (role === "admin" && !isAdmin) return null;
  if (role === "parent" && !isParent) return null;

  return <>{children}</>;
}
