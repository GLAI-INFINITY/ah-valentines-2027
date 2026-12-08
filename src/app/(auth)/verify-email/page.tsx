"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Heart, Loader2, AlertCircle, CheckCircle, Mail, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui";
import { MainLayout } from "@/components/layout/main-layout";
import { useToast } from "@/components/ui/use-toast";
import { createClient } from "@/lib/supabase/client";

type VerificationState = "verifying" | "success" | "error" | "resend";

function VerifyEmailPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [state, setState] = useState<VerificationState>("verifying");
  const [errorMessage, setErrorMessage] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    const verifyEmail = async () => {
      const token = searchParams.get("token") || searchParams.get("code");
      const type = searchParams.get("type");

      if (!token) {
        setState("error");
        setErrorMessage("No verification token provided.");
        return;
      }

      const supabase = createClient();

      try {
        if (type === "signup") {
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash: token,
            type: "signup",
          });

          if (error) {
            if (error.message.includes("expired") || error.message.includes("invalid")) {
              setState("error");
              setErrorMessage("This verification link has expired or is invalid.");
            } else {
              setState("error");
              setErrorMessage(error.message);
            }
            return;
          }

          if (data.user) {
            setEmail(data.user.email || "");
            setState("success");
          }
        } else {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: token,
            type: "email_change",
          });

          if (error) {
            setState("error");
            setErrorMessage(error.message);
            return;
          }

          setState("success");
        }
      } catch {
        setState("error");
        setErrorMessage("An unexpected error occurred. Please try again.");
      }
    };

    verifyEmail();
  }, [searchParams]);

  const handleResend = async () => {
    if (!email) return;

    setState("verifying");
    const supabase = createClient();

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/verify-email`,
        },
      });

      if (error) {
        toast({
          variant: "destructive",
          title: "Failed to Resend",
          description: error.message,
        });
        setState("error");
        setErrorMessage(error.message);
        return;
      }

      toast({
        title: "Email Sent",
        description: "A new verification link has been sent to your email.",
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to resend verification email.",
      });
    }
  };

  return (
    <MainLayout showHeader={false} showFooter={false}>
      <div className="flex min-h-screen items-center justify-center py-12 px-4">
        <div className="w-full max-w-md text-center">
          {/* Brand */}
          <Link href="/" className="inline-flex items-center gap-2 mb-8" aria-label="AH Valentine&apos;s 2027 Home">
            <Heart className="h-10 w-10 text-burgundy-600" aria-hidden="true" />
            <span className="font-display font-semibold text-2xl text-fg-primary">AH Valentine&apos;s 2027</span>
          </Link>

          {state === "verifying" && (
            <>
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900 animate-pulse">
                <Loader2 className="h-8 w-8 text-burgundy-600 animate-spin" aria-hidden="true" />
              </div>
              <h1 className="font-display font-semibold text-3xl text-fg-primary mb-2">Verifying Your Email</h1>
              <p className="text-fg-secondary">Please wait while we confirm your email address...</p>
            </>
          )}

          {state === "success" && (
            <>
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-success-500/10">
                <CheckCircle className="h-8 w-8 text-success-600" aria-hidden="true" />
              </div>
              <h1 className="font-display font-semibold text-3xl text-fg-primary mb-2">Email Verified!</h1>
              <p className="text-fg-secondary mb-6">
                Your account is now active. You can sign in and start your journey.
              </p>
              <Link href="/auth/login">
                <Button className="w-full" size="lg">
                  Sign In
                </Button>
              </Link>
            </>
          )}

          {state === "error" && (
            <>
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-error-500/10">
                <AlertCircle className="h-8 w-8 text-error-600" aria-hidden="true" />
              </div>
              <h1 className="font-display font-semibold text-3xl text-fg-primary mb-2">Verification Failed</h1>
              <p className="text-fg-secondary mb-6">{errorMessage}</p>
              <div className="flex flex-col gap-3">
                <Link href="/auth/forgot-password">
                  <Button variant="outline" className="w-full">
                    <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
                    Resend Verification Email
                  </Button>
                </Link>
                <Link href="/auth/register">
                  <Button variant="ghost" className="w-full">
                    Create New Account
                  </Button>
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </MainLayout>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Loading...</div>}>
      <VerifyEmailPageContent />
    </Suspense>
  );
}