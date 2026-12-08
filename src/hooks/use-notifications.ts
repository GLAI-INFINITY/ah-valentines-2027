"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Notification, NotificationType } from "@/types/database";
import { useAuth } from "./use-auth";

interface NotificationsState {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  error: Error | null;
}

// Check if we're using placeholder credentials (dev mode without env vars)
function isPlaceholderClient(supabase: ReturnType<typeof createClient>): boolean {
  return typeof window !== "undefined" && !process.env.NEXT_PUBLIC_SUPABASE_URL;
}

// Check for E2E test bypass cookie
function hasE2EBypass(): boolean {
  if (typeof window === "undefined") return false;
  return document.cookie.includes('e2e-test-bypass=true');
}

// Create mock notifications for development
function createMockNotifications(): Notification[] {
  return [
    {
      id: "notif-001",
      user_id: "dev-user-001",
      type: "match_found",
      title: "New Match!",
      body: "You have a new match waiting for you.",
      is_read: false,
      reference_id: "match-001",
      reference_type: "match",
      created_at: new Date(Date.now() - 3600000).toISOString(),
      read_at: null,
    },
    {
      id: "notif-002",
      user_id: "dev-user-001",
      type: "chat_request_received",
      title: "Chat Request",
      body: "Alex wants to chat with you!",
      is_read: false,
      reference_id: "chat-req-001",
      reference_type: "chat_request",
      created_at: new Date(Date.now() - 7200000).toISOString(),
      read_at: null,
    },
    {
      id: "notif-003",
      user_id: "dev-user-001",
      type: "identity_reveal_requested",
      title: "Identity Reveal Request",
      body: "Jordan wants to reveal identities.",
      is_read: true,
      reference_id: "reveal-001",
      reference_type: "identity_reveal",
      created_at: new Date(Date.now() - 86400000).toISOString(),
      read_at: new Date(Date.now() - 86000000).toISOString(),
    },
  ];
}

export function useNotifications() {
  const { user } = useAuth();
  const [state, setState] = useState<NotificationsState>({
    notifications: [],
    unreadCount: 0,
    loading: true,
    error: null,
  });

  const supabase = createClient();
  const isPlaceholder = isPlaceholderClient(supabase);
  const isE2EBypass = hasE2EBypass();

  const fetchNotifications = useCallback(async () => {
    if (isPlaceholder || isE2EBypass) {
      const mockNotifs = createMockNotifications();
      setState({
        notifications: mockNotifs,
        unreadCount: mockNotifs.filter((n) => !n.is_read).length,
        loading: false,
        error: null,
      });
      return;
    }
    if (!user) {
      setState({ notifications: [], unreadCount: 0, loading: false, error: null });
      return;
    }

    try {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;

      const unreadCount = data?.filter((n) => !n.is_read).length ?? 0;
      setState({ notifications: data ?? [], unreadCount, loading: false, error: null });
    } catch (error) {
      setState({ notifications: [], unreadCount: 0, loading: false, error: error as Error });
    }
  }, [user, supabase, isPlaceholder, isE2EBypass]);

  const markAsRead = useCallback(async (notificationId: string) => {
    if (isPlaceholder || isE2EBypass) return;
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("id", notificationId);

    if (error) throw error;

    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId ? { ...n, is_read: true, read_at: new Date().toISOString() } : n
      ),
      unreadCount: Math.max(0, prev.unreadCount - 1),
    }));
  }, [supabase, isPlaceholder, isE2EBypass]);

  const markAllAsRead = useCallback(async () => {
    if (isPlaceholder || isE2EBypass || !user) return;
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .eq("is_read", false);

    if (error) throw error;

    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, is_read: true, read_at: new Date().toISOString() })),
      unreadCount: 0,
    }));
  }, [supabase, user, isPlaceholder, isE2EBypass]);

  const dismiss = useCallback(async (notificationId: string) => {
    if (isPlaceholder || isE2EBypass) return;
    const { error } = await supabase.from("notifications").delete().eq("id", notificationId);
    if (error) throw error;

    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== notificationId),
      unreadCount: Math.max(0, prev.unreadCount - (prev.notifications.find((n) => n.id === notificationId)?.is_read ? 0 : 1)),
    }));
  }, [supabase, isPlaceholder, isE2EBypass]);

  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      fetchNotifications();
    }, 0);

    if (isPlaceholder || isE2EBypass || !user) return;

    // Subscribe to real-time notifications
    const channel = supabase
      .channel("notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const newNotification = payload.new as Notification;
          setState((prev) => ({
            ...prev,
            notifications: [newNotification, ...prev.notifications].slice(0, 50),
            unreadCount: prev.unreadCount + 1,
          }));
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const updated = payload.new as Notification;
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => (n.id === updated.id ? updated : n)),
            unreadCount: prev.notifications.filter((n) => !n.is_read).length,
          }));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchNotifications, supabase, user, isPlaceholder]);

  return {
    notifications: state.notifications,
    unreadCount: state.unreadCount,
    loading: state.loading,
    error: state.error,
    refetch: fetchNotifications,
    markAsRead,
    markAllAsRead,
    dismiss,
  };
}

// Helper to create notification (used by server actions)
export async function createNotification(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  type: NotificationType,
  title: string,
  body: string | null,
  referenceId?: string,
  referenceType?: string
) {
  const { error } = await supabase.from("notifications").insert({
    user_id: userId,
    type,
    title,
    body,
    reference_id: referenceId,
    reference_type: referenceType,
  });

  if (error) console.error("Failed to create notification:", error);
  return { error };
}