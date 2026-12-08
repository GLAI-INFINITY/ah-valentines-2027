"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { ParticipantProfile } from "@/types/database";

interface ParticipantState {
  profile: ParticipantProfile | null;
  loading: boolean;
  error: Error | null;
}

// Check if we're using placeholder credentials (dev mode without env vars)
function isPlaceholderClient(): boolean {
  return typeof window !== "undefined" && !process.env.NEXT_PUBLIC_SUPABASE_URL;
}

// Check for E2E test bypass cookie
function hasE2EBypass(): boolean {
  if (typeof window === "undefined") return false;
  return document.cookie.split('; ').some(row => row.startsWith('e2e-test-bypass=true'));
}

// Create a mock participant profile for development (matches messaging page mock data)
function createMockProfile(): ParticipantProfile {
  return {
    id: "mock-profile-1",
    user_id: "mock-user-1",
    anonymous_display_name: "Dev Participant",
    anonymous_identifier: "DEV001",
    introduction: "Hello! I'm a test participant.",
    is_eligible: true,
    is_verified: true,
    withdrawal_requested_at: null,
    suspended_at: null,
    suspension_reason: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function useParticipant() {
  const [state, setState] = useState<ParticipantState>({
    profile: null,
    loading: true,
    error: null,
  });

  const supabase = createClient();
  const isPlaceholder = isPlaceholderClient();
  const isE2EBypass = hasE2EBypass();

  const fetchProfile = useCallback(async () => {
    if (isPlaceholder || isE2EBypass) {
      setState({ profile: createMockProfile(), loading: false, error: null });
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setState({ profile: null, loading: false, error: null });
        return;
      }

      const { data, error } = await supabase
        .from("participant_profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error) throw error;

      setState({ profile: data, loading: false, error: null });
    } catch (error) {
      setState({ profile: null, loading: false, error: error as Error });
    }
  }, [supabase, isPlaceholder, isE2EBypass]);

  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      fetchProfile();
    }, 0);

    // Skip realtime subscription if using placeholder or E2E bypass
    if (isPlaceholder || isE2EBypass) return;

    // Listen for profile changes
    const channel = supabase
      .channel("participant_profile_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "participant_profiles",
        },
        () => {
          fetchProfile();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchProfile, supabase, isPlaceholder, isE2EBypass]);

  const updateProfile = useCallback(async (updates: Partial<ParticipantProfile>) => {
    if (isPlaceholder || isE2EBypass) throw new Error("Supabase not configured");
    if (!state.profile) throw new Error("No profile loaded");

    const { data, error } = await supabase
      .from("participant_profiles")
      .update(updates)
      .eq("id", state.profile.id)
      .select()
      .single();

    if (error) throw error;

    setState((prev) => ({ ...prev, profile: data }));
    return data;
  }, [state.profile, supabase, isPlaceholder, isE2EBypass]);

  return {
    profile: state.profile,
    loading: state.loading,
    error: state.error,
    refetch: fetchProfile,
    updateProfile,
    hasProfile: !!state.profile,
    isEligible: state.profile?.is_eligible ?? false,
    isVerified: state.profile?.is_verified ?? false,
    isSuspended: !!state.profile?.suspended_at,
  };
}