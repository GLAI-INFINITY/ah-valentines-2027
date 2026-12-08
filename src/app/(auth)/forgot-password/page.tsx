"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Loader2, AlertCircle, CheckCircle, Mail } from "lucide-react";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Label } from "@/components/ui";
import { MainLayout } from "@/components/layout/main-layout";
import { useToast } from "@/components/ui/use-toast";
import { forgotPasswordSchema } from "@/lib/validations/schemas";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const result = forgotPasswordSchema.safeParse({ email });
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      const firstError = fieldErrors.email?.[0] || "Invalid email";
      setError(firstError);
      return;
    }

    setLoading(true);
    const supabase = createClient();

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });

      if (error) {
        setError("Failed to send reset email. Please try again.");
        return;
      }

      setSubmitted(true);
      toast({
        title: "Email Sent",
        description: "If an account exists, you'll receive a password reset link shortly.",
      });
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout showHeader={false} showFooter={false}>
      <div className="flex min-h-screen items-center justify-center py-12 px-4">
        <div className="w-full max-w-md">
          {/* Brand */}
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2 mb-6" aria-label="AH Valentine&apos;s 2027 Home">
              <Heart className="h-10 w-10 text-burgundy-600" aria-hidden="true" />
              <span className="font-display font-semibold text-2xl text-fg-primary">AH Valentine&apos;s 2027</span>
            </Link>

            {submitted ? (
              <>
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-success-500/10">
                  <CheckCircle className="h-8 w-8 text-success-600" aria-hidden="true" />
                </div>
                <h1 className="font-display font-semibold text-3xl text-fg-primary mb-2">Check Your Email</h1>
                <p className="text-fg-secondary">
                  We&apos;ve sent a password reset link to <strong>{email}</strong>. The link expires in 1 hour.
                </p>
              </>
            ) : (
              <>
                <h1 className="font-display font-semibold text-3xl text-fg-primary mb-2">Forgot Password?</h1>
                <p className="text-fg-secondary">
                  Enter your email and we&apos;ll send you a link to reset your password.
                </p>
              </>
            )}
          </div>

          {!submitted && (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {error && (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-error-500/10 border border-error-500/20 text-error-600 text-sm" role="alert">
                  <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <p>{error}</p>
                </div>
              )}

              <div>
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    disabled={loading}
                    required
                  />
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-fg-muted" aria-hidden="true" />
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" loading={loading}>
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Send Reset Link"}
              </Button>
            </form>
          )}

          <div className="mt-6 text-center">
            <Link href="/auth/login" className="font-medium text-burgundy-600 hover:underline">
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}