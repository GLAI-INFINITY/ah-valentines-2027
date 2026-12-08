"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle, Heart, Lock, MessageSquare, Shield, Sparkles, UserPlus, Users, Clock, ArrowLeft, ChevronDown } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";
import { useState } from "react";

const steps = [
  {
    number: "01",
    title: "Create Your Anonymous Profile",
    icon: UserPlus,
    description: "Sign up with just your email. Choose a fun display name and anonymous identifier — no real names, no photos required. Write a brief introduction about yourself and what you're looking for.",
    details: [
      "Email verification required",
      "Choose any display name you like",
      "Anonymous identifier (e.g., 'Rose#4829')",
      "Write a short bio/introduction",
      "Set your preferences",
    ],
  },
  {
    number: "02",
    title: "Wait for a Matching Round",
    icon: Clock,
    description: "Matching happens in scheduled rounds run by our team. You'll be notified via email and in-app when a round opens. Rounds typically run weekly during the Valentine's season.",
    details: [
      "Rounds scheduled by admin team",
      "Email + in-app notifications",
      "One match per participant per round",
      "Random pairing via Fisher-Yates shuffle",
      "Odd participants prioritized next round",
    ],
  },
  {
    number: "03",
    title: "Discover Your Match",
    icon: Sparkles,
    description: "When the round completes, you'll see your match's anonymous profile — their display name, identifier, and introduction. No photos, no real names, just personality.",
    details: [
      "See their anonymous profile only",
      "Display name + identifier + intro",
      "No photos or real identities",
      "Mutual curiosity, not appearance",
    ],
  },
  {
    number: "04",
    title: "Request to Chat",
    icon: MessageSquare,
    description: "If you're interested, send a chat request. Your match must accept before either of you can send messages. This mutual consent ensures both people want to talk.",
    details: [
      "Send request from Matching page",
      "Match receives notification",
      "They must explicitly accept",
      "No messaging until mutual acceptance",
      "Can decline or ignore requests",
    ],
  },
  {
    number: "05",
    title: "Start Conversation",
    icon: Heart,
    description: "Once accepted, you can message freely in a private, encrypted chat. Share thoughts, ask questions, get to know each other — all while staying anonymous.",
    details: [
      "Real-time messaging via Supabase Realtime",
      "End-to-end encryption in transit",
      "Links blocked for safety",
      "Read receipts and typing indicators",
      "End conversation anytime",
    ],
  },
  {
    number: "06",
    title: "Optional: Reveal Identities",
    icon: Lock,
    description: "If you both feel a connection, either person can request an identity reveal. Both must explicitly accept. Only then are real names and contact info shared — and it's permanent.",
    details: [
      "Either participant can request",
      "Requires explicit mutual consent",
      "Share only what you choose in settings",
      "Permanent and irreversible",
      "No pressure — entirely optional",
    ],
  },
];

const features = [
  {
    tab: "matching",
    label: "Matching",
    icon: Users,
    content: [
      { title: "Scheduled Rounds", description: "Matching happens in discrete rounds, not continuously. This creates anticipation and ensures everyone gets a fair chance each round." },
      { title: "True Randomness", description: "Fisher-Yates shuffle algorithm guarantees unbiased, cryptographically fair pairings. No algorithmic bias, no 'compatibility scores' — just chance." },
      { title: "Eligibility Verified", description: "Only verified, active participants with complete profiles enter matching rounds. Incomplete or suspended accounts are automatically excluded." },
      { title: "One Match Per Round", description: "Each participant receives exactly one match per round. Quality over quantity — focus on one conversation at a time." },
      { title: "Transparent Process", description: "Admins can view and audit every matching round. Participants can see round status and results. No black-box algorithms." },
    ],
  },
  {
    tab: "messaging",
    label: "Messaging",
    icon: MessageSquare,
    content: [
      { title: "Mutual Consent Required", description: "Chat requests must be accepted by both parties. No unsolicited messages, no spam, no pressure." },
      { title: "Real-Time Delivery", description: "Messages appear instantly via Supabase Realtime. See typing indicators and read receipts for natural conversation flow." },
      { title: "Safety-First Design", description: "External links automatically blocked. No image sharing. Report/block/end conversation tools always accessible in chat header." },
      { title: "Encrypted in Transit", description: "All messages encrypted with TLS 1.3. Database protected by Row Level Security — only conversation participants can read messages." },
      { title: "Conversation Control", description: "Either participant can end the conversation at any time. The other person is notified but cannot continue messaging." },
    ],
  },
  {
    tab: "reveal",
    label: "Identity Reveal",
    icon: Lock,
    content: [
      { title: "Mutual Consent Enforced at DB Level", description: "Identity reveal requests require BOTH participants to accept. Database constraints prevent unilateral reveals — it's technically impossible to bypass." },
      { title: "You Control What's Shared", description: "In Settings → Privacy, choose exactly what information is revealed (real name, email, etc.). Default is minimal sharing." },
      { title: "One-Way, Permanent", description: "Once both parties accept, the reveal is permanent and cannot be undone. A confirmation step ensures you understand this before accepting." },
      { title: "Audit Trail", description: "All identity reveal requests and responses are logged in admin audit logs for transparency and accountability." },
      { title: "No Pressure", description: "Identity reveal is entirely optional. Many participants never use it and that's perfectly fine. Connection doesn't require real names." },
    ],
  },
  {
    tab: "safety",
    label: "Safety",
    icon: Shield,
    content: [
      { title: "Anonymous by Default", description: "Real identities never visible to other participants. Only your chosen display name and anonymous identifier are shown." },
      { title: "Block & Report", description: "Instantly block anyone. Blocked users cannot match, message, or see your profile. Reports reviewed by humans within 24 hours." },
      { title: "End Conversation Anytime", description: "Either participant can end a conversation immediately. No explanation needed. The other person cannot continue." },
      { title: "Human Moderation", description: "Real people review every report. Actions include warnings, temporary suspensions, and permanent bans based on severity." },
      { title: "No External Links", description: "Links automatically blocked in chat to prevent phishing, scams, and malware. Share contact info only through identity reveal." },
    ],
  },
];

