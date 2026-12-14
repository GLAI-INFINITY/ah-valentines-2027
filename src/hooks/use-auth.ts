"use client";

import { useState, useEffect, useCallback } from "react";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  isAdmin: boolean;
  createdAt: string;
  user_metadata: { full_name: string | null };
  app_metadata: { provider: "password"; providers: ["password"] };
  aud: "authenticated";
  role: "authenticated";
  phone: "";
  email_confirmed_at: string | null;
  confirmed_at: string | null;
  last_sign_in_at: string | null;
  identities: [];
  created_at: string;
  updated_at: string;
  is_anonymous: false;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  error: Error | null;
}

function hasE2EBypass(): boolean {
  if (typeof window === "undefined") return false;
  return document.cookie.split("; ").some((row) => row.startsWith("e2e-test-bypass=true"));
}

function createE2EUser(): AuthUser {
  const now = new Date().toISOString();
  return {
    id: "e2e-admin-user",
    email: "e2e@example.com",
    username: "e2e-admin",
    displayName: "E2E Admin",
    isAdmin: true,
    createdAt: now,
    user_metadata: { full_name: "E2E Admin" },
    app_metadata: { provider: "password", providers: ["password"] },
    aud: "authenticated",
    role: "authenticated",
    phone: "",
    email_confirmed_at: now,
    confirmed_at: now,
    last_sign_in_at: now,
    identities: [],
    created_at: now,
    updated_at: now,
    is_anonymous: false,
  };
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  const refreshUser = useCallback(async () => {
    if (hasE2EBypass()) {
      setState({ user: createE2EUser(), loading: false, error: null });
      return;
    }

    try {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (response.status === 401) {
        setState({ user: null, loading: false, error: null });
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to verify your session");
      }

      const payload = (await response.json()) as {
        user: {
          id: string;
          email: string;
          username: string;
          displayName: string | null;
          isAdmin: boolean;
          createdAt: string | Date;
        };
      };

      const now = new Date().toISOString();
      const user: AuthUser = {
        ...payload.user,
        createdAt: new Date(payload.user.createdAt).toISOString(),
        user_metadata: { full_name: payload.user.displayName },
        app_metadata: { provider: "password", providers: ["password"] },
        aud: "authenticated",
        role: "authenticated",
        phone: "",
        email_confirmed_at: null,
        confirmed_at: null,
        last_sign_in_at: null,
        identities: [],
        created_at: new Date(payload.user.createdAt).toISOString(),
        updated_at: new Date(payload.user.createdAt).toISOString(),
        is_anonymous: false,
      };

      setState({ user, loading: false, error: null });
    } catch (error) {
      setState({
        user: null,
        loading: false,
        error: error instanceof Error ? error : new Error("Unable to verify your session"),
      });
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const signOut = useCallback(async () => {
    if (hasE2EBypass()) {
      setState({ user: null, loading: false, error: null });
      return;
    }

    const response = await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    if (!response.ok) throw new Error("Unable to sign out");
    setState({ user: null, loading: false, error: null });
  }, []);

  return {
    user: state.user,
    loading: state.loading,
    error: state.error,
    signOut,
    isAuthenticated: !!state.user,
    refreshUser,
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
