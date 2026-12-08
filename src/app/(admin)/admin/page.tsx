"use client";

import { useEffect, useState, Suspense } from "react";
import { Users, MessageSquare, Flag, Shield, Loader2, TrendingUp, TrendingDown, Minus, FileText } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminLayout } from "../admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Button } from "@/components/ui";

interface AdminStats {
  totalUsers: number;
  totalProfiles: number;
  verifiedProfiles: number;
  eligibleProfiles: number;
  totalMatches: number;
  activeConversations: number;
  pendingReports: number;
  totalBlocks: number;
}

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  href?: string;
  color: string;
}

function StatCard({ title, value, icon, trend, trendValue, href, color }: StatCardProps) {
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
  const trendColor = trend === "up" ? "text-success-600" : trend === "down" ? "text-error-600" : "text-fg-muted";
  const router = useRouter();

  return (
    <Card className={`${color} hover:shadow-lg transition-shadow cursor-pointer`} onClick={() => href && router.push(href)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-fg-secondary">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-display font-bold text-3xl text-fg-primary">{value.toLocaleString()}</p>
            {trendValue && (
              <div className="flex items-center gap-1 mt-1">
                <TrendIcon className={`h-4 w-4 ${trendColor}`} />
                <span className={`text-sm font-medium ${trendColor}`}>{trendValue}</span>
              </div>
            )}
          </div>
          <div className="h-12 w-12 rounded-xl bg-fg-primary/10 flex items-center justify-center text-fg-primary">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AdminDashboardContent() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch("/api/admin/stats");
        if (!response.ok) throw new Error("Failed to fetch stats");
        const data = await response.json();
        if (data.error) throw new Error(data.error);
        setStats(data.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-bg-tertiary rounded w-1/4" />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-6">
                    <div className="h-4 bg-bg-tertiary rounded w-1/4 mb-2" />
                    <div className="h-8 bg-bg-tertiary rounded w-1/2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <Flag className="mx-auto h-12 w-12 text-error-600 mb-4" />
          <h2 className="font-display font-semibold text-xl text-fg-primary mb-2">Failed to Load Dashboard</h2>
          <p className="text-fg-secondary mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </AdminLayout>
    );
  }

  if (!stats) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <Loader2 className="mx-auto h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-display font-semibold text-3xl text-fg-primary" data-testid="admin-dashboard-title">Admin Dashboard</h1>
          <p className="text-fg-secondary mt-1">Overview of platform activity and key metrics</p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon={<Users className="h-6 w-6" />}
            color="bg-gradient-to-br from-burgundy-50 to-rose-50 dark:from-burgundy-950/50 dark:to-rose-950/50 border-burgundy-200/50 dark:border-burgundy-800/50"
            href="/admin/participants"
          />
          <StatCard
            title="Verified Profiles"
            value={stats.verifiedProfiles}
            icon={<Shield className="h-6 w-6" />}
            color="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/50 dark:to-teal-950/50 border-emerald-200/50 dark:border-emerald-800/50"
            href="/admin/participants?status=verified"
          />
          <StatCard
            title="Eligible Participants"
            value={stats.eligibleProfiles}
            icon={<Users className="h-6 w-6" />}
            color="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/50 dark:to-indigo-950/50 border-blue-200/50 dark:border-indigo-800/50"
            href="/admin/participants?status=eligible"
          />
          <StatCard
            title="Total Matches"
            value={stats.totalMatches}
            icon={<MessageSquare className="h-6 w-6" />}
            color="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-950/50 dark:to-purple-950/50 border-violet-200/50 dark:border-purple-800/50"
            href="/admin/matches"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Active Conversations"
            value={stats.activeConversations}
            icon={<MessageSquare className="h-6 w-6" />}
            color="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/50 dark:to-orange-950/50 border-amber-200/50 dark:border-orange-800/50"
            href="/admin/conversations?status=active"
          />
          <StatCard
            title="Pending Reports"
            value={stats.pendingReports}
            icon={<Flag className="h-6 w-6" />}
            trend={stats.pendingReports > 0 ? "up" : "neutral"}
            trendValue={stats.pendingReports > 0 ? "Needs attention" : "All clear"}
            color="bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/50 dark:to-rose-950/50 border-red-200/50 dark:border-rose-800/50"
            href="/admin/reports?status=pending"
          />
          <StatCard
            title="Total Blocks"
            value={stats.totalBlocks}
            icon={<Shield className="h-6 w-6" />}
            color="bg-gradient-to-br from-slate-50 to-gray-50 dark:from-slate-950/50 dark:to-gray-950/50 border-slate-200/50 dark:border-slate-800/50"
            href="/admin/participants"
          />
          <StatCard
            title="Profiles Created"
            value={stats.totalProfiles}
            icon={<Users className="h-6 w-6" />}
            color="bg-gradient-to-br from-pink-50 to-rose-50 dark:from-pink-950/50 dark:to-rose-950/50 border-pink-200/50 dark:border-rose-800/50"
            href="/admin/participants"
          />
        </div>

        {/* Quick Actions */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start gap-3" asChild>
                <Link href="/admin/participants?status=unverified">
                  <Users className="h-4 w-4" />
                  Review Unverified Profiles
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3" asChild>
                <Link href="/admin/reports?status=pending">
                  <Flag className="h-4 w-4" />
                  Review Pending Reports
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3" asChild>
                <Link href="/admin/matching-rounds">
                  <Shield className="h-4 w-4" />
                  Create Matching Round
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3" asChild>
                <Link href="/admin/conversations">
                  <MessageSquare className="h-4 w-4" />
                  Monitor Conversations
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3" asChild>
                <Link href="/admin/matches">
                  <Shield className="h-4 w-4" />
                  View All Matches
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-3" asChild>
                <Link href="/admin/audit-logs">
                  <FileText className="h-4 w-4" />
                  View Audit Logs
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg">Platform Health</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-fg-secondary">Verification Rate</span>
                  <span className="font-medium text-fg-primary">
                    {stats.totalProfiles > 0
                      ? `${((stats.verifiedProfiles / stats.totalProfiles) * 100).toFixed(1)}%`
                      : "0%"}
                  </span>
                </div>
                <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-burgundy-600 rounded-full transition-all"
                    style={{ width: `${stats.totalProfiles > 0 ? (stats.verifiedProfiles / stats.totalProfiles) * 100 : 0}%` }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-fg-secondary">Eligibility Rate</span>
                  <span className="font-medium text-fg-primary">
                    {stats.totalProfiles > 0
                      ? `${((stats.eligibleProfiles / stats.totalProfiles) * 100).toFixed(1)}%`
                      : "0%"}
                  </span>
                </div>
                <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${stats.totalProfiles > 0 ? (stats.eligibleProfiles / stats.totalProfiles) * 100 : 0}%` }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-fg-secondary">Match Rate</span>
                  <span className="font-medium text-fg-primary">
                    {stats.eligibleProfiles > 0
                      ? `${((stats.totalMatches * 2 / stats.eligibleProfiles) * 100).toFixed(1)}%`
                      : "0%"}
                  </span>
                </div>
                <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: `${stats.eligibleProfiles > 0 ? Math.min((stats.totalMatches * 2 / stats.eligibleProfiles) * 100, 100) : 0}%` }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-fg-secondary">Report Resolution</span>
                  <span className="font-medium text-fg-primary">
                    {stats.pendingReports === 0 ? "All Clear" : `${stats.pendingReports} pending`}
                  </span>
                </div>
                <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${stats.pendingReports === 0 ? "bg-success-500" : "bg-warning-500"}`}
                    style={{ width: `${stats.pendingReports === 0 ? 100 : Math.max(20, 100 - stats.pendingReports * 10)}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={
      <AdminLayout>
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Loader2 className="h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </AdminLayout>
    }>
      <AdminDashboardContent />
    </Suspense>
  );
}