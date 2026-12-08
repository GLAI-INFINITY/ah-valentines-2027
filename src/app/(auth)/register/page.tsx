"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Eye, EyeOff, Loader2, AlertCircle, Shield, UserCheck } from "lucide-react";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Label } from "@/components/ui";
import { Checkbox } from "@/components/ui";
import { MainLayout } from "@/components/layout/main-layout";
import { useToast } from "@/components/ui/use-toast";
import { registerSchema } from "@/lib/validations/schemas";
import { createClient } from "@/lib/supabase/client";
import { MIN_PARTICIPANT_AGE } from "@/lib/constants";

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    agreeToRules: false,
    confirmEligibility: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof formData | "form", string>>>({});
  const [passwordStrength, setPasswordStrength] = useState(0);

  const calculatePasswordStrength = (password: string): number => {
    let strength = 0;
    if (password.length >= 12) strength += 1;
    if (/[A-Z]/.test(password)) strength += 1;
    if (/[a-z]/.test(password)) strength += 1;
    if (/[0-9]/.test(password)) strength += 1;
    if (/[^A-Za-z0-9]/.test(password)) strength += 1;
    return strength;
  };

  type FormDataKey = keyof typeof formData;

const validateField = (name: FormDataKey, value: string | boolean) => {
    const fieldSchema = registerSchema.shape[name as keyof typeof registerSchema.shape];
    if (!fieldSchema) return undefined;

    const result = fieldSchema.safeParse(value);
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors as unknown as Record<FormDataKey, string[] | undefined>;
      return fieldErrors[name]?.[0];
    }
    return undefined;
  };

  const handleChange = (name: FormDataKey, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (name === "password") {
      setPasswordStrength(calculatePasswordStrength(value as string));
    }

    // Clear error on change
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleBlur = (name: FormDataKey, value: string | boolean) => {
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const result = registerSchema.safeParse(formData);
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
      const { data, error } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: {
            username: formData.username.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/verify-email`,
        },
      });

      if (error) {
        if (error.message.includes("User already registered")) {
          setErrors({ form: "An account with this email already exists." });
        } else if (error.message.includes("Username")) {
          setErrors({ username: "This username is already taken." });
        } else {
          setErrors({ form: error.message });
        }
        return;
      }

      if (data.user && !data.session) {
        toast({
          title: "Account Created!",
          description: "Please check your email to verify your account before signing in.",
        });
        router.push("/auth/login?verified=true");
      } else {
        toast({
          title: "Welcome!",
          description: "Your account has been created. You can now sign in.",
        });
        router.push("/auth/login");
      }
    } catch {
      setErrors({ form: "An unexpected error occurred. Please try again." });
    } finally {
      setLoading(false);
    }
  };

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
            <h1 className="font-display font-semibold text-3xl text-fg-primary mb-2">Join the Event</h1>
            <p className="text-fg-secondary">Create your anonymous profile and wait for matching to begin</p>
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
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                autoComplete="username"
                value={formData.username}
                onChange={(e) => handleChange("username", e.target.value)}
                onBlur={(e) => handleBlur("username", e.target.value)}
                error={errors.username}
                placeholder="your_username"
                disabled={loading}
                required
                minLength={3}
                maxLength={30}
              />
              <p className="mt-1.5 text-xs text-fg-muted">
                3-30 characters. Letters, numbers, underscores, and hyphens only.
              </p>
            </div>

            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                onBlur={(e) => handleBlur("email", e.target.value)}
                error={errors.email}
                placeholder="you@example.com"
                disabled={loading}
                required
              />
              <p className="mt-1.5 text-xs text-fg-muted">
                Your email is never shared with other participants.
              </p>
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={formData.password}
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

              {/* Password Strength Meter */}
              {formData.password && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex h-2 overflow-hidden rounded-full bg-bg-tertiary">
                    <div
                      className={passwordStrengthColors[passwordStrength - 1] || "bg-bg-tertiary"}
                      style={{ width: `${(passwordStrength / 5) * 100}%`, transition: "width 200ms ease" } as React.CSSProperties}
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
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={formData.confirmPassword}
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

            {/* Agreements */}
            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="agreeToRules"
                  checked={formData.agreeToRules}
                  onCheckedChange={(checked) => handleChange("agreeToRules", checked)}
                  disabled={loading}
                  aria-describedby="rules-desc"
                />
                <div className="text-sm">
                  <Label htmlFor="agreeToRules" className="font-medium text-fg-primary">
                    I agree to the{" "}
                    <Link href="/terms" className="underline hover:text-burgundy-600">
                      Event Rules & Terms of Service
                    </Link>
                  </Label>
                  <p id="rules-desc" className="text-fg-muted mt-0.5">
                    Including code of conduct, privacy policy, and community guidelines.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Checkbox
                  id="confirmEligibility"
                  checked={formData.confirmEligibility}
                  onCheckedChange={(checked) => handleChange("confirmEligibility", checked)}
                  disabled={loading}
                  aria-describedby="eligibility-desc"
                />
                <div className="text-sm">
                  <Label htmlFor="confirmEligibility" className="font-medium text-fg-primary">
                    I confirm I am at least {MIN_PARTICIPANT_AGE} years old and eligible to participate
                  </Label>
                  <p id="eligibility-desc" className="text-fg-muted mt-0.5">
                    You must meet the minimum age requirement and not be prohibited from participating.
                  </p>
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Create Account"}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border-primary" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-bg-primary text-fg-muted">Already have an account?</span>
            </div>
          </div>

          {/* Login Link */}
          <div className="text-center">
            <Link href="/auth/login" className="font-medium text-burgundy-600 hover:underline">
              Sign In
            </Link>
          </div>

          {/* Trust Badges */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-fg-muted">
            <div className="flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-burgundy-500" aria-hidden="true" />
              <span>Secure & Private</span>
            </div>
            <div className="flex items-center gap-1.5">
              <UserCheck className="h-4 w-4 text-burgundy-500" aria-hidden="true" />
              <span>Verified Participants</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Heart className="h-4 w-4 text-burgundy-500" aria-hidden="true" />
              <span>Genuine Connections</span>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}