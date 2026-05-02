import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";

export function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: "admin" | "parent" }) {
  const { user, isLoading, isAdmin, isParent } = useAuth();
  const [, setLocation] = useLocation();

  React.useEffect(() => {
    if (!isLoading && !user) {
      setLocation("/login");
    }
    
    if (!isLoading && user) {
        if (role === "admin" && !isAdmin) {
            setLocation("/parent/dashboard");
        }
        if (role === "parent" && !isParent) {
            setLocation("/admin/dashboard");
        }
    }
  }, [user, isLoading, setLocation, role, isAdmin, isParent]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) return null;
  if (role === "admin" && !isAdmin) return null;
  if (role === "parent" && !isParent) return null;

  return <>{children}</>;
}
