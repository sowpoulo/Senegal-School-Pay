import React from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  LogOut,
  LayoutDashboard,
  Users,
  Receipt,
  CreditCard,
  Bell,
  GraduationCap,
  User,
  Building2,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { user, logout, isAdmin, isSuperAdmin, isParent } = useAuth();

  const handleLogout = () => {
    logout();
    setLocation("/login");
  };

  const superAdminNav = [
    { name: "Platform Overview", href: "/superadmin/dashboard", icon: BarChart3 },
    { name: "Schools", href: "/superadmin/schools", icon: Building2 },
  ];

  const adminNav = [
    { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Students", href: "/admin/students", icon: Users },
    { name: "Fees", href: "/admin/fees", icon: Receipt },
    { name: "Payments", href: "/admin/payments", icon: CreditCard },
    { name: "Notifications", href: "/admin/notifications", icon: Bell },
  ];

  const parentNav = [
    { name: "Dashboard", href: "/parent/dashboard", icon: LayoutDashboard },
    { name: "Payments History", href: "/parent/payments", icon: Receipt },
    { name: "Pay Now", href: "/parent/pay", icon: CreditCard },
  ];

  const navItems = isSuperAdmin ? superAdminNav : isAdmin ? adminNav : isParent ? parentNav : [];

  const roleLabel = isSuperAdmin ? "Super Admin" : isAdmin ? "School Admin" : "Parent";

  return (
    <SidebarProvider>
      <div className="flex h-screen overflow-hidden bg-muted/30 w-full">
        <Sidebar className="border-r border-border bg-card">
          <SidebarHeader className="p-4 border-b border-border flex flex-row items-center gap-2">
            <div className="bg-primary text-primary-foreground p-2 rounded-md">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight text-foreground">SchoolPay</h1>
              <p className="text-xs text-muted-foreground leading-tight">{roleLabel}</p>
            </div>
          </SidebarHeader>
          <SidebarContent className="p-2">
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    onClick={() => setLocation(item.href)}
                    isActive={location === item.href || location.startsWith(item.href + "/")}
                    tooltip={item.name}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.name}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter className="p-4 border-t border-border">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground">
                <User className="h-4 w-4" />
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-medium truncate text-foreground">{user?.name}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
            </div>
            <Button variant="outline" className="w-full justify-start gap-2" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </SidebarFooter>
        </Sidebar>
        <main className="flex-1 overflow-y-auto w-full">
          <div className="p-4 md:p-8 h-full">
            <div className="md:hidden mb-4">
              <SidebarTrigger />
            </div>
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
