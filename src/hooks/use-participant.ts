"use client";

import { useState, useEffect, useCallback } from "react";
import type { ParticipantProfile } from "@/types/database";

interface ParticipantState {
  profile: ParticipantProfile | null;
  loading: boolean;
  error: Error | null;
}

function hasE2EBypass(): boolean {
  if (typeof window === "undefined") return false;
  return document.cookie.split("; ").some((row) => row.startsWith("e2e-test-bypass=true"));
}

function createMockProfile(): ParticipantProfile {
  const now = new Date().toISOString();
  return {
    id: "mock-profile-1", user_id: "mock-user-1",
    anonymous_display_name: "Dev Participant", anonymous_identifier: "DEV001",
    introduction: "Hello! I'm a test participant.", is_eligible: true, is_verified: true,
    withdrawal_requested_at: null, suspended_at: null, suspension_reason: null,
    created_at: now, updated_at: now,
  };
}

export function useParticipant() {
  const [state, setState] = useState<ParticipantState>({ profile: null, loading: true, error: null });

  const fetchProfile = useCallback(async () => {
    if (hasE2EBypass()) {
      setState({ profile: createMockProfile(), loading: false, error: null });
      return;
    }
    try {
      const response = await fetch("/api/participant/profile", { method: "GET", cache: "no-store" });
      if (response.status === 401) {
        setState({ profile: null, loading: false, error: null });
        return;
      }
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to load profile");
      setState({ profile: payload.profile ?? null, loading: false, error: null });
    } catch (error) {
      setState({ profile: null, loading: false, error: error as Error });
    }
  }, []);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  const updateProfile = useCallback(async (updates: Partial<ParticipantProfile>) => {
    if (hasE2EBypass()) throw new Error("Profile editing is disabled in E2E bypass mode");
    const response = await fetch("/api/participant/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        anonymous_display_name: updates.anonymous_display_name,
        introduction: updates.introduction,
      }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Unable to save profile");
    setState({ profile: payload.profile, loading: false, error: null });
    return payload.profile as ParticipantProfile;
  }, []);

  return {
    profile: state.profile, loading: state.loading, error: state.error,
    refetch: fetchProfile, updateProfile, hasProfile: !!state.profile,
    isEligible: state.profile?.is_eligible ?? false,
    isVerified: state.profile?.is_verified ?? false,
    isSuspended: !!state.profile?.suspended_at,
  };
}
