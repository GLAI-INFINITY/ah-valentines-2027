"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { User, Shield, UserX, Loader2, X } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Avatar, AvatarFallback } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { useParticipant } from "@/hooks/use-participant";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { unblockUser } from "@/lib/actions/conversations";

interface BlockedUser {
  id: string;
  created_at: string;
  blocked: {
    id: string;
    anonymous_display_name: string;
    anonymous_identifier: string;
  };
}

function BlockedUsersContent() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { profile, loading: profileLoading } = useParticipant();
  const { toast } = useToast();

  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [unblocking, setUnblocking] = useState<string | null>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/auth/login?redirect=/settings/blocked");
    }
  }, [authLoading, isAuthenticated, router]);

  const fetchBlockedUsers = async () => {
    if (!isAuthenticated || !profile) return;

    const supabase = createClient();
    try {
      const { data, error } = await supabase
        .from("blocks")
        .select(`
          *,
          blocked:participant_profiles!blocks_blocked_id_fkey(
            id, anonymous_display_name, anonymous_identifier
          )
        `)
        .eq("blocker_id", profile.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setBlockedUsers(data || []);
    } catch (error) {
      console.error("Failed to fetch blocked users:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load blocked users.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      fetchBlockedUsers();
    }, 0);
  }, [isAuthenticated, profile?.id]);

  const handleUnblock = async (blockedUserId: string) => {
    if (!confirm("Are you sure you want to unblock this user? They will be able to match with you and send chat requests again.")) {
      return;
    }

    setUnblocking(blockedUserId);
    try {
      const formData = new FormData();
      formData.append("blocked_user_id", blockedUserId);

      const result = await unblockUser(formData);
      if (result.error) {
        throw new Error(typeof result.error === "string" ? result.error : "Failed to unblock user");
      }

      toast({ title: "User Unblocked", description: "The user has been unblocked." });
      fetchBlockedUsers();
    } catch (error) {
      console.error("Failed to unblock user:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to unblock user",
      });
    } finally {
      setUnblocking(null);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Show loading state
  if (authLoading || profileLoading) {
    return (
      <MainLayout>
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="mx-auto h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </MainLayout>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="mx-auto max-w-4xl">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Button variant="ghost" size="sm" asChild>
                <a href="/settings"><X className="h-4 w-4" /></a>
              </Button>
              <h1 className="font-display font-semibold text-3xl text-fg-primary">Blocked Participants</h1>
            </div>
            <p className="text-fg-secondary">Manage participants you've blocked. They cannot match with you or send chat requests.</p>
          </div>

          {/* Blocked Users List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Blocked Users
              </CardTitle>
              <CardDescription>
                {blockedUsers.length} blocked participant{blockedUsers.length !== 1 ? "s" : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="animate-pulse flex items-center gap-4 p-4">
                      <div className="h-12 w-12 rounded-full bg-bg-tertiary" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-bg-tertiary rounded w-1/4" />
                        <div className="h-3 bg-bg-tertiary rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : blockedUsers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <User className="h-16 w-16 text-fg-muted/50 mb-4" />
                  <h3 className="font-semibold text-fg-primary mb-2">No Blocked Users</h3>
                  <p className="text-fg-secondary text-sm max-w-xs">
                    You haven't blocked any participants yet. When you block someone, they'll appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {blockedUsers.map((block) => (
                    <div
                      key={block.id}
                      className="flex items-center justify-between p-4 border border-border-primary rounded-xl hover:bg-bg-tertiary/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="text-base font-medium">
                            {block.blocked.anonymous_display_name?.charAt(0).toUpperCase() || "?"}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-fg-primary">{block.blocked.anonymous_display_name}</p>
                          <p className="text-sm text-fg-muted flex items-center gap-1">
                            #{block.blocked.anonymous_identifier}
                            <span className="text-fg-muted">·</span>
                            <span>Blocked {formatDate(block.created_at)}</span>
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleUnblock(block.blocked.id)}
                        disabled={unblocking === block.blocked.id}
                        loading={unblocking === block.blocked.id}
                        className="text-error-600 hover:text-error-700 border-error-300 hover:border-error-400"
                      >
                        <UserX className="h-4 w-4 mr-1" />
                        Unblock
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Help Text */}
          <Card className="mt-6 border-champagne-200 dark:border-champagne-800 bg-champagne-50/30 dark:bg-champagne-900/20">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <Shield className="h-6 w-6 text-champagne-600 dark:text-champagne-400 mt-0.5 flex-shrink-0" />
                <div>
                  <h3 className="font-medium text-fg-primary mb-2">What happens when you block someone?</h3>
                  <ul className="list-disc list-inside space-y-1 text-sm text-fg-secondary">
                    <li>Your conversation with them ends immediately</li>
                    <li>They cannot send you chat requests or identity reveal requests</li>
                    <li>You will not be matched with them in future matching rounds</li>
                    <li>They cannot see your profile in matching</li>
                    <li>You can unblock them at any time from this page</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}

export default function BlockedUsersPage() {
  return (
    <Suspense fallback={
      <MainLayout>
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="mx-auto h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </MainLayout>
    }>
      <BlockedUsersContent />
    </Suspense>
  );
}