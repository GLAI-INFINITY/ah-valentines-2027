"use client";

import { createBrowserClient } from "@supabase/ssr";

// During build/prerender, these env vars may not be available
// We return a mock client that will work for static generation
// The real client will be created at runtime when env vars are available
function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // During build, return placeholder values that won't break the build
  if (!url || !key) {
    // Both server and client: return placeholder to avoid errors
    // The real client will work when env vars are properly configured
    return {
      url: "https://placeholder.supabase.co",
      key: "placeholder-key",
    };
  }

  return { url, key };
}

export function createClient() {
  const { url, key } = getSupabaseConfig();
  return createBrowserClient(url, key);
}