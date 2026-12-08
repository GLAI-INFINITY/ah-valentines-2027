"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Heart, Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Label } from "@/components/ui";
import { MainLayout } from "@/components/layout/main-layout";
import { useToast } from "@/components/ui/use-toast";
import { loginSchema } from "@/lib/validations/schemas";
import { createClient } from "@/lib/supabase/client";

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const redirect = searchParams.get("redirect") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<"email" | "password" | "form", string>>>({});

  const validateField = (name: "email" | "password", value: string) => {
    const fieldSchema = loginSchema.shape[name];
    const result = fieldSchema.safeParse(value);
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors as unknown as Record<"email" | "password", string[] | undefined>;
      return fieldErrors[name]?.[0];
    }
    return undefined;
  };

  const handleBlur = (name: "email" | "password", value: string) => {
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const result = loginSchema.safeParse({ email, password });
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      const newErrors: Record<string, string> = {};
      Object.entries(fieldErrors).forEach(([key, messages]) => {
        if (messages.length > 0) newErrors[key] = messages[0];
      });
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    const supabase = createClient();

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.includes("Email not confirmed")) {
          setErrors({ form: "Please verify your email address before signing in." });
          toast({
            variant: "destructive",
            title: "Email Not Verified",
            description: "Check your inbox for the verification link.",
          });
        } else if (error.message.includes("Invalid login credentials")) {
          setErrors({ form: "Invalid email or password. Please try again." });
        } else {
          setErrors({ form: error.message });
        }
        return;
      }

      toast({
        title: "Welcome back!",
        description: "You've been signed in successfully.",
      });
      router.push(redirect);
      router.refresh();
    } catch {
      setErrors({ form: "An unexpected error occurred. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout showHeader={false} showFooter={false}>
      <div className="flex min-h-screen items-center justify-center py-12 px-4">
        <div className="w-full max-w-md">
          {/* Brand */}
          <div className="text-center mb-10">
            <Link href="/" className="inline-flex items-center gap-2 mb-6" aria-label="AH Valentine&apos;s 2027 Home">
              <Heart className="h-10 w-10 text-burgundy-600" aria-hidden="true" />
              <span className="font-display font-semibold text-2xl text-fg-primary">AH Valentine&apos;s 2027</span>
            </Link>
            <h1 className="font-display font-semibold text-3xl text-fg-primary mb-2">Welcome Back</h1>
            <p className="text-fg-secondary">Sign in to continue your journey</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {errors.form && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-error-500/10 border border-error-500/20 text-error-600 text-sm" role="alert">
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <p>{errors.form}</p>
              </div>
            )}

            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={(e) => handleBlur("email", e.target.value)}
                error={errors.email}
                placeholder="you@example.com"
                disabled={loading}
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label htmlFor="password">Password</Label>
                <Link
                  href="/forgot-password"
                  className="text-sm text-burgundy-600 hover:underline"
                >
                  Forgot password&quest;
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Sign In"}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border-primary" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-bg-primary text-fg-muted">Or</span>
            </div>
          </div>

          {/* Register Link */}
          <p className="text-center text-fg-secondary">
            Don&apos;t have an account?{" "}
            <Link href="/auth/register" className="font-medium text-burgundy-600 hover:underline">
              Register
            </Link>
          </p>
        </div>
      </div>
    </MainLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Loading...</div>}>
      <LoginPageContent />
    </Suspense>
  );
}