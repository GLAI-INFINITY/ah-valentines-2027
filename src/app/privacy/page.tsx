"use client";

import Link from "next/link";

import { Shield, Lock, Mail, User, Trash2, Clock, ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui";
import { useState } from "react";

export default function PrivacyPage() {
  const [openItems, setOpenItems] = useState<string[]>(["1"]);

  const sections = [
    {
      id: "1",
      title: "Information We Collect",
      icon: User,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>We collect information you provide directly to us when you register, create a profile, and use the platform:</p>
          <ul className="list-disc list-inside space-y-2">
            <li><strong>Account Information:</strong> Email address, password (hashed), and username</li>
            <li><strong>Profile Information:</strong> Anonymous display name, anonymous identifier, introduction, and preferences</li>
            <li><strong>Communication Data:</strong> Messages, chat requests, and identity reveal requests exchanged with other participants</li>
            <li><strong>Usage Data:</strong> IP address, browser type, device information, and interaction patterns</li>
            <li><strong>Safety Data:</strong> Reports, blocks, and moderation actions</li>
          </ul>
          <p>We do <strong>not</strong> collect your real name, address, phone number, or any government-issued identification. Your identity remains anonymous to other participants unless you mutually consent to reveal it.</p>
        </div>
      ),
    },
    {
      id: "2",
      title: "How We Use Your Information",
      icon: Shield,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>We use your information to:</p>
          <ul className="list-disc list-inside space-y-2">
            <li>Create and manage your anonymous account and profile</li>
            <li>Run matching algorithms to pair you with compatible participants</li>
            <li>Facilitate anonymous communication between matched participants</li>
            <li>Process identity reveal requests with mutual consent</li>
            <li>Enforce safety guidelines through reporting and blocking systems</li>
            <li>Send transactional emails (account verification, notifications)</li>
            <li>Improve platform functionality and user experience</li>
            <li>Comply with legal obligations</li>
          </ul>
        </div>
      ),
    },
    {
      id: "3",
      title: "Information Sharing & Disclosure",
      icon: Mail,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>We <strong>never sell your personal information</strong>. We may share information only in these circumstances:</p>
          <ul className="list-disc list-inside space-y-2">
            <li><strong>With Your Match:</strong> Only your anonymous display name, identifier, and introduction are visible to matched participants. Your email and real identity are never shared.</li>
            <li><strong>Mutual Identity Reveal:</strong> Only when both you and your match explicitly consent through our identity reveal system.</li>
            <li><strong>Service Providers:</strong> Trusted third parties who operate our infrastructure (hosting, database, email delivery) under strict confidentiality agreements.</li>
            <li><strong>Legal Requirements:</strong> When required by law, court order, or to protect safety and rights.</li>
            <li><strong>Safety Enforcement:</strong> Reported content and user data may be reviewed by our moderation team.</li>
          </ul>
        </div>
      ),
    },
    {
      id: "4",
      title: "Data Retention & Deletion",
      icon: Trash2,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>We retain your data for as long as your account is active:</p>
          <ul className="list-disc list-inside space-y-2">
            <li><strong>Account Data:</strong> Retained while your account exists. Deleted within 30 days of account deletion request.</li>
            <li><strong>Messages & Conversations:</strong> Retained for the duration of the event plus 90 days, then anonymized.</li>
            <li><strong>Safety Records:</strong> Reports, blocks, and moderation actions retained for 2 years for safety enforcement.</li>
            <li><strong>Analytics Data:</strong> Aggregated, anonymized usage data retained indefinitely for platform improvement.</li>
          </ul>
          <p>You can request account deletion at any time from Settings → Account → Delete Account.</p>
        </div>
      ),
    },
    {
      id: "5",
      title: "Your Rights & Choices",
      icon: Lock,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>You have the following rights regarding your data:</p>
          <ul className="list-disc list-inside space-y-2">
            <li><strong>Access:</strong> Request a copy of your personal data</li>
            <li><strong>Correction:</strong> Update inaccurate profile information</li>
            <li><strong>Deletion:</strong> Request account and data deletion</li>
            <li><strong>Portability:</strong> Receive your data in a structured format</li>
            <li><strong>Objection:</strong> Object to processing for direct marketing</li>
            <li><strong>Restriction:</strong> Request limitation of processing</li>
          </ul>
          <p>Exercise these rights by contacting us at <a href="mailto:privacy@ahvalentines.com" className="text-burgundy-600 hover:underline">privacy@ahvalentines.com</a> or using the account deletion feature in Settings.</p>
        </div>
      ),
    },
    {
      id: "6",
      title: "Security Measures",
      icon: Shield,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>We implement industry-standard security measures:</p>
          <ul className="list-disc list-inside space-y-2">
            <li>End-to-end encryption for messages in transit (TLS 1.3)</li>
            <li>Passwords hashed with bcrypt (cost factor 12)</li>
            <li>Row Level Security (RLS) on all database tables</li>
            <li>Mutual consent enforced at database level for identity reveals</li>
            <li>Regular security audits and penetration testing</li>
            <li>Rate limiting and DDoS protection</li>
            <li>Secure headers (CSP, HSTS, X-Frame-Options)</li>
          </ul>
        </div>
      ),
    },
    {
      id: "7",
      title: "Cookies & Tracking",
      icon: Clock,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>We use minimal cookies:</p>
          <ul className="list-disc list-inside space-y-2">
            <li><strong>Essential:</strong> Session authentication, CSRF protection</li>
            <li><strong>Preferences:</strong> Theme choice (light/dark/system)</li>
            <li><strong>No Advertising Cookies:</strong> We do not use third-party tracking, analytics, or advertising cookies</li>
          </ul>
          <p>You can disable non-essential cookies in your browser settings, though this may affect functionality.</p>
        </div>
      ),
    },
    {
      id: "8",
      title: "Changes to This Policy",
      icon: Clock,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>We may update this policy to reflect changes in our practices or legal requirements. We will notify you of material changes via email or platform notification at least 30 days before they take effect. Continued use after changes constitutes acceptance.</p>
          <p className="text-sm text-fg-muted"><strong>Last Updated:</strong> January 15, 2027</p>
        </div>
      ),
    },
    {
      id: "9",
      title: "Contact Us",
      icon: Mail,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>For privacy questions, concerns, or to exercise your rights:</p>
          <ul className="space-y-2 text-fg-secondary">
            <li>Email: <a href="mailto:privacy@ahvalentines.com" className="text-burgundy-600 hover:underline">privacy@ahvalentines.com</a></li>
            <li>Address: AH Valentine&apos;s 2027, Privacy Team</li>
          </ul>
          <p>We aim to respond to all inquiries within 30 days.</p>
        </div>
      ),
    },
  ];

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-16">
        <div className="mx-auto max-w-3xl">
          {/* Header */}
          <div className="mb-12 text-center">
            <Button variant="ghost" size="sm" asChild className="mb-6 justify-start">
              <Link href="/"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Home</Link>
            </Button>
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <Shield className="h-8 w-8 text-burgundy-600 dark:text-burgundy-400" />
            </div>
            <h1 className="font-display font-semibold text-4xl text-fg-primary mb-4">Privacy Policy</h1>
            <p className="text-fg-secondary text-lg">Your privacy and anonymity are our top priorities. This policy explains how we collect, use, and protect your information.</p>
            <p className="text-sm text-fg-muted mt-4">Last updated: January 15, 2027</p>
          </div>

          {/* Accordion Sections */}
          <Accordion type="multiple" className="space-y-4" value={openItems} onValueChange={setOpenItems}>
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <AccordionItem key={section.id} value={section.id}>
                  <AccordionTrigger className="flex items-center gap-3 text-left py-4">
                    <Icon className="h-5 w-5 text-burgundy-600 dark:text-burgundy-400 flex-shrink-0" />
                    <span className="font-medium text-fg-primary flex-1 text-left">{section.title}</span>
                    <ChevronDown className="h-5 w-5 text-fg-muted" />
                  </AccordionTrigger>
                  <AccordionContent className="pb-4">
                    {section.content}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>

          {/* Summary Card */}
          <Card className="mt-12 border-burgundy-200 dark:border-burgundy-800 bg-burgundy-50/30 dark:bg-burgundy-900/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Key Privacy Commitments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-fg-secondary">
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900 text-burgundy-600 dark:text-burgundy-400 text-xs font-medium">1</span>
                  <span>Your real identity is never visible to other participants without mutual consent</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900 text-burgundy-600 dark:text-burgundy-400 text-xs font-medium">2</span>
                  <span>We never sell your personal information to third parties</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900 text-burgundy-600 dark:text-burgundy-400 text-xs font-medium">3</span>
                  <span>All messages are encrypted in transit and at rest</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900 text-burgundy-600 dark:text-burgundy-400 text-xs font-medium">4</span>
                  <span>You control your data — delete your account anytime</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900 text-burgundy-600 dark:text-burgundy-400 text-xs font-medium">5</span>
                  <span>No advertising trackers, analytics cookies, or third-party pixels</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}