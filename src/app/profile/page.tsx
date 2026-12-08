"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { User, Mail, Shield, Loader2, CheckCircle, AlertCircle, Eye, EyeOff, Camera } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Label } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { useParticipant } from "@/hooks/use-participant";
import { createClient } from "@/lib/supabase/client";
import { profileSchema } from "@/lib/validations/schemas";
import { useToast } from "@/components/ui/use-toast";
import type { ParticipantProfile } from "@/types/database";

function ProfileContent() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { profile, loading: profileLoading, refetch, hasProfile, updateProfile } = useParticipant();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    anonymous_display_name: "",
    introduction: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof formData, string>>>({});
  const [showIntro, setShowIntro] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/auth/login?redirect=/profile");
    }
  }, [authLoading, isAuthenticated, router]);

  // Load profile data
  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      if (profile) {
        setFormData({
          anonymous_display_name: profile.anonymous_display_name || "",
          introduction: profile.introduction || "",
        });
      }
    }, 0);
  }, [profile]);

  const validateField = (name: keyof typeof formData, value: string) => {
    const fieldSchema = profileSchema.shape[name];
    const result = fieldSchema.safeParse(value);
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors as unknown as Record<keyof typeof formData, string[] | undefined>;
      return fieldErrors[name]?.[0];
    }
    return undefined;
  };

  const handleChange = (name: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleBlur = (name: keyof typeof formData, value: string) => {
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const result = profileSchema.safeParse(formData);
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

    try {
      if (hasProfile) {
        await updateProfile(formData);
        toast({
          title: "Profile Updated",
          description: "Your anonymous profile has been saved.",
        });
      } else {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        const { error } = await supabase
          .from("participant_profiles")
          .insert({
            user_id: user.id,
            ...formData,
          });

        if (error) throw error;

        toast({
          title: "Profile Created!",
          description: "Your anonymous profile is ready. You can now participate in matching.",
        });
        refetch();
      }
    } catch (error) {
      console.error("Failed to save profile:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save profile. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  // Show loading state
  if (authLoading || profileLoading) {
    return (
      <MainLayout>
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <Loader2 className="mx-auto h-12 w-12 text-burgundy-600 animate-spin" />
            <p className="mt-4 text-fg-secondary">Loading profile...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Redirect if not authenticated
  if (!isAuthenticated) {
    return null;
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="mx-auto max-w-2xl">
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <User className="h-8 w-8 text-burgundy-600" />
            </div>
            <h1 className="font-display font-semibold text-3xl text-fg-primary mb-2">
              {hasProfile ? "Edit Profile" : "Create Your Profile"}
            </h1>
            <p className="text-fg-secondary">
              {hasProfile
                ? "Manage your anonymous identity. Your real name and email are never shown to other participants."
                : "Create your anonymous profile to start matching. Choose a display name and write a brief introduction."}
            </p>
          </div>

          {/* Anonymous Identity Card */}
          <Card className="mb-8 bg-gradient-to-br from-burgundy-50 to-rose-50 dark:from-burgundy-950/50 dark:to-rose-950/50 border-burgundy-200/50 dark:border-burgundy-800/50">
            <CardHeader>
              <div className="flex items-center gap-2 text-burgundy-700 dark:text-burgundy-300">
                <Shield className="h-5 w-5" />
                <CardTitle className="text-lg">Your Anonymous Identity</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label className="text-xs text-fg-muted uppercase tracking-wide">Anonymous ID</Label>
                  <div className="mt-1 font-mono text-lg font-semibold text-fg-primary bg-bg-tertiary px-3 py-2 rounded-lg">
                    {profile?.anonymous_identifier || "Not assigned yet"}
                  </div>
                  <p className="text-xs text-fg-muted mt-1">This never changes</p>
                </div>
                <div>
                  <Label className="text-xs text-fg-muted uppercase tracking-wide">Email (Private)</Label>
                  <div className="mt-1 flex items-center gap-2 text-fg-secondary">
                    <Mail className="h-4 w-4 text-fg-muted" />
                    <span>{user?.email || "Not available"}</span>
                    <span className="text-xs text-success-500">Never shared</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Profile Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                {hasProfile ? "Profile Details" : "Create Your Profile"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                {/* Display Name */}
                <div>
                  <Label htmlFor="anonymous_display_name">Display Name *</Label>
                  <Input
                    id="anonymous_display_name"
                    type="text"
                    autoComplete="name"
                    value={formData.anonymous_display_name}
                    onChange={(e) => handleChange("anonymous_display_name", e.target.value)}
                    onBlur={(e) => handleBlur("anonymous_display_name", e.target.value)}
                    error={errors.anonymous_display_name}
                    placeholder="Enter your anonymous display name"
                    disabled={loading}
                    required
                    maxLength={50}
                  />
                  <p className="mt-1.5 text-xs text-fg-muted">
                    2-50 characters. This is what matches will see.
                  </p>
                </div>

                {/* Introduction */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <Label htmlFor="introduction">Introduction</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowIntro(!showIntro)}
                    >
                      {showIntro ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      <span className="ml-1 hidden sm:inline">{showIntro ? "Hide" : "Preview"}</span>
                    </Button>
                  </div>
                  <div className="relative">
                    <textarea
                      id="introduction"
                      value={formData.introduction}
                      onChange={(e) => handleChange("introduction", e.target.value)}
                      onBlur={(e) => handleBlur("introduction", e.target.value)}
                      className={`w-full min-h-[120px] p-3 rounded-xl border ${
                        errors.introduction
                          ? "border-error-500 focus:border-error-500 focus:ring-error-500"
                          : "border-border-primary focus:border-burgundy-500 focus:ring-burgundy-500"
                      } bg-bg-primary text-fg-primary placeholder:text-fg-muted resize-y transition-colors`}
                      placeholder="Tell potential matches a little about yourself... (optional)"
                      maxLength={500}
                      disabled={loading}
                    />
                    <div className="absolute bottom-2 right-2 text-xs text-fg-muted">
                      {formData.introduction.length}/500
                    </div>
                  </div>
                  {errors.introduction && (
                    <p className="mt-1.5 text-sm text-error-600" role="alert">{errors.introduction}</p>
                  )}
                  <p className="mt-1.5 text-xs text-fg-muted">
                    Optional. Max 500 characters. Shown to matches before they request to chat.
                  </p>
                </div>

                {/* Preview */}
                {showIntro && formData.introduction && (
                  <div className="p-4 rounded-xl bg-bg-tertiary border border-border-primary">
                    <p className="text-sm font-medium text-fg-primary mb-2">Preview:</p>
                    <div className="p-3 rounded-lg bg-bg-primary border border-border-primary">
                      <p className="font-medium text-fg-primary">{formData.anonymous_display_name || "Your Name"}</p>
                      <p className="text-sm text-fg-muted">#{profile?.anonymous_identifier}</p>
                      <p className="mt-2 text-fg-secondary italic">"{formData.introduction}"</p>
                    </div>
                  </div>
                )}

                {/* Submit */}
                <div className="flex gap-4 pt-4 border-t border-border-primary">
                  <Button type="submit" className="flex-1" size="lg" loading={loading}>
                    {hasProfile ? "Save Changes" : "Create Profile"}
                  </Button>
                  {hasProfile && (
                    <Button type="button" variant="outline" className="flex-1" size="lg" onClick={() => refetch()}>
                      Reset
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Guidelines */}
          <Card className="mt-8 border-border-primary/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Profile Guidelines
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-fg-secondary">
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-success-500 flex-shrink-0 mt-0.5" />
                  Keep it anonymous — no real names, locations, or contact info
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-success-500 flex-shrink-0 mt-0.5" />
                  Be genuine — share interests, hobbies, or what you're looking for
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-success-500 flex-shrink-0 mt-0.5" />
                  Stay positive — this is about making connections
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-success-500 flex-shrink-0 mt-0.5" />
                  Respect boundaries — mutual consent is required for everything
                </li>
                <li className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-warning-500 flex-shrink-0 mt-0.5" />
                  Profiles violating guidelines may be hidden or removed
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={
      <MainLayout>
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="mx-auto h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </MainLayout>
    }>
      <ProfileContent />
    </Suspense>
  );
}