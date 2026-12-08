"use client";

import { useState } from "react";
import { Heart, Mail, Lock, User, Eye, EyeOff, ArrowLeft } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [anonymousDisplayName, setAnonymousDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Client-side validation
    if (!email) {
      toast({
        variant: "destructive",
        title: "Invalid email",
        description: "Please enter a valid email address.",
      });
      setLoading(false);
      return;
    }

    if (!password) {
      toast({
        variant: "destructive",
        title: "Password must be at least 8 characters",
        description: "Please enter a password.",
      });
      setLoading(false);
      return;
    }

    if (!anonymousDisplayName) {
      toast({
        variant: "destructive",
        title: "Display name must be at least 3 characters",
        description: "Please enter an anonymous display name.",
      });
      setLoading(false);
      return;
    }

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

    if (anonymousDisplayName.length < 3) {
      toast({
        variant: "destructive",
        title: "Display name too short",
        description: "Anonymous display name must be at least 3 characters.",
      });
      setLoading(false);
      return;
    }

    const supabase = createClient();

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            anonymous_display_name: anonymousDisplayName,
          },
        },
      });

      if (error) {
        if (error.message.includes("User already registered")) {
          toast({
            variant: "destructive",
            title: "Email already registered",
            description: "An account with this email already exists. Please sign in instead.",
          });
        } else {
          throw error;
        }
        return;
      }

      if (data.user && !data.session) {
        // Email confirmation required
        toast({
          title: "Account created!",
          description: "Please check your email to confirm your account.",
        });
        router.push("/auth/login");
      } else {
        toast({
          title: "Welcome!",
          description: "Your account has been created successfully.",
        });
        router.push("/matching");
        router.refresh();
      }
    } catch (error) {
      console.error("Registration error:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create account. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-12 md:py-20">
        <div className="mx-auto max-w-md">
          {/* Back to Home */}
          <Link href="/" className="inline-flex items-center gap-2 text-fg-secondary hover:text-fg-primary mb-8">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>

          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
                <Heart className="h-8 w-8 text-burgundy-600" />
              </div>
              <CardTitle className="font-display text-2xl">Create Your Account</CardTitle>
              <CardDescription>Join the community and find your match</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-fg-muted" aria-hidden="true" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10"
                      required
                      autoComplete="email"
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="anonymousDisplayName">Anonymous Display Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-fg-muted" aria-hidden="true" />
                    <Input
                      id="anonymousDisplayName"
                      name="anonymousDisplayName"
                      type="text"
                      placeholder="Your anonymous name"
                      value={anonymousDisplayName}
                      onChange={(e) => setAnonymousDisplayName(e.target.value)}
                      className="pl-10"
                      required
                      minLength={3}
                      maxLength={30}
                      disabled={loading}
                    />
                  </div>
                  <p className="text-xs text-fg-muted">This name will be shown to your matches (3-30 characters)</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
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
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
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
                  Create Account
                </Button>
              </form>

              <div className="mt-6 text-center text-sm text-fg-secondary">
                Already have an account?{" "}
                <Link href="/auth/login" className="text-burgundy-600 hover:text-burgundy-700 font-medium">
                  Sign In
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}