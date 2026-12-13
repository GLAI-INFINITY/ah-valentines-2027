"use client";

import Link from "next/link";

import { Shield, AlertCircle, CheckCircle, XCircle, UserX, Flag, MessageSquare, Heart, ArrowLeft, ChevronDown, Lock, Bell } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";
import { useState } from "react";

const safetyTips = [
  {
    title: "Protect Your Identity",
    icon: Lock,
    description: "Never share your real name, address, phone number, workplace, social media handles, or financial information with matches. Use only your anonymous display name and identifier.",
  },
  {
    title: "Keep Conversations on Platform",
    icon: MessageSquare,
    description: "All messages are monitored for safety. Moving to external apps (WhatsApp, Telegram, email) removes our ability to protect you. Report anyone who pressures you to leave the platform.",
  },
  {
    title: "Trust Your Instincts",
    icon: AlertCircle,
    description: "If something feels wrong, it probably is. End the conversation, block the user, and report concerning behavior. You don't owe anyone an explanation.",
  },
  {
    title: "Verify Before Revealing",
    icon: Shield,
    description: "Identity reveal requires mutual consent. Take time to build trust. Video chat or voice calls (off-platform) are your choice — but only after you feel safe.",
  },
  {
    title: "Meet Safely (If You Choose To)",
    icon: Heart,
    description: "If meeting in person: choose public places, tell a friend your plans, arrange your own transport, stay sober, and have an exit strategy. First meetings should be brief.",
  },
  {
    title: "Report Suspicious Activity",
    icon: Flag,
    description: "Report fake profiles, requests for money, inconsistent stories, pressure to move off-platform, or any behavior that violates our guidelines. Reports are reviewed by real humans.",
  },
];

const safetyFeatures = [
  {
    title: "Anonymous Profiles",
    icon: UserX,
    description: "Your real name, email, and contact info are never visible to other participants. Only your chosen anonymous display name and identifier are shown.",
  },
  {
    title: "Mutual Consent for Everything",
    icon: Shield,
    description: "Matching, chatting, and identity reveal all require explicit agreement from both parties. No surprises, no pressure.",
  },
  {
    title: "Block & Report",
    icon: Flag,
    description: "Instantly block anyone who makes you uncomfortable. Blocked users cannot match with you, message you, or see your profile. Reports trigger human review.",
  },
  {
    title: "End Conversation Anytime",
    icon: MessageSquare,
    description: "Either participant can end a conversation immediately. The other person is notified but cannot continue messaging.",
  },
  {
    title: "Human Moderation",
    icon: AlertCircle,
    description: "Our moderation team reviews every report within 24 hours. Actions include warnings, suspensions, and permanent bans for violations.",
  },
  {
    title: "No External Links in Chat",
    icon: XCircle,
    description: "Links are automatically blocked in messages to prevent phishing, scams, and malware. Share contact info only through the identity reveal system.",
  },
];

const redFlags = [
  "Asking for money, gift cards, or financial help",
  "Pressuring you to move to WhatsApp, Telegram, or email immediately",
  "Inconsistent or vague personal details",
  "Refusing video/voice chat after extended messaging",
  "Overly perfect profile or 'love bombing' (excessive affection too quickly)",
  "Requesting personal info (address, workplace, SSN, banking)",
  "Claiming emergencies requiring urgent financial help",
  "Asking for explicit photos or sexual content",
  "Multiple profiles with similar stories",
  "Threats, manipulation, or guilt-tripping",
];

