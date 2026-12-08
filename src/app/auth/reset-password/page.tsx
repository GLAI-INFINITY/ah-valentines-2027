"use client";

import { useState, useEffect, Suspense } from "react";
import { Heart, Lock, Eye, EyeOff, ArrowLeft, CheckCircle } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    // Verify the auth code from the URL
    const code = searchParams.get("code");
    if (code) {
      supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
        if (error) {
          toast({
            variant: "destructive",
            title: "Invalid or expired link",
            description: "This password reset link has expired or is invalid.",
          });
        } else {
          setVerified(true);
        }
      });
    } else {
      // No code in URL, try to get session (user might already be authenticated)
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          setVerified(true);
        } else {
          toast({
            variant: "destructive",
            title: "Invalid link",
            description: "This password reset link is missing the required verification code.",
          });
        }
      });
    }
  }, [searchParams, toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (password !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Passwords don't match",
        description: "Please make sure both passwords are the same.",
      });
      setLoading(false);
      return;
    }

    if (password.length < 8) {
      toast({
        variant: "destructive",
        title: "Password too short",
        description: "Password must be at least 8 characters.",
      });
      setLoading(false);
      return;
    }

    const supabase = createClient();

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) throw error;

      toast({
        title: "Password updated",
        description: "Your password has been successfully updated.",
      });

      router.push("/matching");
      router.refresh();
    } catch (error) {
      console.error("Reset password error:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update password. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!verified) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-12 md:py-20">
          <div className="mx-auto max-w-md text-center">
            <Card>
              <CardHeader>
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
                  <Heart className="h-8 w-8 text-burgundy-600" />
                </div>
                <CardTitle className="font-display text-2xl">Verifying Link</CardTitle>
                <CardDescription>Please wait while we verify your password reset link</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex justify-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-3 border-burgundy-200 border-t-burgundy-600" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-12 md:py-20">
        <div className="mx-auto max-w-md">
          <Link href="/" className="inline-flex items-center gap-2 text-fg-secondary hover:text-fg-primary mb-8">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>

          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-success-100 dark:bg-success-900/50">
                <CheckCircle className="h-8 w-8 text-success-600" />
              </div>
              <CardTitle className="font-display text-2xl">Set New Password</CardTitle>
              <CardDescription>Your link has been verified. Enter your new password below.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="password">New Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-fg-muted" aria-hidden="true" />
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 pr-10"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg-primary"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  <p className="text-xs text-fg-muted">Must be at least 8 characters</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-fg-muted" aria-hidden="true" />
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="pl-10"
                      required
                      autoComplete="new-password"
                      disabled={loading}
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" size="lg" loading={loading}>
                  Update Password
                </Button>
              </form>

              <div className="mt-6 text-center text-sm text-fg-secondary">
                <Link href="/auth/login" className="text-burgundy-600 hover:text-burgundy-700 font-medium">
                  Back to Sign In
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <MainLayout>
        <div className="container mx-auto px-4 py-12 md:py-20">
          <div className="mx-auto max-w-md text-center">
            <Card>
              <CardHeader>
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
                  <Heart className="h-8 w-8 text-burgundy-600" />
                </div>
                <CardTitle className="font-display text-2xl">Verifying Link</CardTitle>
                <CardDescription>Please wait while we verify your password reset link</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex justify-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-3 border-burgundy-200 border-t-burgundy-600" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </MainLayout>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}