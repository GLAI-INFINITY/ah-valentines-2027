"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, LogOut, Menu, X, User, MessageCircle, Settings, Shield } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui";
import { Avatar, AvatarFallback } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { useParticipant } from "@/hooks/use-participant";
import { useNotifications } from "@/hooks/use-notifications";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui";

export function Header() {
  const pathname = usePathname();
  const { user, signOut, isAuthenticated } = useAuth();
  const { profile } = useParticipant();
  const { unreadCount } = useNotifications();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const isAuthPage = pathname.startsWith("/auth");
  const isAdminPage = pathname.startsWith("/admin");
  const isDashboard = pathname.startsWith("/dashboard") || pathname.startsWith("/messages") || pathname.startsWith("/matching") || pathname.startsWith("/profile") || pathname.startsWith("/settings");

  if (isAuthPage) return null;

  interface NavItem {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }

  const navigation: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: User },
    { href: "/matching", label: "Matching", icon: Heart },
    { href: "/messages", label: "Messages", icon: MessageCircle, badge: unreadCount > 0 ? unreadCount : undefined },
    { href: "/profile", label: "Profile", icon: User },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const adminNavigation: NavItem[] = [
    { href: "/admin", label: "Dashboard", icon: Shield },
    { href: "/admin/participants", label: "Participants", icon: User },
    { href: "/admin/matches", label: "Matches", icon: Heart },
    { href: "/admin/reports", label: "Reports", icon: Shield },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-[200] w-full border-b border-border-primary bg-bg-card/95 backdrop-blur-sm">
      <nav className="container mx-auto px-4" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href={isAdminPage ? "/admin" : "/dashboard"} className="flex items-center gap-2" aria-label="AH Valentine's 2027">
            <Heart className="h-6 w-6 text-burgundy-600" aria-hidden="true" />
            <span className="font-display font-semibold text-xl text-fg-primary tracking-tight hidden sm:block">
              AH Valentine's 2027
            </span>
            <span className="font-display font-semibold text-xl text-fg-primary tracking-tight sm:hidden">
              AH 2027
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex md:items-center md:gap-1">
            {isAdminPage ? (
              adminNavigation.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      isActive
                        ? "bg-burgundy-50 text-burgundy-700 dark:bg-burgundy-950 dark:text-burgundy-200"
                        : "text-fg-secondary hover:text-fg-primary hover:bg-bg-tertiary"
                    )}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                    {item.badge && (
                      <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-burgundy-600 text-white text-xs font-medium">
                        {item.badge > 9 ? "9+" : item.badge}
                      </span>
                    )}
                  </Link>
                );
              })
            ) : (
              navigation.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      isActive
                        ? "bg-burgundy-50 text-burgundy-700 dark:bg-burgundy-950 dark:text-burgundy-200"
                        : "text-fg-secondary hover:text-fg-primary hover:bg-bg-tertiary"
                    )}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                    {item.badge && (
                      <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-burgundy-600 text-white text-xs font-medium">
                        {item.badge > 9 ? "9+" : item.badge}
                      </span>
                    )}
                  </Link>
                );
              })
            )}
          </div>

          {/* User Menu / Mobile Menu Button */}
          <div className="flex items-center gap-2">
            {isAuthenticated && !isAdminPage && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="relative gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-sm">
                        {profile?.anonymous_display_name?.charAt(0).toUpperCase() ?? "?"}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:block font-medium text-fg-primary">
                      {profile?.anonymous_display_name ?? "Participant"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1 border-b border-border-primary">
                    <p className="text-sm font-medium text-fg-primary">{profile?.anonymous_display_name}</p>
                    <p className="text-xs text-fg-muted">{profile?.anonymous_identifier}</p>
                  </div>
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="w-full" onClick={() => setUserMenuOpen(false)}>
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings" className="w-full" onClick={() => setUserMenuOpen(false)}>
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={async () => {
                      await signOut();
                      setUserMenuOpen(false);
                    }}
                    className="text-error-600 focus:text-error-600"
                  >
                    Log Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {isAuthenticated && isAdminPage && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2">
                    <Shield className="h-4 w-4 text-burgundy-600" aria-hidden="true" />
                    <span className="hidden sm:block font-medium text-fg-primary">Admin</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link href="/admin" className="w-full" onClick={() => setUserMenuOpen(false)}>
                      Admin Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={async () => {
                      await signOut();
                      setUserMenuOpen(false);
                    }}
                    className="text-error-600 focus:text-error-600"
                  >
                    Log Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {!isAuthenticated && (
              <div className="hidden sm:flex sm:items-center sm:gap-2">
                <Link href="/auth/login">
                  <Button variant="ghost" size="sm">
                    Log In
                  </Button>
                </Link>
                <Link href="/auth/register">
                  <Button size="sm">Register</Button>
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 rounded-lg text-fg-secondary hover:text-fg-primary hover:bg-bg-tertiary"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div id="mobile-menu" className="md:hidden py-4 border-t border-border-primary animate-slide-down">
            <div className="flex flex-col gap-2">
              {(isAdminPage ? adminNavigation : navigation).map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || (item.href !== "/dashboard" && item.href !== "/admin" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium",
                      isActive
                        ? "bg-burgundy-50 text-burgundy-700 dark:bg-burgundy-950 dark:text-burgundy-200"
                        : "text-fg-secondary hover:text-fg-primary hover:bg-bg-tertiary"
                    )}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {item.label}
                    {item.badge && (
                      <span className="ml-auto flex h-6 min-w-6 items-center justify-center rounded-full bg-burgundy-600 text-white text-xs font-medium">
                        {item.badge > 9 ? "9+" : item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
              {!isAuthenticated && (
                <div className="flex flex-col gap-2 pt-2 border-t border-border-primary">
                  <Link href="/auth/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full justify-center">
                      Log In
                    </Button>
                  </Link>
                  <Link href="/auth/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full justify-center">Register</Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}