const faq = [
  {
    question: "How long does a matching round last?",
    answer: "Rounds typically run for 48-72 hours. You'll be notified of the exact start and end times in advance.",
  },
  {
    question: "What if there's an odd number of participants?",
    answer: "One participant won't receive a match that round but will be prioritized for the next round. Everyone gets a fair chance over time.",
  },
  {
    question: "Can I participate in multiple rounds?",
    answer: "Yes! You're automatically eligible for every round as long as your profile is complete and verified.",
  },
  {
    question: "What if my match doesn't accept my chat request?",
    answer: "The request expires after 7 days. You'll be notified if they accept or if it expires. You can't send another request to the same match in that round.",
  },
  {
    question: "Can I see who I've been matched with in past rounds?",
    answer: "Yes, your matching history is available in the Matching page. You can see past matches and whether you chatted.",
  },
  {
    question: "Is there a limit to how many messages I can send?",
    answer: "No limits on message count or conversation length. Chat as much as you like within an active conversation.",
  },
  {
    question: "What happens if I block someone mid-conversation?",
    answer: "The conversation ends immediately. They cannot message you, and you're removed from each other's future matching pools.",
  },
  {
    question: "Can admins read my private messages?",
    answer: "Only if a conversation is reported. Moderation team reviews reported conversations for safety violations. We don't proactively monitor chats.",
  },
];

export default function HowItWorksPage() {
  const [openItems, setOpenItems] = useState<string[]>(["step-1"]);
  const [activeTab, setActiveTab] = useState("matching");

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-16">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <Button variant="ghost" size="sm" asChild className="mb-6 justify-start">
              <Link href="/"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Home</Link>
            </Button>
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <Sparkles className="h-8 w-8 text-burgundy-600 dark:text-burgundy-400" />
            </div>
            <h1 className="font-display font-semibold text-4xl md:text-5xl text-fg-primary mb-4">How It Works</h1>
            <p className="text-fg-secondary text-lg max-w-2xl mx-auto">
              Six simple steps from signup to connection — all built on anonymity, mutual consent, and safety.
            </p>
          </div>

          {/* Step-by-Step */}
          <div className="mb-16">
            <h2 className="font-display font-semibold text-2xl text-fg-primary mb-6 text-center">The Journey</h2>
            <div className="space-y-6">
              {steps.map((step, index) => (
                <Card key={index} className="relative">
                  <CardContent className="pt-6">
                    <div className="flex gap-6">
                      <div className="flex flex-col items-center flex-shrink-0">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900 mb-2">
                          <step.icon className="h-8 w-8 text-burgundy-600 dark:text-burgundy-400" />
                        </div>
                        <span className="font-display font-bold text-2xl text-burgundy-600 dark:text-burgundy-400">{step.number}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-display font-semibold text-xl text-fg-primary mb-2">{step.title}</h3>
                        <p className="text-fg-secondary mb-4">{step.description}</p>
                        <div className="flex flex-wrap gap-2">
                          {step.details.map((detail, i) => (
                            <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bg-tertiary text-sm text-fg-secondary border border-border-primary">
                              <CheckCircle className="h-3 w-3 text-success-500" />
                              {detail}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    {index < steps.length - 1 && (
                      <div className="absolute right-6 top-1/2 -translate-y-1/2 hidden md:block">
                        <ArrowRight className="h-8 w-8 text-burgundy-300 dark:text-burgundy-700" />
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Feature Tabs */}
          <div className="mb-16">
            <h2 className="font-display font-semibold text-2xl text-fg-primary mb-6 text-center">Deep Dive</h2>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                {features.map((f) => (
                  <TabsTrigger key={f.tab} value={f.tab} className="flex items-center gap-2">
                    <f.icon className="h-4 w-4" />
                    {f.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {features.map((f) => (
                <TabsContent key={f.tab} value={f.tab} className="space-y-4">
                  {f.content.map((item, index) => (
                    <Card key={index}>
                      <CardContent className="pt-6">
                        <h4 className="font-semibold text-fg-primary mb-2">{item.title}</h4>
                        <p className="text-fg-secondary">{item.description}</p>
                      </CardContent>
                    </Card>
                  ))}
                </TabsContent>
              ))}
            </Tabs>
          </div>

          {/* FAQ */}
          <div className="mb-8">
            <h2 className="font-display font-semibold text-2xl text-fg-primary mb-6 text-center">Common Questions</h2>
            <Accordion type="multiple" className="space-y-4" value={openItems} onValueChange={setOpenItems}>
              {faq.map((item, index) => (
                <AccordionItem key={index} value={`faq-${index}`}>
                  <AccordionTrigger className="flex items-center gap-3 py-4">
                    <span className="font-medium text-fg-primary flex-1 text-left">{item.question}</span>
                    <ChevronDown className="h-5 w-5 text-fg-muted" />
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 text-fg-secondary">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {/* CTA */}
          <Card className="border-burgundy-200 dark:border-burgundy-800 bg-burgundy-50/30 dark:bg-burgundy-900/20">
            <CardContent className="pt-6 text-center">
              <h3 className="font-display font-semibold text-2xl text-fg-primary mb-3">Ready to Try It?</h3>
              <p className="text-fg-secondary mb-6 max-w-md mx-auto">
                Create your anonymous profile in minutes and join the next matching round.
              </p>
              <Button size="lg" asChild>
                <a href="/register">Get Started Free</a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}