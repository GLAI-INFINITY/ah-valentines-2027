"use client";

import Link from "next/link";

import { FileText, Shield, AlertTriangle, CheckCircle, ArrowLeft, ChevronDown } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui";
import { useState } from "react";

export default function TermsPage() {
  const [openItems, setOpenItems] = useState<string[]>(["1"]);

  const sections = [
    {
      id: "1",
      title: "Acceptance of Terms",
      icon: FileText,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>By accessing or using AH Valentine's 2027 ("the Platform", "we", "us", "our"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, do not use the Platform.</p>
          <p>These Terms constitute a legally binding agreement between you and AH Valentine's 2027. We reserve the right to modify these Terms at any time. Continued use after changes constitutes acceptance.</p>
        </div>
      ),
    },
    {
      id: "2",
      title: "Eligibility",
      icon: Shield,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>To use the Platform, you must:</p>
          <ul className="list-disc list-inside space-y-2">
            <li>Be at least 18 years old (or the age of majority in your jurisdiction)</li>
            <li>Have the legal capacity to enter into a binding contract</li>
            <li>Not be prohibited from using the Platform under applicable laws</li>
            <li>Provide accurate and complete registration information</li>
            <li>Maintain the security of your account credentials</li>
          </ul>
          <p>By registering, you represent and warrant that you meet these requirements.</p>
        </div>
      ),
    },
    {
      id: "3",
      title: "Account Registration & Security",
      icon: Shield,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <ul className="list-disc list-inside space-y-2">
            <li>You must provide a valid email address and create a secure password</li>
            <li>You are responsible for all activity under your account</li>
            <li>Notify us immediately of any unauthorized use</li>
            <li>One account per person — duplicate accounts will be terminated</li>
            <li>We may verify your email address before enabling full functionality</li>
          </ul>
        </div>
      ),
    },
    {
      id: "4",
      title: "Anonymous Matching & Communication",
      icon: FileText,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>The Platform facilitates anonymous connections through:</p>
          <ul className="list-disc list-inside space-y-2">
            <li><strong>Matching Rounds:</strong> Participants are randomly paired in scheduled rounds</li>
            <li><strong>Chat Requests:</strong> Mutual acceptance required before messaging</li>
            <li><strong>Identity Reveal:</strong> Only with explicit consent from both parties</li>
            <li><strong>Conversation Ending:</strong> Either participant may end a conversation at any time</li>
          </ul>
          <p>We do not guarantee matches, responses, or successful connections.</p>
        </div>
      ),
    },
    {
      id: "5",
      title: "User Conduct & Prohibited Activities",
      icon: AlertTriangle,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>You agree not to:</p>
          <ul className="list-disc list-inside space-y-2">
            <li>Harass, threaten, or intimidate other participants</li>
            <li>Share sexually explicit, violent, or illegal content</li>
            <li>Impersonate another person or misrepresent your identity</li>
            <li>Attempt to discover another participant's real identity outside the reveal system</li>
            <li>Spam, scam, or solicit commercial services</li>
            <li>Automate access, scrape data, or interfere with Platform operations</li>
            <li>Violate any applicable laws or regulations</li>
            <li>Create multiple accounts or use another's account</li>
          </ul>
          <p>Violations may result in warnings, suspension, or permanent ban.</p>
        </div>
      ),
    },
    {
      id: "6",
      title: "Safety Features",
      icon: CheckCircle,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>The Platform provides safety tools:</p>
          <ul className="list-disc list-inside space-y-2">
            <li><strong>Blocking:</strong> Prevent a user from matching or messaging you</li>
            <li><strong>Reporting:</strong> Report violations for moderation review</li>
            <li><strong>End Conversation:</strong> Terminate a conversation at any time</li>
            <li><strong>Identity Control:</strong> Your real identity is never revealed without mutual consent</li>
          </ul>
          <p>We encourage using these features if you feel unsafe.</p>
        </div>
      ),
    },
    {
      id: "7",
      title: "Intellectual Property",
      icon: FileText,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>All Platform content, features, and functionality (excluding your User Content) are owned by AH Valentine's 2027 and protected by intellectual property laws.</p>
          <p>You retain ownership of content you submit (messages, profile info). By submitting content, you grant us a worldwide, non-exclusive, royalty-free license to use, display, and distribute it solely for Platform operations.</p>
        </div>
      ),
    },
    {
      id: "8",
      title: "Disclaimers & Limitations",
      icon: AlertTriangle,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p><strong>The Platform is provided "as is" and "as available" without warranties of any kind.</strong> We do not warrant that the Platform will be uninterrupted, error-free, or secure.</p>
          <p>We are not liable for: (a) actions of other participants, (b) failure to match or connect, (c) identity reveal outcomes, (d) any indirect, incidental, or consequential damages. Our total liability shall not exceed the amount you paid us (if any).</p>
        </div>
      ),
    },
    {
      id: "9",
      title: "Termination",
      icon: FileText,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>We may suspend or terminate your account for Terms violations. You may delete your account anytime in Settings. Upon termination: your license ends, but safety records may be retained. Provisions that should survive (liability, IP, disputes) will survive.</p>
        </div>
      ),
    },
    {
      id: "10",
      title: "Governing Law & Disputes",
      icon: FileText,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>These Terms are governed by the laws of the jurisdiction where AH Valentine's 2027 operates. Disputes will be resolved through binding arbitration on an individual basis. Class actions are waived.</p>
        </div>
      ),
    },
    {
      id: "11",
      title: "Contact",
      icon: FileText,
      content: (
        <div className="space-y-4 text-fg-secondary">
          <p>Questions about these Terms? Contact us at:</p>
          <ul className="space-y-2">
            <li>Email: <a href="mailto:legal@ahvalentines.com" className="text-burgundy-600 hover:underline">legal@ahvalentines.com</a></li>
          </ul>
          <p className="text-sm text-fg-muted"><strong>Last Updated:</strong> January 15, 2027</p>
        </div>
      ),
    },
  ];

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-16">
        <div className="mx-auto max-w-3xl">
          <div className="mb-12 text-center">
            <Button variant="ghost" size="sm" asChild className="mb-6 justify-start">
              <Link href="/"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Home</Link>
            </Button>
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <FileText className="h-8 w-8 text-burgundy-600 dark:text-burgundy-400" />
            </div>
            <h1 className="font-display font-semibold text-4xl text-fg-primary mb-4">Terms of Service</h1>
            <p className="text-fg-secondary text-lg">Please read these terms carefully before using AH Valentine's 2027.</p>
            <p className="text-sm text-fg-muted mt-4">Last updated: January 15, 2027</p>
          </div>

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
        </div>
      </div>
    </MainLayout>
  );
}