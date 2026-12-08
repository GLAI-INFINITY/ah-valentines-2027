"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Heart, Eye, EyeOff, Loader2, AlertCircle, CheckCircle, Key } from "lucide-react";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Label } from "@/components/ui";
import { MainLayout } from "@/components/layout/main-layout";
import { useToast } from "@/components/ui/use-toast";
import { resetPasswordSchema } from "@/lib/validations/schemas";
import { createClient } from "@/lib/supabase/client";

function ResetPasswordPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<"password" | "confirmPassword" | "form", string>>>({});
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [validToken, setValidToken] = useState(true);

  const calculatePasswordStrength = (pwd: string): number => {
    let strength = 0;
    if (pwd.length >= 12) strength += 1;
    if (/[A-Z]/.test(pwd)) strength += 1;
    if (/[a-z]/.test(pwd)) strength += 1;
    if (/[0-9]/.test(pwd)) strength += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) strength += 1;
    return strength;
  };

  // Verify the reset token on mount
  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      const supabase = createClient();
      const token = searchParams.get("token") || searchParams.get("code");

      if (!token) {
        setValidToken(false);
        return;
      }

      supabase.auth.verifyOtp({
        token_hash: token,
        type: "recovery",
      }).then(({ error }) => {
        if (error) {
          setValidToken(false);
        }
      });
    }, 0);
  }, [searchParams]);

  const handleChange = (name: string, value: string) => {
    if (name === "password") {
      setPassword(value);
      setPasswordStrength(calculatePasswordStrength(value));
    } else {
      setConfirmPassword(value);
    }

    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleBlur = (name: "password" | "confirmPassword", value: string) => {
    const fieldSchema = resetPasswordSchema.shape[name];
    const result = fieldSchema.safeParse(value);
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors as unknown as Record<"password" | "confirmPassword", string[] | undefined>;
      const error = fieldErrors[name]?.[0];
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const result = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      const newErrors: Partial<Record<"password" | "confirmPassword", string>> = {};
      (Object.keys(fieldErrors) as Array<"password" | "confirmPassword">).forEach((key) => {
        const messages = fieldErrors[key];
        if (messages && messages.length > 0) newErrors[key] = messages[0];
      });
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    const supabase = createClient();

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setErrors({ form: error.message });
        return;
      }

      toast({
        title: "Password Updated",
        description: "Your password has been reset successfully. You can now sign in.",
      });
      router.push("/auth/login?reset=true");
    } catch {
      setErrors({ form: "An unexpected error occurred. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  if (!validToken) {
    return (
      <MainLayout showHeader={false} showFooter={false}>
        <div className="flex min-h-screen items-center justify-center py-12 px-4">
          <div className="w-full max-w-md text-center">
            <Link href="/" className="inline-flex items-center gap-2 mb-6" aria-label="AH Valentine&apos;s 2027 Home">
              <Heart className="h-10 w-10 text-burgundy-600" aria-hidden="true" />
              <span className="font-display font-semibold text-2xl text-fg-primary">AH Valentine&apos;s 2027</span>
            </Link>
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-error-500/10">
              <AlertCircle className="h-8 w-8 text-error-600" aria-hidden="true" />
            </div>
            <h1 className="font-display font-semibold text-3xl text-fg-primary mb-2">Invalid Reset Link</h1>
            <p className="text-fg-secondary mb-6">
              This password reset link is invalid or has expired. Please request a new one.
            </p>
            <Link href="/auth/forgot-password">
              <Button className="w-full">Request New Link</Button>
            </Link>
          </div>
        </div>
      </MainLayout>
    );
  }

  const passwordStrengthLabels = ["Very Weak", "Weak", "Fair", "Good", "Strong"];
  const passwordStrengthColors = [
    "bg-error-500",
    "bg-error-500",
    "bg-warning-500",
    "bg-champagne-500",
    "bg-success-500",
  ];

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
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <Key className="h-8 w-8 text-burgundy-700 dark:text-burgundy-200" aria-hidden="true" />
            </div>
            <h1 className="font-display font-semibold text-3xl text-fg-primary mb-2">Set New Password</h1>
            <p className="text-fg-secondary">Your new password must be different from previous passwords.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {errors.form && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-error-500/10 border border-error-500/20 text-error-600 text-sm" role="alert">
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <p>{errors.form}</p>
              </div>
            )}

            <div>
              <Label htmlFor="password">New Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => handleChange("password", e.target.value)}
                  onBlur={(e) => handleBlur("password", e.target.value)}
                  error={errors.password}
                  placeholder="••••••••"
                  disabled={loading}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg-primary"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>

              {password && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex h-2 overflow-hidden rounded-full bg-bg-tertiary">
                    <div
                      className={passwordStrengthColors[passwordStrength - 1] || "bg-bg-tertiary"}
                      style={{ width: `${(passwordStrength / 5) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-fg-muted">
                    Strength: {passwordStrengthLabels[passwordStrength - 1] || "Very Weak"}
                  </p>
                </div>
              )}

              <p className="mt-1.5 text-xs text-fg-muted">
                Minimum 12 characters with uppercase, lowercase, number, and special character.
              </p>
            </div>

            <div>
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => handleChange("confirmPassword", e.target.value)}
                  onBlur={(e) => handleBlur("confirmPassword", e.target.value)}
                  error={errors.confirmPassword}
                  placeholder="••••••••"
                  disabled={loading}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg-primary"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Update Password"}
            </Button>
          </form>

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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Loading...</div>}>
      <ResetPasswordPageContent />
    </Suspense>
  );
}