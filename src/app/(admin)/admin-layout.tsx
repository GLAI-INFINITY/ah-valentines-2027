"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Users, MessageSquare, Flag, Shield, Settings, LogOut, ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Avatar, AvatarFallback } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";

interface AdminLayoutProps {
  children: React.ReactNode;
}

const adminNavItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/participants", label: "Participants", icon: Users },
  { href: "/admin/conversations", label: "Conversations", icon: MessageSquare },
  { href: "/admin/reports", label: "Reports", icon: Flag },
  { href: "/admin/matches", label: "Matches", icon: Shield },
  { href: "/admin/matching-rounds", label: "Matching Rounds", icon: Settings },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: FileText },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const { user, loading, isAuthenticated, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push("/auth/login?redirect=/admin");
    }
  }, [loading, isAuthenticated, router]);

  if (loading || !isAuthenticated) {
    return (
      <MainLayout>
        <div className="flex min-h-screen items-center justify-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
            <div className="h-8 w-8 border-4 border-burgundy-600 border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="flex h-[calc(100vh-4rem)]">
        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-border-primary bg-bg-card flex flex-col transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-16 items-center justify-between px-4 border-b border-border-primary">
            <Link href="/admin" className="font-display font-semibold text-xl text-fg-primary">
              Admin Panel
            </Link>
            <button
              className="md:hidden p-2"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Admin navigation">
            {adminNavItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? "bg-burgundy-100 dark:bg-burgundy-900/50 text-burgundy-700 dark:text-burgundy-300"
                      : "text-fg-secondary hover:bg-bg-tertiary hover:text-fg-primary"
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="p-3 border-t border-border-primary">
            <div className="flex items-center gap-3 px-3 py-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-xs font-medium">
                  {user?.email?.charAt(0).toUpperCase() || "A"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-fg-primary truncate">{user?.email}</p>
                <p className="text-xs text-fg-muted">Administrator</p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 mt-2"
              onClick={() => signOut()}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile Header */}
          <header className="md:hidden h-16 border-b border-border-primary bg-bg-card flex items-center px-4">
            <button
              className="p-2 -ml-2"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
            <h1 className="font-display font-semibold text-xl text-fg-primary flex-1">Admin Dashboard</h1>
          </header>

          <main className="flex-1 overflow-y-auto p-4 md:p-6">
            {children}
          </main>
        </div>
      </div>
    </MainLayout>
  );
}