export default function SafetyPage() {
  const [openItems, setOpenItems] = useState<string[]>(["1"]);

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-16">
        <div className="mx-auto max-w-4xl">
          <div className="mb-12 text-center">
            <Button variant="ghost" size="sm" asChild className="mb-6 justify-start">
              <Link href="/"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Home</Link>
            </Button>
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <Shield className="h-8 w-8 text-burgundy-600 dark:text-burgundy-400" />
            </div>
            <h1 className="font-display font-semibold text-4xl text-fg-primary mb-4">Safety Guidelines</h1>
            <p className="text-fg-secondary text-lg">Your safety is our top priority. Please read these guidelines before using the platform.</p>
          </div>

          {/* Emergency Banner */}
          <Card className="mb-8 border-error-200 dark:border-error-800 bg-error-50/50 dark:bg-error-900/20">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-error-100 dark:bg-error-900/30">
                  <AlertCircle className="h-5 w-5 text-error-600 dark:text-error-400" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-error-700 dark:text-error-300 mb-2">In Immediate Danger?</h3>
                  <p className="text-error-600 dark:text-error-400">
                    If you are in immediate physical danger, call emergency services (911 in US) or your local emergency number.
                    Do not wait — your safety comes first.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tabs */}
          <Tabs defaultValue="tips" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="tips">Safety Tips</TabsTrigger>
              <TabsTrigger value="features">Platform Features</TabsTrigger>
              <TabsTrigger value="red-flags">Red Flags</TabsTrigger>
            </TabsList>

            <TabsContent value="tips" className="space-y-4">
              {safetyTips.map((tip, index) => (
                <Card key={index}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-burgundy-100 dark:bg-burgundy-900/30 flex-shrink-0">
                        <tip.icon className="h-6 w-6 text-burgundy-600 dark:text-burgundy-400" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-fg-primary mb-2">{tip.title}</h3>
                        <p className="text-fg-secondary">{tip.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="features" className="space-y-4">
              {safetyFeatures.map((feature, index) => (
                <Card key={index}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex-shrink-0">
                        <feature.icon className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-fg-primary mb-2">{feature.title}</h3>
                        <p className="text-fg-secondary">{feature.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="red-flags" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-error-600" />
                    Warning Signs
                  </CardTitle>
                  <CardDescription>Immediately block and report anyone exhibiting these behaviors</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {redFlags.map((flag, index) => (
                      <li key={index} className="flex items-center gap-3 text-fg-secondary">
                        <XCircle className="h-5 w-5 text-error-500 flex-shrink-0" />
                        {flag}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card className="border-burgundy-200 dark:border-burgundy-800 bg-burgundy-50/30 dark:bg-burgundy-900/20">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-8 w-8 text-success-500 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-fg-primary mb-1">Remember: You're in Control</h3>
                      <p className="text-fg-secondary">
                        Block, report, and end conversations at any time. No explanation needed.
                        Our moderation team is here to support you.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Reporting Section */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Flag className="h-5 w-5" />
                How to Report
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="text-center p-4 rounded-xl bg-bg-tertiary/50">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
                    <MessageSquare className="h-6 w-6 text-burgundy-600 dark:text-burgundy-400" />
                  </div>
                  <h4 className="font-medium text-fg-primary mb-1">In Conversation</h4>
                  <p className="text-sm text-fg-secondary">Click the menu (⋮) in chat header → "Report User"</p>
                </div>
                <div className="text-center p-4 rounded-xl bg-bg-tertiary/50">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
                    <Flag className="h-6 w-6 text-burgundy-600 dark:text-burgundy-400" />
                  </div>
                  <h4 className="font-medium text-fg-primary mb-1">From Profile</h4>
                  <p className="text-sm text-fg-secondary">Visit their profile → "Report" button</p>
                </div>
                <div className="text-center p-4 rounded-xl bg-bg-tertiary/50">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
                    <Bell className="h-6 w-6 text-burgundy-600 dark:text-burgundy-400" />
                  </div>
                  <h4 className="font-medium text-fg-primary mb-1">Email Us</h4>
                  <p className="text-sm text-fg-secondary"><a href="mailto:safety@ahvalentines.com" className="text-burgundy-600 hover:underline">safety@ahvalentines.com</a></p>
                </div>
              </div>
              <p className="text-sm text-fg-muted text-center">
                All reports are reviewed by human moderators within 24 hours. You'll receive a notification when action is taken.
              </p>
            </CardContent>
          </Card>

          {/* Resources */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5" />
                Additional Resources
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="p-4 rounded-xl border border-border-primary">
                  <h4 className="font-medium text-fg-primary mb-2">Crisis Support</h4>
                  <ul className="space-y-1 text-sm text-fg-secondary">
                    <li><a href="https://988lifeline.org" target="_blank" rel="noopener noreferrer" className="text-burgundy-600 hover:underline">988 Suicide & Crisis Lifeline (US)</a></li>
                    <li><a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className="text-burgundy-600 hover:underline">International Helplines</a></li>
                    <li><a href="https://www.rainn.org" target="_blank" rel="noopener noreferrer" className="text-burgundy-600 hover:underline">RAINN (Sexual Assault Support)</a></li>
                  </ul>
                </div>
                <div className="p-4 rounded-xl border border-border-primary">
                  <h4 className="font-medium text-fg-primary mb-2">Online Safety</h4>
                  <ul className="space-y-1 text-sm text-fg-secondary">
                    <li><a href="https://staysafeonline.org" target="_blank" rel="noopener noreferrer" className="text-burgundy-600 hover:underline">Stay Safe Online</a></li>
                    <li><a href="https://www.connectsafely.org" target="_blank" rel="noopener noreferrer" className="text-burgundy-600 hover:underline">ConnectSafely</a></li>
                    <li><a href="https://www.cybercivilrights.org" target="_blank" rel="noopener noreferrer" className="text-burgundy-600 hover:underline">Cyber Civil Rights Initiative</a></li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}