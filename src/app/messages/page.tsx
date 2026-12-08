"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MessageCircle, MessageSquare, Heart, Loader2, Send, Check, CheckCheck, Clock, X, Shield, ArrowLeft, ChevronDown, MoreVertical, Flag, UserX, ShieldCheck, AlertTriangle } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Avatar, AvatarFallback } from "@/components/ui";
import { ScrollArea } from "@/components/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui";
import { Textarea } from "@/components/ui";
import { Label } from "@/components/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { useParticipant } from "@/hooks/use-participant";
import { useNotifications } from "@/hooks/use-notifications";
import { createClient } from "@/lib/supabase/client";
import type { Conversation, Message, ParticipantProfile } from "@/types/database";
import { useToast } from "@/components/ui/use-toast";
import { endConversation, blockUser, reportUser } from "@/lib/actions/conversations";

// Check for E2E test bypass cookie (client-side only)
function hasE2EBypass(): boolean {
  if (typeof window === "undefined") return false;
  return document.cookie.includes('e2e-test-bypass=true');
}

// Check if we're in development or E2E test mode (matching matching page logic)
const isDevMode = typeof window !== "undefined" && (!process.env.NEXT_PUBLIC_SUPABASE_URL || hasE2EBypass());

interface ConversationWithDetails extends Conversation {
  other_participant: ParticipantProfile;
  other_participant_id: string;
  last_message?: Message;
  unread_count: number;
}

