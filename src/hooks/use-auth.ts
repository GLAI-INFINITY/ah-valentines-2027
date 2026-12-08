"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

interface AuthState {
  user: User | null;
  loading: boolean;
  error: Error | null;
}

// Check if we're using placeholder credentials (dev mode without env vars)
function isPlaceholderClient(supabase: ReturnType<typeof createClient>): boolean {
  // The placeholder URL we use when env vars aren't set
  return supabase.auth.getSession.toString().includes("placeholder") ||
         // Check if the supabase client was created with placeholder credentials
         typeof window !== "undefined" && !process.env.NEXT_PUBLIC_SUPABASE_URL;
}

// Check for E2E test bypass cookie
function hasE2EBypass(): boolean {
  if (typeof window === "undefined") return false;
  return document.cookie.split('; ').some(row => row.startsWith('e2e-test-bypass=true'));
}

// Create a mock user for development
function createMockUser(): User {
  return {
    id: "dev-user-001",
    aud: "authenticated",
    role: "authenticated",
    email: "dev@example.com",
    email_confirmed_at: new Date().toISOString(),
    phone: "",
    confirmed_at: new Date().toISOString(),
    last_sign_in_at: new Date().toISOString(),
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: { full_name: "Dev User" },
    identities: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    is_anonymous: false,
  } as User;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  const supabase = createClient();
  const isPlaceholder = isPlaceholderClient(supabase);

  useEffect(() => {
    // In placeholder/dev mode, provide a mock authenticated user
    if (isPlaceholder) {
      // Use setTimeout to avoid synchronous setState in effect
      setTimeout(() => {
        setState({
          user: createMockUser(),
          loading: false,
          error: null,
        });
      }, 0);
      return;
    }

    // E2E test bypass: provide mock admin user
    if (hasE2EBypass()) {
      setTimeout(() => {
        setState({
          user: createMockUser(),
          loading: false,
          error: null,
        });
      }, 0);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setState({
        user: session?.user ?? null,
        loading: false,
        error: null,
      });
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({
        user: session?.user ?? null,
        loading: false,
        error: null,
      });
    });

    return () => subscription.unsubscribe();
  }, [supabase, isPlaceholder]);

  const signOut = useCallback(async () => {
    if (isPlaceholder) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, [supabase, isPlaceholder]);

  return {
    user: state.user,
    loading: state.loading,
    error: state.error,
    signOut,
    isAuthenticated: !!state.user,
  };
}

export function useRequireAuth() {
  const { user, loading, signOut, isAuthenticated } = useAuth();

  return {
    user,
    loading,
    signOut,
    isAuthenticated,
    requireAuth: (router: ReturnType<typeof import("next/navigation").useRouter>) => {
      if (!loading && !isAuthenticated) {
        router.push("/auth/login?redirect=" + encodeURIComponent(window.location.pathname));
      }
    },
  };
}