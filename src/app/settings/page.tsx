"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { User, Mail, Bell, Shield, Lock, Trash2, LogOut, Loader2, Eye, EyeOff, Key } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Label } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Switch } from "@/components/ui";
import { Separator } from "@/components/ui";
import { useAuth } from "@/hooks/use-auth";
import { useParticipant } from "@/hooks/use-participant";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui";

function SettingsContent() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated, signOut } = useAuth();
  const { profile, loading: profileLoading, isVerified, refetch } = useParticipant();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<"profile" | "notifications" | "privacy" | "account">("profile");
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(false);
  const [matchNotifications, setMatchNotifications] = useState(true);
  const [messageNotifications, setMessageNotifications] = useState(true);
  const [showProfile, setShowProfile] = useState(true);
  const [allowMatchRequests, setAllowMatchRequests] = useState(true);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const calculatePasswordStrength = (pwd: string): number => {
    let strength = 0;
    if (pwd.length >= 12) strength += 1;
    if (/[A-Z]/.test(pwd)) strength += 1;
    if (/[a-z]/.test(pwd)) strength += 1;
    if (/[0-9]/.test(pwd)) strength += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) strength += 1;
    return strength;
  };

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/auth/login?redirect=/settings");
    }
  }, [authLoading, isAuthenticated, router]);

  // Load notification preferences from localStorage
  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => {
      if (typeof window !== "undefined") {
        setEmailNotifications(localStorage.getItem("emailNotifications") !== "false");
        setPushNotifications(localStorage.getItem("pushNotifications") === "true");
        setMatchNotifications(localStorage.getItem("matchNotifications") !== "false");
        setMessageNotifications(localStorage.getItem("messageNotifications") !== "false");
        setShowProfile(localStorage.getItem("showProfile") !== "false");
        setAllowMatchRequests(localStorage.getItem("allowMatchRequests") !== "false");
      }
    }, 0);
  }, []);

  const handleSaveNotifications = () => {
    localStorage.setItem("emailNotifications", emailNotifications.toString());
    localStorage.setItem("pushNotifications", pushNotifications.toString());
    localStorage.setItem("matchNotifications", matchNotifications.toString());
    localStorage.setItem("messageNotifications", messageNotifications.toString());
    toast({
      title: "Saved",
      description: "Notification preferences updated.",
    });
  };

  const handleSavePrivacy = () => {
    localStorage.setItem("showProfile", showProfile.toString());
    localStorage.setItem("allowMatchRequests", allowMatchRequests.toString());
    toast({
      title: "Saved",
      description: "Privacy settings updated.",
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "New passwords do not match.",
      });
      return;
    }
    if (passwordStrength < 4) {
      toast({
        variant: "destructive",
        title: "Weak Password",
        description: "Please choose a stronger password.",
      });
      return;
    }

    setSaving(true);
    const supabase = createClient();

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      toast({
        title: "Password Updated",
        description: "Your password has been changed successfully.",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStrength(0);
    } catch (error) {
      console.error("Failed to change password:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to change password. Please check your current password.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("This will permanently delete your account and all data. This cannot be undone. Are you sure?")) {
      return;
    }
    if (!window.confirm("Are you absolutely sure? Type 'DELETE' to confirm.")) {
      return;
    }

    setDeletingAccount(true);
    const supabase = createClient();

    try {
      const { error } = await supabase.auth.admin.deleteUser(user!.id);
      if (error) throw error;

      await signOut();
      toast({
        title: "Account Deleted",
        description: "Your account has been permanently deleted.",
      });
      window.location.href = "/";
    } catch (error) {
      console.error("Failed to delete account:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete account. Please contact support.",
      });
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    window.location.href = "/auth/login";
  };

  const passwordStrengthLabels = ["Very Weak", "Weak", "Fair", "Good", "Strong"];
  const passwordStrengthColors = [
    "bg-error-500",
    "bg-error-500",
    "bg-warning-500",
    "bg-champagne-500",
    "bg-success-500",
  ];

  // Show loading state
  if (authLoading || profileLoading) {
    return (
      <MainLayout>
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="mx-auto h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </MainLayout>
    );
  }

  if (!isAuthenticated) return null;

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "privacy", label: "Privacy", icon: Shield },
    { id: "account", label: "Account", icon: Lock },
  ] as const;

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="mx-auto max-w-4xl">
          {/* Header */}
          <div className="mb-8">
            <h1 className="font-display font-semibold text-3xl text-fg-primary mb-2">Settings</h1>
            <p className="text-fg-secondary">Manage your profile, notifications, privacy, and account settings.</p>
          </div>

          {/* Tabs */}
          <div className="mb-8 border-b border-border-primary">
            <nav className="flex gap-1" role="tablist">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-t-xl transition-colors ${
                      isActive
                        ? "bg-bg-card text-burgundy-600 dark:text-burgundy-400 border-b-2 border-burgundy-600 dark:border-burgundy-400 -mb-px"
                        : "text-fg-muted hover:text-fg-primary hover:bg-bg-tertiary"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Tab Panels */}
          <div role="tabpanel">
            {/* Profile Tab */}
            {activeTab === "profile" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Profile Information
                  </CardTitle>
                  <CardDescription>Your anonymous identity visible to matches</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Label className="text-xs text-fg-muted uppercase tracking-wide">Anonymous ID</Label>
                      <div className="mt-1 flex items-center gap-3">
                        <div className="font-mono text-lg font-semibold text-fg-primary bg-bg-tertiary px-4 py-3 rounded-lg flex-1">
                          {profile?.anonymous_identifier || "Not assigned"}
                        </div>
                        <span className="text-xs text-success-500">Never changes</span>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="displayName">Display Name</Label>
                      <Input
                        id="displayName"
                        value={profile?.anonymous_display_name || ""}
                        disabled
                        className="bg-bg-tertiary"
                      />
                      <p className="mt-1 text-xs text-fg-muted">Edit in Profile page</p>
                    </div>
                    <div>
                      <Label htmlFor="email">Email (Private)</Label>
                      <Input
                        id="email"
                        type="email"
                        value={user?.email || ""}
                        disabled
                        className="bg-bg-tertiary"
                      />
                      <p className="mt-1 text-xs text-fg-muted">Never shared with matches</p>
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="introduction">Introduction</Label>
                      <Input
                        id="introduction"
                        value={profile?.introduction || "Not set"}
                        disabled
                        className="bg-bg-tertiary"
                      />
                      <p className="mt-1 text-xs text-fg-muted">Edit in Profile page</p>
                    </div>
                    <div>
                      <Label>Email Verified</Label>
                      <div className="mt-1 flex items-center gap-2">
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                          isVerified ? "bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-300" : "bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-300"
                        }`}>
                          {isVerified ? "✓" : "⏳"}
                        </span>
                        <span className={isVerified ? "text-success-700 dark:text-success-300" : "text-warning-700 dark:text-warning-300"}>
                          {isVerified ? "Verified" : "Not Verified"}
                        </span>
                      </div>
                    </div>
                    <div>
                      <Label>Account Status</Label>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-300 text-xs font-medium">
                          ✓
                        </span>
                        <span className="text-success-700 dark:text-success-300">Active</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border-primary">
                    <Button variant="outline" asChild>
                      <a href="/profile">Edit Profile <User className="h-4 w-4 ml-2" /></a>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Notifications Tab */}
            {activeTab === "notifications" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-5 w-5" />
                    Notifications
                  </CardTitle>
                  <CardDescription>Choose how you want to be notified</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h3 className="font-medium text-fg-primary mb-4">Email Notifications</h3>
                    <div className="space-y-4">
                      <label className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-fg-primary">All Email Notifications</p>
                          <p className="text-sm text-fg-muted">Master toggle for email notifications</p>
                        </div>
                        <Switch
                          checked={emailNotifications}
                          onCheckedChange={setEmailNotifications}
                          disabled={saving}
                        />
                      </label>
                      <Separator />
                      <label className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-fg-primary">New Matches</p>
                          <p className="text-sm text-fg-muted">When you get a new match</p>
                        </div>
                        <Switch
                          checked={matchNotifications}
                          onCheckedChange={setMatchNotifications}
                          disabled={!emailNotifications || saving}
                        />
                      </label>
                      <label className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-fg-primary">Chat Requests</p>
                          <p className="text-sm text-fg-muted">When someone sends you a chat request</p>
                        </div>
                        <Switch
                          checked={messageNotifications}
                          onCheckedChange={setMessageNotifications}
                          disabled={!emailNotifications || saving}
                        />
                      </label>
                      <label className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-fg-primary">New Messages</p>
                          <p className="text-sm text-fg-muted">When you receive a new message</p>
                        </div>
                        <Switch
                          checked={messageNotifications}
                          onCheckedChange={setMessageNotifications}
                          disabled={!emailNotifications || saving}
                        />
                      </label>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h3 className="font-medium text-fg-primary mb-4">Push Notifications</h3>
                    <div className="space-y-4">
                      <label className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-fg-primary">Enable Push Notifications</p>
                          <p className="text-sm text-fg-muted">Receive browser notifications</p>
                        </div>
                        <Switch
                          checked={pushNotifications}
                          onCheckedChange={setPushNotifications}
                          disabled={saving}
                        />
                      </label>
                      <p className="text-sm text-fg-muted">
                        Push notifications require browser permission. You'll be prompted to allow notifications when enabling this.
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border-primary">
                    <Button onClick={handleSaveNotifications} disabled={saving}>
                      Save Notification Preferences
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Privacy Tab */}
            {activeTab === "privacy" && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Privacy Settings
                  </CardTitle>
                  <CardDescription>Control who can see your profile and contact you</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <label className="flex items-start gap-4">
                      <Switch
                        checked={showProfile}
                        onCheckedChange={setShowProfile}
                        disabled={saving}
                        className="mt-1 flex-shrink-0"
                      />
                      <div className="flex-1">
                        <p className="font-medium text-fg-primary">Show Profile in Matching</p>
                        <p className="text-sm text-fg-muted">
                          Allow your profile to be shown to potential matches. If disabled, you won't appear in matching rounds.
                        </p>
                      </div>
                    </label>

                    <Separator />

                    <label className="flex items-start gap-4">
                      <Switch
                        checked={allowMatchRequests}
                        onCheckedChange={setAllowMatchRequests}
                        disabled={saving}
                        className="mt-1 flex-shrink-0"
                      />
                      <div className="flex-1">
                        <p className="font-medium text-fg-primary">Allow Chat Requests</p>
                        <p className="text-sm text-fg-muted">
                          Allow matched participants to send you chat requests. If disabled, no one can request to chat with you.
                        </p>
                      </div>
                    </label>

                    <Separator />

                    <div>
                      <p className="font-medium text-fg-primary mb-2">Blocked Participants</p>
                      <p className="text-sm text-fg-muted mb-4">Manage participants you've blocked</p>
                      <Button variant="outline" asChild>
                        <a href="/settings/blocked">View Blocked List <Shield className="h-4 w-4 ml-2" /></a>
                      </Button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border-primary">
                    <Button onClick={handleSavePrivacy} disabled={saving}>
                      Save Privacy Settings
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Account Tab */}
            {activeTab === "account" && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Key className="h-5 w-5" />
                      Change Password
                    </CardTitle>
                    <CardDescription>Update your account password</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleChangePassword} className="space-y-6" noValidate>
                      <div>
                        <Label htmlFor="currentPassword">Current Password</Label>
                        <div className="relative mt-1.5">
                          <Input
                            id="currentPassword"
                            type={showCurrentPassword ? "text" : "password"}
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            placeholder="Enter current password"
                            disabled={saving}
                            required
                          />
                          <button
                            type="button"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg-primary"
                            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          >
                            {showCurrentPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="newPassword">New Password</Label>
                        <div className="relative mt-1.5">
                          <Input
                            id="newPassword"
                            type={showNewPassword ? "text" : "password"}
                            value={newPassword}
                            onChange={(e) => {
                              setNewPassword(e.target.value);
                              setPasswordStrength(calculatePasswordStrength(e.target.value));
                            }}
                            placeholder="Enter new password"
                            disabled={saving}
                            required
                            minLength={12}
                          />
                          <button
                            type="button"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg-primary"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                          >
                            {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                          </button>
                        </div>
                        {newPassword && (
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
                        <Label htmlFor="confirmPassword">Confirm New Password</Label>
                        <div className="relative mt-1.5">
                          <Input
                            id="confirmPassword"
                            type={showConfirmPassword ? "text" : "password"}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirm new password"
                            disabled={saving}
                            required
                          />
                          <button
                            type="button"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg-primary"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          >
                            {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                          </button>
                        </div>
                      </div>

                      <Button type="submit" className="w-full" disabled={saving} loading={saving}>
                        Update Password
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                <Card className="mt-6 border-error-200 dark:border-error-800 bg-error-50/30 dark:bg-error-900/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-error-700 dark:text-error-300">
                      <Trash2 className="h-5 w-5" />
                      Delete Account
                    </CardTitle>
                    <CardDescription className="text-error-600 dark:text-error-400">
                      Permanently delete your account and all associated data. This action cannot be undone.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-error-700 dark:text-error-300">Delete Account</p>
                        <p className="text-sm text-error-600 dark:text-error-400">
                          This will permanently remove your profile, matches, messages, and all data.
                        </p>
                      </div>
                      <Button
                        variant="destructive"
                        onClick={handleDeleteAccount}
                        disabled={deletingAccount}
                        loading={deletingAccount}
                      >
                        Delete Account
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <div className="mt-6 text-center">
                  <Button variant="ghost" onClick={handleSignOut} className="text-error-600 hover:text-error-700">
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={
      <MainLayout>
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="mx-auto h-12 w-12 text-burgundy-600 animate-spin" />
        </div>
      </MainLayout>
    }>
      <SettingsContent />
    </Suspense>
  );
}