function MessagesContent() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { profile, loading: profileLoading } = useParticipant();
  const { unreadCount, refetch: refetchNotifications } = useNotifications();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  const [conversations, setConversations] = useState<ConversationWithDetails[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<ConversationWithDetails | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [messageLoading, setMessageLoading] = useState(false);

  // Block/Report/End Conversation modals
  const [showEndConversationModal, setShowEndConversationModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [endConversationReason, setEndConversationReason] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [reportReason, setReportReason] = useState("");
  const [reportCategory, setReportCategory] = useState<string>("harassment");
  const [isEndingConversation, setIsEndingConversation] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);
  const [isReporting, setIsReporting] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/auth/login?redirect=/messages");
    }
  }, [authLoading, isAuthenticated, router]);

  // Mock conversations for dev/E2E mode
  const mockConversations: ConversationWithDetails[] = [
    {
      id: "mock-conv-1",
      match_id: "mock-match-1",
      chat_request_id: "mock-chat-req-1",
      participant_a_id: "mock-profile-1",
      participant_b_id: "mock-profile-2",
      status: "active",
      started_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      ended_at: null,
      ended_by: null,
      ended_reason: null,
      last_message_at: new Date(Date.now() - 3600000).toISOString(),
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      updated_at: new Date(Date.now() - 3600000).toISOString(),
      other_participant: {
        id: "mock-profile-2",
        user_id: "mock-user-2",
        anonymous_display_name: "RoseLover",
        anonymous_identifier: "RL7X9K",
        introduction: "Looking for someone to share sunsets with",
        is_eligible: true,
        is_verified: true,
        withdrawal_requested_at: null,
        suspended_at: null,
        suspension_reason: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      other_participant_id: "mock-profile-2",
      unread_count: 2,
      last_message: {
        id: "mock-msg-1",
        conversation_id: "mock-conv-1",
        sender_id: "mock-profile-2",
        content: "Hey! I saw your profile and thought we'd get along great. Want to chat?",
        status: "sent",
        sent_at: new Date(Date.now() - 3600000).toISOString(),
        delivered_at: null,
        read_at: null,
        created_at: new Date(Date.now() - 3600000).toISOString(),
      },
    },
    {
      id: "mock-conv-2",
      match_id: "mock-match-2",
      chat_request_id: "mock-chat-req-2",
      participant_a_id: "mock-profile-3",
      participant_b_id: "mock-profile-1",
      status: "active",
      started_at: new Date(Date.now() - 86400000 * 5).toISOString(),
      ended_at: null,
      ended_by: null,
      ended_reason: null,
      last_message_at: new Date(Date.now() - 86400000).toISOString(),
      created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
      updated_at: new Date(Date.now() - 86400000).toISOString(),
      other_participant: {
        id: "mock-profile-3",
        user_id: "mock-user-3",
        anonymous_display_name: "SunsetChaser",
        anonymous_identifier: "SC3M8N",
        introduction: "Let's watch the sunset together sometime",
        is_eligible: true,
        is_verified: true,
        withdrawal_requested_at: null,
        suspended_at: null,
        suspension_reason: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      other_participant_id: "mock-profile-3",
      unread_count: 0,
      last_message: {
        id: "mock-msg-2",
        conversation_id: "mock-conv-2",
        sender_id: "mock-profile-1",
        content: "That sounds amazing! I love photography too.",
        status: "read",
        sent_at: new Date(Date.now() - 86400000).toISOString(),
        delivered_at: new Date(Date.now() - 86400000 + 60000).toISOString(),
        read_at: new Date(Date.now() - 86400000 + 120000).toISOString(),
        created_at: new Date(Date.now() - 86400000).toISOString(),
      },
    },
    {
      id: "mock-conv-3",
      match_id: "mock-match-3",
      chat_request_id: "mock-chat-req-3",
      participant_a_id: "mock-profile-1",
      participant_b_id: "mock-profile-4",
      status: "active",
      started_at: new Date(Date.now() - 86400000).toISOString(),
      ended_at: null,
      ended_by: null,
      ended_reason: null,
      last_message_at: new Date(Date.now() - 1800000).toISOString(),
      created_at: new Date(Date.now() - 86400000).toISOString(),
      updated_at: new Date(Date.now() - 1800000).toISOString(),
      other_participant: {
        id: "mock-profile-4",
        user_id: "mock-user-4",
        anonymous_display_name: "BookWorm",
        anonymous_identifier: "BW9P2Q",
        introduction: "Looking for a fellow book lover",
        is_eligible: true,
        is_verified: true,
        withdrawal_requested_at: null,
        suspended_at: null,
        suspension_reason: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      other_participant_id: "mock-profile-4",
      unread_count: 1,
      last_message: {
        id: "mock-msg-3",
        conversation_id: "mock-conv-3",
        sender_id: "mock-profile-4",
        content: "Just finished a great mystery novel! Any recommendations?",
        status: "sent",
        sent_at: new Date(Date.now() - 1800000).toISOString(),
        delivered_at: null,
        read_at: null,
        created_at: new Date(Date.now() - 1800000).toISOString(),
      },
    },
  ];

  const mockMessages: Record<string, Message[]> = {
    "mock-conv-1": [
      {
        id: "mock-msg-1-1",
        conversation_id: "mock-conv-1",
        sender_id: "mock-profile-2",
        content: "Hey! I saw your profile and thought we'd get along great. Want to chat?",
        status: "read",
        sent_at: new Date(Date.now() - 3600000).toISOString(),
        delivered_at: new Date(Date.now() - 3590000).toISOString(),
        read_at: new Date(Date.now() - 3580000).toISOString(),
        created_at: new Date(Date.now() - 3600000).toISOString(),
      },
      {
        id: "mock-msg-1-2",
        conversation_id: "mock-conv-1",
        sender_id: "mock-profile-1",
        content: "Hi! Thanks for reaching out. I'd love to chat. What made you reach out?",
        status: "read",
        sent_at: new Date(Date.now() - 3500000).toISOString(),
        delivered_at: new Date(Date.now() - 3490000).toISOString(),
        read_at: new Date(Date.now() - 3480000).toISOString(),
        created_at: new Date(Date.now() - 3500000).toISOString(),
      },
      {
        id: "mock-msg-1-3",
        conversation_id: "mock-conv-1",
        sender_id: "mock-profile-2",
        content: "Your introduction about sunsets really resonated with me. I love watching them too!",
        status: "sent",
        sent_at: new Date(Date.now() - 3400000).toISOString(),
        delivered_at: null,
        read_at: null,
        created_at: new Date(Date.now() - 3400000).toISOString(),
      },
      {
        id: "mock-msg-1-4",
        conversation_id: "mock-conv-1",
        sender_id: "mock-profile-2",
        content: "Do you have a favorite spot to watch the sunset?",
        status: "sent",
        sent_at: new Date(Date.now() - 3600000).toISOString(),
        delivered_at: null,
        read_at: null,
        created_at: new Date(Date.now() - 3600000).toISOString(),
      },
    ],
    "mock-conv-2": [
      {
        id: "mock-msg-2-1",
        conversation_id: "mock-conv-2",
        sender_id: "mock-profile-3",
        content: "Hey! Your profile caught my eye. Love the photo!",
        status: "read",
        sent_at: new Date(Date.now() - 86400000).toISOString(),
        delivered_at: new Date(Date.now() - 86400000 + 60000).toISOString(),
        read_at: new Date(Date.now() - 86400000 + 120000).toISOString(),
        created_at: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: "mock-msg-2-2",
        conversation_id: "mock-conv-2",
        sender_id: "mock-profile-1",
        content: "That sounds amazing! I love photography too.",
        status: "read",
        sent_at: new Date(Date.now() - 86400000 + 180000).toISOString(),
        delivered_at: new Date(Date.now() - 86400000 + 240000).toISOString(),
        read_at: new Date(Date.now() - 86400000 + 300000).toISOString(),
        created_at: new Date(Date.now() - 86400000 + 180000).toISOString(),
      },
    ],
    "mock-conv-3": [
      {
        id: "mock-msg-3-1",
        conversation_id: "mock-conv-3",
        sender_id: "mock-profile-4",
        content: "Just finished a great mystery novel! Any recommendations?",
        status: "sent",
        sent_at: new Date(Date.now() - 1800000).toISOString(),
        delivered_at: null,
        read_at: null,
        created_at: new Date(Date.now() - 1800000).toISOString(),
      },
    ],
  };

  // Fetch conversations
  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      if (!isAuthenticated || !profile) return;

      // In dev/E2E mode, use mock data
      if (isDevMode) {
        setConversations(mockConversations);
        const convId = searchParams.get("conversation");
        if (convId) {
          const conv = mockConversations.find((c) => c.id === convId);
          if (conv) setSelectedConversation(conv);
        } else if (mockConversations.length > 0) {
          setSelectedConversation(mockConversations[0]);
        }
        setLoading(false);
        return;
      }

      const fetchConversations = async () => {
      const supabase = createClient();
      try {
        const { data, error } = await supabase
          .from("conversations")
          .select(`
            *,
            participant_a:participant_profiles!conversations_participant_a_id_fkey(*),
            participant_b:participant_profiles!conversations_participant_b_id_fkey(*),
            last_message:messages!conversations_last_message_id_fkey(*)
          `)
          .or(`participant_a_id.eq.${profile.id},participant_b_id.eq.${profile.id}`)
          .order("updated_at", { ascending: false });

        if (error) throw error;

        // Get unread counts for each conversation
        const conversationsWithUnread = await Promise.all(
          (data || []).map(async (conv) => {
            const otherParticipant = conv.participant_a_id === profile.id ? conv.participant_b : conv.participant_a;
            const { count } = await supabase
              .from("messages")
              .select("*", { count: "exact", head: true })
              .eq("conversation_id", conv.id)
              .neq("sender_id", profile.id)
              .eq("status", "sent");

            return {
              ...conv,
              other_participant: otherParticipant,
              other_participant_id: otherParticipant?.id || "",
              unread_count: count || 0,
            } as ConversationWithDetails;
          })
        );

        setConversations(conversationsWithUnread);

        // Auto-select conversation from URL param
        const convId = searchParams.get("conversation");
        if (convId) {
          const conv = conversationsWithUnread.find((c) => c.id === convId);
          if (conv) setSelectedConversation(conv);
        } else if (conversationsWithUnread.length > 0) {
          setSelectedConversation(conversationsWithUnread[0]);
        }
      } catch (error) {
        console.error("Failed to fetch conversations:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to load conversations.",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
    }, 0);
  }, [isAuthenticated, profile?.id, toast, searchParams]);

  // Fetch messages when conversation changes
  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      if (!selectedConversation) {
        setMessages([]);
        return;
      }

      // In dev/E2E mode, use mock data
      if (isDevMode) {
        setMessages(mockMessages[selectedConversation.id] || []);
        setMessageLoading(false);
        return;
      }

      const fetchMessages = async () => {
      const supabase = createClient();
      try {
        setMessageLoading(true);
        const { data, error } = await supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", selectedConversation.id)
          .order("created_at", { ascending: true });

        if (error) throw error;
        setMessages(data || []);

        // Mark as read
        const unreadIds = (data || [])
          .filter((m) => m.receiver_id === profile?.id && m.status === "sent")
          .map((m) => m.id);

        if (unreadIds.length > 0) {
          await supabase
            .from("messages")
            .update({ status: "delivered", delivered_at: new Date().toISOString() })
            .in("id", unreadIds);

          // Update local conversation unread count
          setConversations((prev) =>
            prev.map((c) =>
              c.id === selectedConversation.id ? { ...c, unread_count: 0 } : c
            )
          );
          refetchNotifications();
        }
      } catch (error) {
        console.error("Failed to fetch messages:", error);
      } finally {
        setMessageLoading(false);
      }
    };

    fetchMessages();
    }, 0);
  }, [selectedConversation, profile?.id, refetchNotifications]);

  // Subscribe to new messages
  useEffect(() => {
    if (!selectedConversation) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`messages:${selectedConversation.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${selectedConversation.id}`,
        },
        (payload) => {
          const newMessage = payload.new as Message;
          setMessages((prev) => [...prev, newMessage]);

          // Update conversation last message
          setConversations((prev) =>
            prev.map((c) =>
              c.id === selectedConversation.id
                ? { ...c, last_message: newMessage, updated_at: newMessage.created_at }
                : c
            )
          );

          // Mark as delivered if we're the receiver (not the sender)
          if (newMessage.sender_id !== profile?.id) {
            supabase
              .from("messages")
              .update({ status: "delivered", delivered_at: new Date().toISOString() })
              .eq("id", newMessage.id);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedConversation, profile?.id]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation || sending) return;

    const content = newMessage.trim();
    setNewMessage("");
    setSending(true);

    // In dev/E2E mode, handle locally without Supabase
    if (isDevMode) {
      const now = new Date().toISOString();
      const optimisticMessage: Message = {
        id: `mock-msg-${Date.now()}`,
        conversation_id: selectedConversation.id,
        sender_id: profile!.id,
        content,
        status: "sent",
        sent_at: now,
        delivered_at: null,
        read_at: null,
        created_at: now,
      };

      // Optimistic update
      setMessages((prev) => [...prev, optimisticMessage]);

      // Simulate delivery
      setTimeout(() => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === optimisticMessage.id ? { ...m, status: "delivered", delivered_at: new Date().toISOString() } : m
          )
        );
        // Update conversation last message
        setConversations((prev) =>
          prev.map((c) =>
            c.id === selectedConversation.id
              ? { ...c, last_message: optimisticMessage, updated_at: optimisticMessage.created_at }
              : c
          )
        );
      }, 500);

      setSending(false);
      return;
    }

    const supabase = createClient();
    try {
      const { data, error } = await supabase
        .from("messages")
        .insert({
          conversation_id: selectedConversation.id,
          sender_id: profile!.id,
          content,
          status: "sent",
        })
        .select()
        .single();

      if (error) throw error;

      // Optimistic update
      setMessages((prev) => [...prev, data]);
    } catch (error) {
      console.error("Failed to send message:", error);
      setNewMessage(content);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send message. Please try again.",
      });
    } finally {
      setSending(false);
    }
  };

  const handleEndConversation = async () => {
    if (!selectedConversation) return;
    setIsEndingConversation(true);
    try {
      const formData = new FormData();
      formData.append("conversation_id", selectedConversation.id);
      if (endConversationReason.trim()) {
        formData.append("reason", endConversationReason.trim());
      }

      const result = await endConversation(formData);
      if (result.error) {
        throw new Error(typeof result.error === "string" ? result.error : "Failed to end conversation");
      }

      toast({ title: "Conversation Ended", description: "The conversation has been ended." });
      setShowEndConversationModal(false);
      setEndConversationReason("");
      // Refresh conversations
      const supabase = createClient();
      const { data } = await supabase
        .from("conversations")
        .select(`
          *,
          participant_a:participant_profiles!conversations_participant_a_id_fkey(*),
          participant_b:participant_profiles!conversations_participant_b_id_fkey(*),
          last_message:messages!conversations_last_message_id_fkey(*)
        `)
        .or(`participant_a_id.eq.${profile!.id},participant_b_id.eq.${profile!.id}`)
        .order("updated_at", { ascending: false });

      if (data) {
        const conversationsWithUnread = await Promise.all(
          data.map(async (conv) => {
            const otherParticipant = conv.participant_a_id === profile!.id ? conv.participant_b : conv.participant_a;
            const { count } = await supabase
              .from("messages")
              .select("*", { count: "exact", head: true })
              .eq("conversation_id", conv.id)
              .neq("sender_id", profile!.id)
              .eq("status", "sent");

            return {
              ...conv,
              other_participant: otherParticipant,
              other_participant_id: otherParticipant?.id || "",
              unread_count: count || 0,
            } as ConversationWithDetails;
          })
        );
        setConversations(conversationsWithUnread);
        setSelectedConversation(null);
      }
    } catch (error) {
      console.error("Failed to end conversation:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to end conversation",
      });
    } finally {
      setIsEndingConversation(false);
    }
  };

  const handleBlockUser = async () => {
    if (!selectedConversation) return;
    setIsBlocking(true);
    try {
      const formData = new FormData();
      formData.append("blocked_user_id", selectedConversation.other_participant_id);
      if (blockReason.trim()) {
        formData.append("reason", blockReason.trim());
      }

      const result = await blockUser(formData);
      if (result.error) {
        throw new Error(typeof result.error === "string" ? result.error : "Failed to block user");
      }

      toast({ title: "User Blocked", description: "The user has been blocked and the conversation ended." });
      setShowBlockModal(false);
      setBlockReason("");
      // Refresh conversations
      const supabase = createClient();
      const { data } = await supabase
        .from("conversations")
        .select(`
          *,
          participant_a:participant_profiles!conversations_participant_a_id_fkey(*),
          participant_b:participant_profiles!conversations_participant_b_id_fkey(*),
          last_message:messages!conversations_last_message_id_fkey(*)
        `)
        .or(`participant_a_id.eq.${profile!.id},participant_b_id.eq.${profile!.id}`)
        .order("updated_at", { ascending: false });

      if (data) {
        const conversationsWithUnread = await Promise.all(
          data.map(async (conv) => {
            const otherParticipant = conv.participant_a_id === profile!.id ? conv.participant_b : conv.participant_a;
            const { count } = await supabase
              .from("messages")
              .select("*", { count: "exact", head: true })
              .eq("conversation_id", conv.id)
              .neq("sender_id", profile!.id)
              .eq("status", "sent");

            return {
              ...conv,
              other_participant: otherParticipant,
              other_participant_id: otherParticipant?.id || "",
              unread_count: count || 0,
            } as ConversationWithDetails;
          })
        );
        setConversations(conversationsWithUnread);
        setSelectedConversation(null);
      }
    } catch (error) {
      console.error("Failed to block user:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to block user",
      });
    } finally {
      setIsBlocking(false);
    }
  };

  const handleReportUser = async () => {
    if (!selectedConversation) return;
    setIsReporting(true);
    try {
      const formData = new FormData();
      formData.append("reported_user_id", selectedConversation.other_participant_id);
      formData.append("conversation_id", selectedConversation.id);
      formData.append("reason", reportReason.trim());
      formData.append("category", reportCategory);

      const result = await reportUser(formData);
      if (result.error) {
        throw new Error(typeof result.error === "string" ? result.error : "Failed to report user");
      }

      toast({ title: "Report Submitted", description: "Your report has been submitted for review." });
      setShowReportModal(false);
      setReportReason("");
    } catch (error) {
      console.error("Failed to report user:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to submit report",
      });
    } finally {
      setIsReporting(false);
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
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
      <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
        {/* Conversations Sidebar */}
        <aside className="w-full md:w-96 lg:w-[380px] border-r border-border-primary bg-bg-card flex flex-col hidden md:flex">
          <div className="p-4 border-b border-border-primary">
            <h2 className="font-display font-semibold text-xl text-fg-primary">Messages</h2>
            <p className="text-sm text-fg-muted mt-1">
              {conversations.length} conversation{conversations.length !== 1 ? "s" : ""}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-4">
                      <div className="flex gap-3">
                        <div className="h-10 w-10 rounded-full bg-bg-tertiary" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-bg-tertiary rounded w-3/4" />
                          <div className="h-3 bg-bg-tertiary rounded w-1/2" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                <MessageSquare className="h-16 w-16 text-fg-muted/50 mb-4" />
                <h3 className="font-semibold text-fg-primary mb-2">No Conversations Yet</h3>
                <p className="text-fg-secondary text-sm max-w-xs">
                  When you accept a chat request or someone accepts yours, your conversation will appear here.
                </p>
                <Button variant="outline" asChild className="mt-4">
                  <a href="/matching">Find Matches <MessageCircle className="h-4 w-4 ml-2" /></a>
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {conversations.map((conv) => (
                  <Button
                    key={conv.id}
                    variant={selectedConversation?.id === conv.id ? "primary" : "ghost"}
                    className="w-full justify-start gap-3 p-3 rounded-xl transition-all"
                    onClick={() => setSelectedConversation(conv)}
                    data-testid="conversation-item"
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="text-sm font-medium">
                        {conv.other_participant.anonymous_display_name?.charAt(0).toUpperCase() || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-fg-primary truncate">
                          {conv.other_participant.anonymous_display_name}
                        </p>
                        <span className="text-xs text-fg-muted whitespace-nowrap">
                          {formatTime(conv.last_message?.created_at || conv.updated_at)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 truncate">
                        {conv.last_message && (
                          <>
                            {conv.last_message.sender_id === profile?.id && (
                              <span className="text-xs text-fg-muted flex items-center gap-1">
                                {conv.last_message.status === "read" ? (
                                  <CheckCheck className="h-3 w-3" />
                                ) : conv.last_message.status === "delivered" ? (
                                  <Check className="h-3 w-3" />
                                ) : (
                                  <Clock className="h-3 w-3" />
                                )}
                              </span>
                            )}
                            <span className="text-sm text-fg-secondary truncate">
                              {conv.last_message?.content || "No messages yet"}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    {conv.unread_count > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-burgundy-600 text-white text-xs font-medium px-1.5">
                        {conv.unread_count > 9 ? "9+" : conv.unread_count}
                      </span>
                    )}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Chat Header */}
          <div className="flex items-center justify-between p-4 border-b border-border-primary bg-bg-card">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" className="md:hidden p-2" onClick={() => window.history.back()}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              {selectedConversation ? (
                <>
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="text-sm font-medium">
                      {selectedConversation.other_participant.anonymous_display_name?.charAt(0).toUpperCase() || "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-fg-primary">
                      {selectedConversation.other_participant.anonymous_display_name}
                    </p>
                    <p className="text-xs text-fg-muted">
                      #{selectedConversation.other_participant.anonymous_identifier}
                    </p>
                  </div>
                </>
              ) : (
                <div className="text-center flex-1">
                  <MessageSquare className="mx-auto h-10 w-10 text-fg-muted/50 mb-2" />
                  <p className="text-fg-secondary">Select a conversation</p>
                  <p className="text-xs text-fg-muted">Or start a new one from Matching</p>
                </div>
              )}
            </div>

            {selectedConversation && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-9 w-9 p-2" data-testid="conversation-menu-trigger">
                    <MoreVertical className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      // TODO: Implement identity reveal request
                      toast({
                        title: "Coming Soon",
                        description: "Identity reveal requests will be available soon.",
                      });
                    }}
                    data-testid="identity-reveal-btn"
                  >
                    <Shield className="h-4 w-4 mr-2" /> Request Identity Reveal
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setShowEndConversationModal(true)} data-testid="end-conversation-btn">
                    <X className="h-4 w-4 mr-2" /> End Conversation
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShowBlockModal(true)} className="text-warning-600" data-testid="block-user-btn">
                    <UserX className="h-4 w-4 mr-2" /> Block User
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShowReportModal(true)} className="text-error-600" data-testid="report-user-btn">
                    <Flag className="h-4 w-4 mr-2" /> Report User
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ scrollBehavior: "smooth" }}>
            {selectedConversation ? (
              <>
                <div data-testid="message-thread">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                    <MessageCircle className="h-12 w-12 text-fg-muted/50 mb-4" />
                    <h3 className="font-semibold text-fg-primary mb-2">No Messages Yet</h3>
                    <p className="text-fg-secondary text-sm">Send the first message to start the conversation!</p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex gap-2 ${message.sender_id === profile?.id ? "justify-end" : "justify-start"}`}
                    >
                      {message.sender_id !== profile?.id && (
                        <Avatar className="h-8 w-8 flex-shrink-0">
                          <AvatarFallback className="text-xs">
                            {selectedConversation.other_participant.anonymous_display_name?.charAt(0).toUpperCase() || "?"}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <div
                        className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                          message.sender_id === profile?.id
                            ? "bg-burgundy-600 text-white rounded-tr-sm"
                            : "bg-bg-tertiary text-fg-primary rounded-tl-sm"
                        }`}
                      >
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        <div className={`flex items-center gap-1 mt-1 text-xs ${message.sender_id === profile?.id ? "justify-end text-white/70" : "justify-start text-fg-muted"}`}>
                          <span>{formatTime(message.created_at)}</span>
                          {message.sender_id === profile?.id && (
                            <span data-testid="message-status">
                              {message.status === "read" ? (
                                <CheckCheck className="h-3 w-3" />
                              ) : message.status === "delivered" ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <Clock className="h-3 w-3" />
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <MessageSquare className="h-16 w-16 text-fg-muted/50 mb-4" />
                <h3 className="font-semibold text-fg-primary mb-2">Select a Conversation</h3>
                <p className="text-fg-secondary">Choose a conversation from the sidebar to start messaging.</p>
              </div>
            )}
          </div>

          {/* Message Input */}
          {selectedConversation && (
            <div className="p-4 border-t border-border-primary bg-bg-card">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  disabled={sending}
                  className="flex-1"
                  maxLength={4000}
                  aria-label="Message"
                  data-testid="message-input"
                />
                <Button type="submit" size="sm" className="h-10 w-10 p-0" loading={sending} disabled={!newMessage.trim() || sending} data-testid="send-message-btn">
                  <Send className="h-5 w-5" />
                </Button>
              </form>
              <p className="text-xs text-fg-muted text-center mt-2">
                Messages are private and only visible to you and {selectedConversation.other_participant.anonymous_display_name}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* End Conversation Modal */}
      <Dialog open={showEndConversationModal} onOpenChange={setShowEndConversationModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>End Conversation</DialogTitle>
            <DialogDescription>
              Are you sure you want to end this conversation with {selectedConversation?.other_participant.anonymous_display_name}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="endReason" className="block text-sm font-medium text-fg-primary mb-1">
                Reason (Optional)
              </Label>
              <Textarea
                id="endReason"
                value={endConversationReason}
                onChange={(e) => setEndConversationReason(e.target.value)}
                placeholder="Let us know why you're ending this conversation..."
                rows={3}
                className="w-full"
                maxLength={500}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEndConversationModal(false)} disabled={isEndingConversation}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleEndConversation} loading={isEndingConversation} data-testid="end-conversation-btn">
              End Conversation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Block User Modal */}
      <Dialog open={showBlockModal} onOpenChange={setShowBlockModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Block User</DialogTitle>
            <DialogDescription>
              Blocking {selectedConversation?.other_participant.anonymous_display_name} will:
              <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                <li>End your current conversation</li>
                <li>Prevent them from matching with you again</li>
                <li>Decline any pending chat requests or identity reveals</li>
                <li>Hide their profile from your matches</li>
              </ul>
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="blockReason" className="block text-sm font-medium text-fg-primary mb-1">
                Reason (Optional)
              </Label>
              <Textarea
                id="blockReason"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="Why are you blocking this user?"
                rows={3}
                className="w-full"
                maxLength={500}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBlockModal(false)} disabled={isBlocking}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleBlockUser} loading={isBlocking} data-testid="block-user-btn">
              <UserX className="h-4 w-4 mr-2" /> Block User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report User Modal */}
      <Dialog open={showReportModal} onOpenChange={setShowReportModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Report User</DialogTitle>
            <DialogDescription>
              Report {selectedConversation?.other_participant.anonymous_display_name} for violating our community guidelines. Our moderation team will review your report.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="reportCategory" className="block text-sm font-medium text-fg-primary mb-1">
                Category
              </Label>
              <Select value={reportCategory} onValueChange={setReportCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="harassment">Harassment or Bullying</SelectItem>
                  <SelectItem value="inappropriate_content">Inappropriate Content</SelectItem>
                  <SelectItem value="spam">Spam or Scam</SelectItem>
                  <SelectItem value="fake_profile">Fake Profile</SelectItem>
                  <SelectItem value="safety_concern">Safety Concern</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="reportReason" className="block text-sm font-medium text-fg-primary mb-1">
                Details (Required)
              </Label>
              <Textarea
                id="reportReason"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Please provide details about what happened..."
                rows={4}
                className="w-full"
                maxLength={2000}
                required
              />
              <p className="mt-1 text-xs text-fg-muted">Minimum 10 characters required.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReportModal(false)} disabled={isReporting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReportUser} loading={isReporting} disabled={reportReason.trim().length < 10} data-testid="report-user-btn">
              <Flag className="h-4 w-4 mr-2" /> Submit Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Identity Reveal Modal (Placeholder for Coming Soon feature) */}
      <Dialog open={false} onOpenChange={() => {}}>
        <DialogContent className="max-w-md" data-testid="identity-reveal-modal">
          <DialogHeader>
            <DialogTitle>Identity Reveal Request</DialogTitle>
            <DialogDescription>
              {selectedConversation?.other_participant.anonymous_display_name} has requested to reveal identities. Both parties must agree.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="block text-sm font-medium text-fg-primary mb-1">Real Name</Label>
              <p className="text-fg-primary" data-testid="real-name">John Doe</p>
            </div>
            <div>
              <Label className="block text-sm font-medium text-fg-primary mb-1">Real Email</Label>
              <p className="text-fg-primary" data-testid="real-email">john.doe@example.com</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline">Decline</Button>
            <Button variant="primary" data-testid="accept-reveal-btn">Accept Reveal</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={
      <MainLayout>
        <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
          <Loader2 className="h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </MainLayout>
    }>
      <MessagesContent />
    </Suspense>
  );
}