"use client";

import { useEffect, Suspense } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Users, Clock, Sparkles, ArrowRight, Shield, CheckCircle } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { useParticipant } from "@/hooks/use-participant";
import { useNotifications } from "@/hooks/use-notifications";
import { useRouter } from "next/navigation";

function DashboardContent() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { profile, loading: profileLoading, isEligible, isVerified, hasProfile } = useParticipant();
  const { unreadCount } = useNotifications();

  // Redirect to login if not authenticated (client-side)
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/auth/login?redirect=/dashboard");
    }
  }, [authLoading, isAuthenticated, router]);

  // Show loading state
  if (authLoading || profileLoading) {
    return (
      <MainLayout>
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <div className="animate-spin rounded-full h-8 w-8 border-3 border-burgundy-600 border-t-transparent" />
            </div>
            <p className="text-fg-secondary">Loading your dashboard...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Redirect if not authenticated
  if (!isAuthenticated) {
    return null;
  }

  const needsProfile = !hasProfile;
  const needsVerification = !isVerified;
  const canMatch = isEligible && isVerified && hasProfile;

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-12">
        {/* Welcome Section */}
        <section className="mb-12">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-display font-semibold text-4xl md:text-5xl text-fg-primary mb-4">
              Welcome back, {profile?.anonymous_display_name || "Participant"} 👋
            </h1>
            <p className="text-lg text-fg-secondary max-w-2xl mx-auto">
              Your anonymous journey continues. {needsProfile ? "Complete your profile to get started." : canMatch ? "New matches await!" : "Verify your email to unlock matching."}
            </p>
          </div>
        </section>

        {/* Status Cards */}
        <section className="mb-12">
          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
            <Card className="bg-gradient-to-br from-burgundy-50 to-rose-50 dark:from-burgundy-950/50 dark:to-rose-950/50 border-burgundy-200/50 dark:border-burgundy-800/50">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2 text-burgundy-700 dark:text-burgundy-300">
                  <Heart className="h-5 w-5" />
                  <CardTitle className="text-lg">Anonymous Identity</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-display font-bold text-fg-primary mb-1">
                  {profile?.anonymous_identifier || "—"}
                </p>
                <p className="text-sm text-fg-muted">Your secret identifier</p>
                {profile?.anonymous_display_name && (
                  <p className="text-sm text-fg-secondary mt-1">
                    Display: <span className="font-medium">{profile.anonymous_display_name}</span>
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2 text-fg-primary">
                  <Shield className="h-5 w-5" />
                  <CardTitle className="text-lg">Eligibility Status</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
                    isEligible ? "bg-success-100 dark:bg-success-900/30" : "bg-warning-100 dark:bg-warning-900/30"
                  }`}>
                    {isEligible ? (
                      <CheckCircle className="h-5 w-5 text-success-600 dark:text-success-400" />
                    ) : (
                      <Clock className="h-5 w-5 text-warning-600 dark:text-warning-400" />
                    )}
                  </div>
                  <div>
                    <p className={`font-medium ${isEligible ? "text-success-700 dark:text-success-300" : "text-warning-700 dark:text-warning-300"}`}>
                      {isEligible ? "Eligible" : "Pending Review"}
                    </p>
                    <p className="text-sm text-fg-muted">
                      {isEligible ? "Ready for matching" : "Admin review required"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2 text-fg-primary">
                  <CheckCircle className="h-5 w-5" />
                  <CardTitle className="text-lg">Email Verified</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full ${
                    isVerified ? "bg-success-100 dark:bg-success-900/30" : "bg-warning-100 dark:bg-warning-900/30"
                  }`}>
                    {isVerified ? (
                      <CheckCircle className="h-5 w-5 text-success-600 dark:text-success-400" />
                    ) : (
                      <Clock className="h-5 w-5 text-warning-600 dark:text-warning-400" />
                    )}
                  </div>
                  <div>
                    <p className={`font-medium ${isVerified ? "text-success-700 dark:text-success-300" : "text-warning-700 dark:text-warning-300"}`}>
                      {isVerified ? "Verified" : "Not Verified"}
                    </p>
                    <p className="text-sm text-fg-muted">
                      {isVerified ? "Account fully active" : "Check your inbox"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2 text-fg-primary">
                  <MessageCircle className="h-5 w-5" />
                  <CardTitle className="text-lg">Messages</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900/50">
                    <span className="text-xl font-display font-bold text-burgundy-700 dark:text-burgundy-300">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-fg-primary">
                      {unreadCount > 0 ? `${unreadCount} unread` : "No new messages"}
                    </p>
                    <p className="text-sm text-fg-muted">
                      {unreadCount > 0 ? "Tap to view conversations" : "All caught up"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="mb-12">
          <h2 className="font-display font-semibold text-2xl text-fg-primary mb-6">Quick Actions</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Link href="/matching" className="group">
              <Card className="h-full transition-all hover:shadow-lg hover:border-burgundy-300 dark:hover:border-burgundy-700 group-hover:-translate-y-1">
                <CardContent className="flex flex-col items-center text-center p-6">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-burgundy-100 dark:bg-burgundy-900/50 group-hover:bg-burgundy-200 dark:group-hover:bg-burgundy-800/50 transition-colors">
                    <Sparkles className="h-7 w-7 text-burgundy-700 dark:text-burgundy-300" />
                  </div>
                  <h3 className="font-semibold text-fg-primary mb-2">Find Matches</h3>
                  <p className="text-sm text-fg-secondary mb-4">
                    {canMatch ? "Discover your anonymous matches" : "Complete profile first"}
                  </p>
                  <Button
                    variant={canMatch ? "primary" : "outline"}
                    disabled={!canMatch}
                    className="w-full"
                    asChild
                  >
                    <Link href="/matching">
                      {canMatch ? "Start Matching" : "Complete Profile"} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </Link>

            <Link href="/messages" className="group">
              <Card className="h-full transition-all hover:shadow-lg hover:border-burgundy-300 dark:hover:border-burgundy-700 group-hover:-translate-y-1">
                <CardContent className="flex flex-col items-center text-center p-6">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-900/50 group-hover:bg-rose-200 dark:group-hover:bg-rose-800/50 transition-colors">
                    <MessageCircle className="h-7 w-7 text-rose-700 dark:text-rose-300" />
                  </div>
                  <h3 className="font-semibold text-fg-primary mb-2">Messages</h3>
                  <p className="text-sm text-fg-secondary mb-4">
                    {unreadCount > 0 ? `${unreadCount} unread message${unreadCount > 1 ? "s" : ""}` : "View conversations"}
                  </p>
                  <Button variant="outline" className="w-full" asChild>
                    <Link href="/messages">View Messages <ArrowRight className="h-4 w-4" /></Link>
                  </Button>
                </CardContent>
              </Card>
            </Link>

            <Link href="/profile" className="group">
              <Card className="h-full transition-all hover:shadow-lg hover:border-burgundy-300 dark:hover:border-burgundy-700 group-hover:-translate-y-1">
                <CardContent className="flex flex-col items-center text-center p-6">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-champagne-100 dark:bg-champagne-900/50 group-hover:bg-champagne-200 dark:group-hover:bg-champagne-800/50 transition-colors">
                    <Users className="h-7 w-7 text-champagne-700 dark:text-champagne-300" />
                  </div>
                  <h3 className="font-semibold text-fg-primary mb-2">My Profile</h3>
                  <p className="text-sm text-fg-secondary mb-4">
                    {needsProfile ? "Create your anonymous profile" : "Edit your profile & intro"}
                  </p>
                  <Button variant={needsProfile ? "primary" : "outline"} className="w-full" asChild>
                    <Link href="/profile">{needsProfile ? "Create Profile" : "Edit Profile"} <ArrowRight className="h-4 w-4" /></Link>
                  </Button>
                </CardContent>
              </Card>
            </Link>

            <Link href="/settings" className="group">
              <Card className="h-full transition-all hover:shadow-lg hover:border-burgundy-300 dark:hover:border-burgundy-700 group-hover:-translate-y-1">
                <CardContent className="flex flex-col items-center text-center p-6">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-charcoal-100 dark:bg-charcoal-800 group-hover:bg-charcoal-200 dark:group-hover:bg-charcoal-700 transition-colors">
                    <Shield className="h-7 w-7 text-charcoal-700 dark:text-charcoal-300" />
                  </div>
                  <h3 className="font-semibold text-fg-primary mb-2">Settings</h3>
                  <p className="text-sm text-fg-secondary mb-4">Privacy, notifications & account</p>
                  <Button variant="outline" className="w-full" asChild>
                    <Link href="/settings">Open Settings <ArrowRight className="h-4 w-4" /></Link>
                  </Button>
                </CardContent>
              </Card>
            </Link>
          </div>
        </section>

        {/* How it Works / Info */}
        <section className="mb-12">
          <h2 className="font-display font-semibold text-2xl text-fg-primary mb-6 text-center">How It Works</h2>
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="text-center p-6">
              <CardContent>
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-burgundy-100 dark:bg-burgundy-900/50">
                  <Heart className="h-7 w-7 text-burgundy-700 dark:text-burgundy-300" />
                </div>
                <h3 className="font-semibold text-fg-primary mb-2">1. Stay Anonymous</h3>
                <p className="text-fg-secondary text-sm">
                  Your real identity is hidden. Only your chosen display name and introduction are visible to matches.
                </p>
              </CardContent>
            </Card>
            <Card className="text-center p-6">
              <CardContent>
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-900/50">
                  <MessageCircle className="h-7 w-7 text-rose-700 dark:text-rose-300" />
                </div>
                <h3 className="font-semibold text-fg-primary mb-2">2. Mutual Consent</h3>
                <p className="text-fg-secondary text-sm">
                  Chat requests require both parties to accept. No unwanted messages — ever.
                </p>
              </CardContent>
            </Card>
            <Card className="text-center p-6">
              <CardContent>
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-champagne-100 dark:bg-champagne-900/50">
                  <Sparkles className="h-7 w-7 text-champagne-700 dark:text-champagne-300" />
                </div>
                <h3 className="font-semibold text-fg-primary mb-2">3. Reveal When Ready</h3>
                <p className="text-fg-secondary text-sm">
                  Identity reveal only happens with mutual agreement. You control the pace.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Event Info */}
        <Card className="bg-gradient-to-r from-burgundy-600 to-rose-600 border-none">
          <CardContent className="p-8 md:p-12 text-center text-white">
            <Heart className="mx-auto mb-4 h-12 w-12 text-white/20" />
            <h2 className="font-display font-semibold text-3xl md:text-4xl mb-4">AH Valentine&apos;s 2027</h2>
            <p className="text-lg text-white/90 max-w-2xl mx-auto mb-6">
              Some connections begin with a mystery. Join hundreds of participants in this unique anonymous matching experience.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 text-white/80 text-sm">
              <span>📅 Event: February 2027</span>
              <span>👥 Anonymous matching</span>
              <span>🔒 Privacy first</span>
              <span>✨ Genuine connections</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <MainLayout>
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <div className="animate-spin rounded-full h-8 w-8 border-3 border-burgundy-600 border-t-transparent" />
            </div>
            <p className="text-fg-secondary">Loading...</p>
          </div>
        </div>
      </MainLayout>
    }>
      <DashboardContent />
    </Suspense>
  );
}