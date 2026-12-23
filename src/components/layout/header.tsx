"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Heart,
  LogOut,
  Menu,
  X,
  User,
  MessageCircle,
  Settings,
  Shield,
  Sparkles,
  Info,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui";
import { Avatar, AvatarFallback } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { useParticipant } from "@/hooks/use-participant";
import { useNotifications } from "@/hooks/use-notifications";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function Header() {
  const pathname = usePathname();
  const { user, signOut, isAuthenticated } = useAuth();
  const { profile } = useParticipant();
  const { unreadCount } = useNotifications();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAuthPage = pathname.startsWith("/auth");
  const isAdminPage = pathname.startsWith("/admin");
  const isDashboard =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/messages") ||
    pathname.startsWith("/matching") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/settings");

  if (isAuthPage) return null;

  const participantNavigation: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: User },
    { href: "/matching", label: "Matching", icon: Heart },
    { href: "/messages", label: "Messages", icon: MessageCircle, badge: unreadCount || undefined },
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

  const publicNavigation: NavItem[] = [
    { href: "/#experience", label: "The experience", icon: Sparkles },
    { href: "/#how-it-works", label: "How it works", icon: Info },
    { href: "/safety", label: "Safety", icon: Shield },
  ];

  const activeNavigation = isAdminPage
    ? adminNavigation
    : isDashboard || isAuthenticated
      ? participantNavigation
      : publicNavigation;

  const homeHref = isAdminPage ? "/admin" : isDashboard || isAuthenticated ? "/dashboard" : "/";

  const renderNavigation = (mobile = false) =>
    activeNavigation.map((item) => {
      const Icon = item.icon;
      const isActive =
        pathname === item.href ||
        (item.href !== "/dashboard" &&
          item.href !== "/admin" &&
          !item.href.includes("#") &&
          pathname.startsWith(item.href));

      return (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "flex items-center gap-2 rounded-xl text-sm font-medium transition-colors",
            mobile ? "px-3 py-3 text-base" : "px-3 py-2",
            isActive
              ? "bg-burgundy-50 text-burgundy-700 dark:bg-burgundy-950 dark:text-burgundy-200"
              : "text-fg-secondary hover:bg-bg-tertiary hover:text-fg-primary"
          )}
          onClick={() => setMobileMenuOpen(false)}
          aria-current={isActive ? "page" : undefined}
        >
          <Icon className={mobile ? "h-5 w-5" : "h-4 w-4"} aria-hidden="true" />
          {item.label}
          {item.badge ? (
            <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-burgundy-600 px-1.5 text-xs font-medium text-white">
              {item.badge > 9 ? "9+" : item.badge}
            </span>
          ) : null}
        </Link>
      );
    });

  return (
    <header className="sticky top-0 z-[200] w-full border-b border-border-primary bg-bg-card/90 backdrop-blur-xl">
      <nav className="container mx-auto px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <div className="flex h-[4.5rem] items-center justify-between">
          <Link href={homeHref} className="flex items-center gap-2.5" aria-label="AH Valentine's home">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-burgundy-600 text-white shadow-md shadow-burgundy-900/15">
              <Heart className="h-5 w-5 fill-current" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-fg-primary sm:text-xl">
              AH <span className="text-burgundy-600">Valentine&apos;s</span>
              <span className="ml-1 hidden text-xs font-medium text-fg-muted sm:inline">2027</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">{renderNavigation()}</div>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2 rounded-full">
                    {isAdminPage ? (
                      <Shield className="h-4 w-4 text-burgundy-600" />
                    ) : (
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-sm">
                          {profile?.anonymous_display_name?.charAt(0).toUpperCase() ?? "?"}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <span className="hidden max-w-32 truncate sm:block">
                      {isAdminPage ? "Admin" : profile?.anonymous_display_name ?? "Your account"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  {!isAdminPage && (
                    <>
                      <div className="px-2 py-2">
                        <p className="text-sm font-medium text-fg-primary">{profile?.anonymous_display_name ?? "Participant"}</p>
                        <p className="text-xs text-fg-muted">{profile?.anonymous_identifier ?? user?.email}</p>
                      </div>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild><Link href="/profile" className="w-full">Profile</Link></DropdownMenuItem>
                      <DropdownMenuItem asChild><Link href="/settings" className="w-full">Settings</Link></DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  <DropdownMenuItem
                    onClick={async () => {
                      await signOut();
                    }}
                    className="text-error-600 focus:text-error-600"
                  >
                    <LogOut className="mr-2 h-4 w-4" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Button asChild variant="ghost" size="sm"><Link href="/auth/login">Log in</Link></Button>
                <Button asChild size="sm" className="rounded-full"><Link href="/auth/register">Join the event</Link></Button>
              </div>
            )}

            <button
              className="rounded-xl p-2 text-fg-secondary transition-colors hover:bg-bg-tertiary hover:text-fg-primary md:hidden"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div id="mobile-menu" className="border-t border-border-primary py-4 md:hidden">
            <div className="flex flex-col gap-1">{renderNavigation(true)}</div>
            {!isAuthenticated && (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border-primary pt-4">
                <Button asChild variant="outline" className="w-full"><Link href="/auth/login" onClick={() => setMobileMenuOpen(false)}>Log in</Link></Button>
                <Button asChild className="w-full"><Link href="/auth/register" onClick={() => setMobileMenuOpen(false)}>Join</Link></Button>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
