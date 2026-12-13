"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Heart, HeartOff, Sparkles, Loader2, CheckCircle, X, MessageCircle, Shield, ArrowRight, User, Send } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { useParticipant } from "@/hooks/use-participant";
import { createClient } from "@/lib/supabase/client";
import { respondToMatch } from "@/lib/actions/matching";
import type { ParticipantProfile, Match } from "@/types/database";
import { useToast } from "@/components/ui/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

interface MatchWithProfile extends Match {
  matched_profile: ParticipantProfile;
  chat_request_status?: "none" | "pending" | "accepted" | "declined";
  chat_request_id?: string | null;
  conversation_id?: string | null;
  participant_a_accepted?: boolean;
  participant_b_accepted?: boolean;
}

interface ChatRequestWithProfile {
  id: string;
  match_id: string;
  sender_id: string;
  receiver_id: string;
  status: "pending" | "accepted" | "declined";
  message: string | null;
  created_at: string;
  sender_profile: ParticipantProfile;
}

function MatchingContent() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { profile, loading: profileLoading, isEligible, isVerified, hasProfile } = useParticipant();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const [matches, setMatches] = useState<MatchWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingRequest, setSendingRequest] = useState<string | null>(null);
  const [showNoMatches, setShowNoMatches] = useState(false);
  const [chatRequestModal, setChatRequestModal] = useState<{ open: boolean; match: MatchWithProfile | null }>({ open: false, match: null });
  const [chatMessage, setChatMessage] = useState("");
  const [chatRequests, setChatRequests] = useState<ChatRequestWithProfile[]>([]);

  // Check if in dev/E2E mode (mock user)
  const isDevMode = process.env.NODE_ENV !== "production" && typeof window !== "undefined" && (!process.env.NEXT_PUBLIC_SUPABASE_URL || document.cookie.includes('e2e-test-bypass=true'));

  // Check if mock data should be disabled (for empty state test)
  const disableMockData = searchParams?.get('mock') === 'false';

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = "/auth/login?redirect=/matching";
    }
  }, [authLoading, isAuthenticated]);

  // Fetch matches
  useEffect(() => {
    if (!isAuthenticated || !hasProfile || !isEligible || !isVerified) return;

    // In dev/E2E mode, provide mock matches (unless disabled for testing)
    if (isDevMode && !disableMockData) {
      const mockMatches: MatchWithProfile[] = [
          {
            id: "mock-match-1",
            round_id: "mock-round-1",
            participant_a_id: profile!.id,
            participant_b_id: "mock-participant-1",
            status: "active",
            matched_at: new Date().toISOString(),
            ended_at: null,
            ended_by: null,
            ended_reason: null,
            chat_request_status: "none",
            chat_request_id: null,
            conversation_id: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            matched_profile: {
              id: "mock-participant-1",
              user_id: "mock-user-1",
              anonymous_display_name: "Alex",
              anonymous_identifier: "ALX001",
              introduction: "Love hiking and good coffee!",
              is_eligible: true,
              is_verified: true,
              withdrawal_requested_at: null,
              suspended_at: null,
              suspension_reason: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            } as ParticipantProfile,
          },
          {
            id: "mock-match-2",
            round_id: "mock-round-1",
            participant_a_id: profile!.id,
            participant_b_id: "mock-participant-2",
            status: "active",
            matched_at: new Date().toISOString(),
            ended_at: null,
            ended_by: null,
            ended_reason: null,
            chat_request_status: "pending",
            chat_request_id: null,
            conversation_id: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            matched_profile: {
              id: "mock-participant-2",
              user_id: "mock-user-2",
              anonymous_display_name: "Jordan",
              anonymous_identifier: "JRD002",
              introduction: "Book lover and home cook.",
              is_eligible: true,
              is_verified: true,
              withdrawal_requested_at: null,
              suspended_at: null,
              suspension_reason: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            } as ParticipantProfile,
          },
          {
            id: "mock-match-3",
            round_id: "mock-round-1",
            participant_a_id: profile!.id,
            participant_b_id: "mock-participant-3",
            status: "active",
            matched_at: new Date().toISOString(),
            ended_at: null,
            ended_by: null,
            ended_reason: null,
            chat_request_status: "accepted",
            chat_request_id: "mock-chat-request-1",
            conversation_id: "mock-conversation-1",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            matched_profile: {
              id: "mock-participant-3",
              user_id: "mock-user-3",
              anonymous_display_name: "Taylor",
              anonymous_identifier: "TYL003",
              introduction: "Music enthusiast and traveler.",
              is_eligible: true,
              is_verified: true,
              withdrawal_requested_at: null,
              suspended_at: null,
              suspension_reason: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            } as ParticipantProfile,
          },
        ];

        const mockChatRequests: ChatRequestWithProfile[] = [
          {
            id: "mock-chat-request-2",
            match_id: "mock-match-4",
            sender_id: "mock-participant-4",
            receiver_id: profile!.id,
            status: "pending",
            message: "Hi there! Would love to chat.",
            created_at: new Date().toISOString(),
            sender_profile: {
              id: "mock-participant-4",
              user_id: "mock-user-4",
              anonymous_display_name: "Casey",
              anonymous_identifier: "CSY004",
              introduction: "Outdoor enthusiast and photographer.",
              is_eligible: true,
              is_verified: true,
              withdrawal_requested_at: null,
              suspended_at: null,
              suspension_reason: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            } as ParticipantProfile,
          },
          {
            id: "mock-chat-request-3",
            match_id: "mock-match-5",
            sender_id: "mock-participant-5",
            receiver_id: profile!.id,
            status: "pending",
            message: "Hey! Your profile looks interesting.",
            created_at: new Date().toISOString(),
            sender_profile: {
              id: "mock-participant-5",
              user_id: "mock-user-5",
              anonymous_display_name: "Riley",
              anonymous_identifier: "RLY005",
              introduction: "Foodie and wine lover.",
              is_eligible: true,
              is_verified: true,
              withdrawal_requested_at: null,
              suspended_at: null,
              suspension_reason: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            } as ParticipantProfile,
          },
        ];

        // This effect intentionally hydrates the development-only mock state.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMatches(mockMatches);
        if (!disableMockData) {
          setChatRequests(mockChatRequests);
        }
        setShowNoMatches(false);
        setLoading(false);
      return;
    }

    const fetchMatches = async () => {
      const supabase = createClient();
      try {
        // Get matches where current user is participant_a or participant_b
        const { data: matchesData, error: matchesError } = await supabase
          .from("matches")
          .select("*")
          .or(`participant_a_id.eq.${profile!.id},participant_b_id.eq.${profile!.id}`)
          .in("chat_request_status", ["none", "pending", "accepted"]);

        if (matchesError) throw matchesError;

        // Get the matched participant's profile for each match
        const matchesWithProfiles: MatchWithProfile[] = [];

        for (const match of matchesData || []) {
          const matchedParticipantId = match.participant_a_id === profile!.id
            ? match.participant_b_id
            : match.participant_a_id;

          const { data: matchedProfile } = await supabase
            .from("participant_profiles")
            .select("*")
            .eq("id", matchedParticipantId)
            .single();

          if (matchedProfile) {
            matchesWithProfiles.push({
              ...match,
              matched_profile: matchedProfile as ParticipantProfile,
            });
          }
        }

        setMatches(matchesWithProfiles);
        setShowNoMatches(matchesWithProfiles.length === 0);
      } catch (error) {
        console.error("Failed to fetch matches:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load matches. Please try again.",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();
  }, [isAuthenticated, hasProfile, isEligible, isVerified, profile?.id, toast]);

  const handleMatchResponse = async (match: MatchWithProfile, accept: boolean) => {
    setSendingRequest(match.id);
    const result = await respondToMatch(match.id, accept);
    setSendingRequest(null);

    if (result.error) {
      toast({
        variant: "destructive",
        title: "Could not update match",
        description: typeof result.error === "string" ? result.error : "Please try again.",
      });
      return;
    }

    const response = result.data as {
      match_status?: Match["status"];
      participant_a_accepted?: boolean;
      participant_b_accepted?: boolean;
    } | null;

    setMatches((current) => current.map((item) => item.id === match.id
      ? {
          ...item,
          status: response?.match_status ?? (accept ? "pending" : "cancelled"),
          participant_a_accepted: response?.participant_a_accepted ?? (item.participant_a_id === profile?.id ? accept : item.participant_a_accepted),
          participant_b_accepted: response?.participant_b_accepted ?? (item.participant_b_id === profile?.id ? accept : item.participant_b_accepted),
        }
      : item));

    toast({
      title: accept ? "Response recorded" : "Match declined",
      description: accept
        ? "Your match becomes active only after the other participant accepts too."
        : "This match has been declined.",
    });
  };

  const handleChatRequest = (match: MatchWithProfile) => {
    setChatRequestModal({ open: true, match });
    setChatMessage("");
  };

  const handleSendChatRequest = async () => {
    const match = chatRequestModal.match;
    if (!match || !profile) return;

    setSendingRequest(match.id);

    // In dev/E2E mode, handle locally without Supabase
    if (isDevMode) {
      toast({
        title: "Chat request sent",
        description: `Your request has been sent to ${match.matched_profile.anonymous_display_name}. They'll need to accept before you can chat.`,
      });

      // Update local state
      setMatches((prev) =>
        prev.map((m) =>
          m.id === match.id ? { ...m, chat_request_status: "pending" } : m
        )
      );

      setChatRequestModal({ open: false, match: null });
      setChatMessage("");
      setSendingRequest(null);
      return;
    }

    const supabase = createClient();

    try {
      const { error } = await supabase
        .from("chat_requests")
        .insert({
          match_id: match.id,
          sender_id: profile.id,
          message: chatMessage || null,
        });

      if (error) {
        if (error.code === "23505") { // unique constraint violation
          toast({
            variant: "destructive",
            title: "Already Sent",
            description: "You've already sent a chat request for this match.",
          });
        } else {
          throw error;
        }
        return;
      }

      toast({
        title: "Chat request sent",
        description: `Your request has been sent to ${match.matched_profile.anonymous_display_name}. They'll need to accept before you can chat.`,
      });

      // Update local state
      setMatches((prev) =>
        prev.map((m) =>
          m.id === match.id ? { ...m, chat_request_status: "pending" } : m
        )
      );

      setChatRequestModal({ open: false, match: null });
      setChatMessage("");
    } catch (error) {
      console.error("Failed to send chat request:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send chat request. Please try again.",
      });
    } finally {
      setSendingRequest(null);
    }
  };

  const handleAcceptChatRequest = async (chatRequestId: string) => {
    const request = chatRequests.find((r) => r.id === chatRequestId);
    if (!request) return;

    // In dev/E2E mode, handle locally without Supabase
    if (isDevMode) {
      toast({
        title: "Chat accepted",
        description: `You're now connected with ${request.sender_profile.anonymous_display_name}.`,
      });

      // Update local state
      setChatRequests((prev) =>
        prev.map((r) => (r.id === chatRequestId ? { ...r, status: "accepted" as const } : r))
      );

      // Also update the match status
      setMatches((prev) =>
        prev.map((m) =>
          m.id === request.match_id ? { ...m, chat_request_status: "accepted" as const, chat_request_id: chatRequestId } : m
        )
      );
      return;
    }

    const supabase = createClient();

    try {
      const { error } = await supabase
        .from("chat_requests")
        .update({ status: "accepted" })
        .eq("id", chatRequestId);

      if (error) throw error;

      toast({
        title: "Chat accepted",
        description: `You're now connected with ${request.sender_profile.anonymous_display_name}.`,
      });

      // Update local state
      setChatRequests((prev) =>
        prev.map((r) => (r.id === chatRequestId ? { ...r, status: "accepted" as const } : r))
      );

      // Also update the match status
      setMatches((prev) =>
        prev.map((m) =>
          m.id === request.match_id ? { ...m, chat_request_status: "accepted" as const, chat_request_id: chatRequestId } : m
        )
      );
    } catch (error) {
      console.error("Failed to accept chat request:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to accept chat request. Please try again.",
      });
    }
  };

  const handleDeclineChatRequest = async (chatRequestId: string) => {
    // In dev/E2E mode, handle locally without Supabase
    if (isDevMode) {
      toast({
        title: "Chat request declined",
        description: "The chat request has been declined.",
      });

      // Update local state
      setChatRequests((prev) =>
        prev.map((r) => (r.id === chatRequestId ? { ...r, status: "declined" as const } : r))
      );
      return;
    }

    const supabase = createClient();

    try {
      const { error } = await supabase
        .from("chat_requests")
        .update({ status: "declined" })
        .eq("id", chatRequestId);

      if (error) throw error;

      toast({
        title: "Chat request declined",
        description: "The chat request has been declined.",
      });

      // Update local state
      setChatRequests((prev) =>
        prev.map((r) => (r.id === chatRequestId ? { ...r, status: "declined" as const } : r))
      );
    } catch (error) {
      console.error("Failed to decline chat request:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to decline chat request. Please try again.",
      });
    }
  };

  // Show loading state
  if (authLoading || profileLoading) {
    return (
      <MainLayout>
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <Loader2 className="h-8 w-8 text-burgundy-600 animate-spin" />
            </div>
            <p className="text-fg-secondary">Loading matches...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Redirect if not authenticated
  if (!isAuthenticated) {
    return null;
  }

  // Check prerequisites
  const needsProfile = !hasProfile;
  const needsVerification = !isVerified;
  const notEligible = !isEligible;

  if (needsProfile || needsVerification || notEligible) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-12">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              {needsProfile ? (
                <User className="h-10 w-10 text-burgundy-600" />
              ) : needsVerification ? (
                <MessageCircle className="h-10 w-10 text-warning-600" />
              ) : (
                <Shield className="h-10 w-10 text-error-600" />
              )}
            </div>

            <h1 className="font-display font-semibold text-3xl text-fg-primary mb-4">
              {needsProfile ? "Complete Your Profile" : needsVerification ? "Verify Your Email" : "Eligibility Pending"}
            </h1>

            <p className="text-fg-secondary mb-8 max-w-md mx-auto">
              {needsProfile
                ? "Create your anonymous profile to start matching with other participants."
                : needsVerification
                ? "Please verify your email address before you can participate in matching."
                : "Your eligibility is being reviewed by our team. You'll be notified once approved."}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {needsProfile && (
                <Button size="lg" asChild>
                  <a href="/profile">Create Profile <ArrowRight className="h-5 w-5 ml-2" /></a>
                </Button>
              )}
              {needsVerification && (
                <Button size="lg" variant="outline" asChild>
                  <a href="/auth/verify-email">Resend Verification</a>
                </Button>
              )}
            </div>

            <div className="mt-10 p-6 bg-bg-card rounded-2xl border border-border-primary">
              <h3 className="font-semibold text-fg-primary mb-4">Requirements Checklist</h3>
              <ul className="space-y-3 text-left">
                <li className="flex items-center gap-3">
                  <CheckCircle className={`h-5 w-5 ${hasProfile ? "text-success-500" : "text-fg-muted"}`} />
                  <span className={hasProfile ? "text-fg-primary" : "text-fg-muted"}>Create anonymous profile</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className={`h-5 w-5 ${isVerified ? "text-success-500" : "text-fg-muted"}`} />
                  <span className={isVerified ? "text-fg-primary" : "text-fg-muted"}>Verify email address</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle className={`h-5 w-5 ${isEligible ? "text-success-500" : "text-fg-muted"}`} />
                  <span className={isEligible ? "text-fg-primary" : "text-fg-muted"}>Eligibility approved</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-12">
        {/* Header */}
        <div className="mb-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="font-display font-semibold text-3xl md:text-4xl text-fg-primary">
                Your Matches
              </h1>
              <p className="text-fg-secondary mt-1">
                {matches.length} potential connection{matches.length !== 1 ? "s" : ""} waiting for you
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="bg-gradient-to-br from-burgundy-50 to-rose-50 dark:from-burgundy-950/50 dark:to-rose-950/50 border-burgundy-200/50 dark:border-burgundy-800/50">
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-display font-bold text-burgundy-700 dark:text-burgundy-300">
                  {matches.length}
                </p>
                <p className="text-sm text-burgundy-600 dark:text-burgundy-400">Total Matches</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-display font-bold text-fg-primary">
                  {matches.filter((m) => m.chat_request_status === "pending").length}
                </p>
                <p className="text-sm text-fg-secondary">Sent Requests</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-display font-bold text-fg-primary">
                  {matches.filter((m) => m.chat_request_status === "accepted").length}
                </p>
                <p className="text-sm text-fg-secondary">Active Conversations</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Matches Grid */}
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-32 bg-bg-tertiary rounded-xl mb-4" />
                  <div className="h-6 bg-bg-tertiary rounded w-3/4 mb-2" />
                  <div className="h-4 bg-bg-tertiary rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : matches.length === 0 ? (
          <div className="text-center py-16">
            <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <HeartOff className="h-12 w-12 text-burgundy-400 dark:text-burgundy-600" />
            </div>
            <h2 className="font-display font-semibold text-2xl text-fg-primary mb-3">No matches yet</h2>
            <p className="text-fg-secondary mb-6 max-w-md mx-auto">
              You don't have any matches at the moment. New matching rounds happen periodically — check back soon!
            </p>
            <Button variant="outline" onClick={() => setShowNoMatches(true)}>
              <Sparkles className="h-4 w-4 mr-2" /> Notify me when matching opens
            </Button>
          </div>
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {matches.map((match) => (
                <Card key={match.id} className="overflow-hidden transition-all hover:shadow-xl" data-testid="match-card">
                  <div className="relative h-40 bg-gradient-to-br from-burgundy-100 to-rose-100 dark:from-burgundy-900/50 dark:to-rose-900/50">
                    <div className="absolute inset-0 bg-[url('/pattern.svg')] opacity-5" />
                    <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-burgundy-600/20 to-transparent dark:from-burgundy-900/30" />
                  </div>

                  <CardContent className="p-6 pt-4">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="relative">
                        <div className="h-16 w-16 rounded-full bg-gradient-to-br from-burgundy-400 to-rose-400 flex items-center justify-center text-white text-2xl font-display font-bold">
                          {match.matched_profile.anonymous_display_name?.charAt(0).toUpperCase() || "?"}
                        </div>
                        {match.chat_request_status === "accepted" && (
                          <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-success-500">
                            <CheckCircle className="h-4 w-4 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-display font-semibold text-xl text-fg-primary truncate">
                          {match.matched_profile.anonymous_display_name || "Anonymous"}
                        </h3>
                        <p className="text-sm text-fg-muted">#{match.matched_profile.anonymous_identifier}</p>
                      </div>
                      {match.chat_request_status === "accepted" && (
                        <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-success-100 dark:bg-success-900/30 text-success-700 dark:text-success-300 text-xs font-medium">
                          <MessageCircle className="h-3 w-3" />
                          Connected
                        </span>
                      )}
                    </div>

                    {match.matched_profile.introduction && (
                      <p className="text-fg-secondary text-sm mb-4 line-clamp-3 italic">
                        "{match.matched_profile.introduction}"
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-4 border-t border-border-primary">
                      <span className="text-xs text-fg-muted">
                        Matched: {new Date(match.created_at).toLocaleDateString()}
                      </span>

                      {match.status === "pending" ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-1 rounded-full bg-warning-100 dark:bg-warning-900/30 text-warning-700 dark:text-warning-300 text-xs font-medium" data-testid="pending-badge">
                            Awaiting acceptance
                          </span>
                          {((match.participant_a_id === profile?.id && match.participant_a_accepted) ||
                            (match.participant_b_id === profile?.id && match.participant_b_accepted)) ? (
                            <span className="text-xs text-fg-muted">You accepted — waiting for the other person.</span>
                          ) : (
                            <>
                              <Button size="sm" loading={sendingRequest === match.id} onClick={() => handleMatchResponse(match, true)}>
                                Accept match
                              </Button>
                              <Button size="sm" variant="ghost" disabled={sendingRequest === match.id} onClick={() => handleMatchResponse(match, false)}>
                                Decline
                              </Button>
                            </>
                          )}
                        </div>
                      ) : match.status === "active" && match.chat_request_status === "pending" ? (
                        <span className="text-xs text-fg-muted">Chat request sent</span>
                      ) : match.status === "active" && match.chat_request_status === "accepted" ? (
                        <Button size="sm" variant="secondary" asChild>
                          <a href={`/messages?conversation=${match.id}`}>
                            <MessageCircle className="h-4 w-4 mr-1" /> Chat
                          </a>
                        </Button>
                      ) : match.status === "active" ? (
                        <Button
                          size="sm"
                          loading={sendingRequest === match.id}
                          onClick={() => handleChatRequest(match)}
                          className="w-full sm:w-auto"
                          data-testid="request-chat-btn"
                        >
                          <MessageCircle className="h-4 w-4 mr-1" /> Send Chat Request
                        </Button>
                      ) : (
                        <span className="text-xs text-fg-muted">This match is no longer active.</span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {matches.length > 0 && (
              <div className="mt-8 text-center">
                <p className="text-fg-secondary">
                  {matches.length} match{matches.length !== 1 ? "es" : ""} found. New matching rounds happen weekly!
                </p>
              </div>
            )}
          </>
        )}

        {/* Received Chat Requests */}
        {chatRequests.length > 0 && (
          <div className="mt-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display font-semibold text-2xl text-fg-primary">Chat Requests</h2>
              <span className="px-3 py-1 rounded-full bg-burgundy-100 dark:bg-burgundy-900/50 text-burgundy-700 dark:text-burgundy-300 text-sm font-medium">
                {chatRequests.length} received
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {chatRequests.map((request) => (
                <Card key={request.id} className="overflow-hidden" data-testid="chat-request-card">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="h-16 w-16 rounded-full bg-gradient-to-br from-burgundy-400 to-rose-400 flex items-center justify-center text-white text-2xl font-display font-bold">
                        {request.sender_profile.anonymous_display_name?.charAt(0).toUpperCase() || "?"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-display font-semibold text-xl text-fg-primary truncate">
                          {request.sender_profile.anonymous_display_name || "Anonymous"}
                        </h3>
                        <p className="text-sm text-fg-muted">#{request.sender_profile.anonymous_identifier}</p>
                      </div>
                      <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-warning-100 dark:bg-warning-900/30 text-warning-700 dark:text-warning-300 text-xs font-medium">
                        <MessageCircle className="h-3 w-3" />
                        Awaiting Response
                      </span>
                    </div>

                    {request.message && (
                      <p className="text-fg-secondary text-sm mb-4 line-clamp-3 italic bg-bg-tertiary p-3 rounded-lg">
                        "{request.message}"
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-border-primary">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeclineChatRequest(request.id)}
                        data-testid="decline-chat-btn"
                        className="text-error-600 hover:bg-error-50 dark:hover:bg-error-900/20"
                      >
                        <X className="h-4 w-4 mr-1" /> Decline
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleAcceptChatRequest(request.id)}
                        data-testid="accept-chat-btn"
                      >
                        <CheckCircle className="h-4 w-4 mr-1" /> Accept
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Chat Request Modal */}
        <Dialog open={chatRequestModal.open} onOpenChange={(open) => setChatRequestModal({ open, match: chatRequestModal.match })}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Request Chat</DialogTitle>
              <DialogDescription>
                Send a chat request to {chatRequestModal.match?.matched_profile.anonymous_display_name || "your match"}. They'll need to accept before you can start messaging.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label htmlFor="chat-message" className="block text-sm font-medium text-fg-primary mb-2">
                  Message (optional)
                </label>
                <Textarea
                  id="chat-message"
                  name="message"
                  placeholder="Say hi and introduce yourself..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  rows={4}
                  className="w-full"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setChatRequestModal({ open: false, match: null })}>
                Cancel
              </Button>
              <Button
                onClick={handleSendChatRequest}
                loading={sendingRequest === chatRequestModal.match?.id}
              >
                <Send className="h-4 w-4 mr-1" />
                Send Request
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}

export default function MatchingPage() {
  return (
    <Suspense fallback={
      <MainLayout>
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <Loader2 className="mx-auto h-12 w-12 text-burgundy-600 animate-spin" />
            <p className="mt-4 text-fg-secondary">Loading matches...</p>
          </div>
        </div>
      </MainLayout>
    }>
      <MatchingContent />
    </Suspense>
  );
}