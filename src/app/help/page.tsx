"use client";

import { LifeBuoy, Mail, BookOpen, MessageSquare, Shield, ArrowLeft, ChevronDown, Search, CheckCircle } from "lucide-react";
import Link from "next/link";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui";
import { Input } from "@/components/ui";
import { useState } from "react";

const helpSections = [
  {
    id: "getting-started",
    title: "Getting Started",
    icon: BookOpen,
    items: [
      {
        question: "How do I create an account?",
        answer: "Click 'Sign Up' on the homepage, enter your email and create a password. You'll receive a verification email — click the link to activate your account. Then complete your anonymous profile to start participating.",
      },
      {
        question: "Is there a cost to join?",
        answer: "No, AH Valentine's 2027 is completely free to join and use. There are no hidden fees, subscriptions, or premium features.",
      },
      {
        question: "What information do I need to provide?",
        answer: "Only your email address for account verification. Your profile uses an anonymous display name and identifier — we never ask for your real name, address, phone number, or social media handles.",
      },
      {
        question: "Can I use a pseudonym?",
        answer: "Yes! Your display name and anonymous identifier are completely up to you. Choose something fun that represents you without revealing your identity.",
      },
    ],
  },
  {
    id: "matching",
    title: "How Matching Works",
    icon: MessageSquare,
    items: [
      {
        question: "How are matches made?",
        answer: "Matches are created through scheduled matching rounds run by administrators. Eligible participants are randomly paired using a Fisher-Yates shuffle algorithm to ensure fairness. You'll be notified when a new round starts and when you receive a match.",
      },
      {
        question: "When do matching rounds happen?",
        answer: "Matching rounds are scheduled by the admin team. You'll receive email and in-app notifications before each round. Check the Matching page for upcoming round dates.",
      },
      {
        question: "Can I choose who I'm matched with?",
        answer: "No, matches are random within each round. This preserves the serendipity and anonymity of the experience. You can only chat with someone after you both accept a chat request.",
      },
      {
        question: "What if I don't like my match?",
        answer: "You're not obligated to chat with anyone. Simply don't send a chat request, or if they send you one, you can decline it. You can also end a conversation at any time.",
      },
      {
        question: "How many matches do I get per round?",
        answer: "Each participant receives one match per round. If there's an odd number of participants, one person may not receive a match that round but will be prioritized in the next.",
      },
    ],
  },
  {
    id: "messaging",
    title: "Messaging & Chat",
    icon: MessageSquare,
    items: [
      {
        question: "How do I start a conversation?",
        answer: "After receiving a match, go to the Matching page and click 'Request Chat' on your match's card. They'll need to accept before you can message each other.",
      },
      {
        question: "Can I send images or links?",
        answer: "For safety, links are automatically blocked in messages. Image sharing is not currently supported. You can only share contact information through the mutual identity reveal system.",
      },
      {
        question: "Are messages private?",
        answer: "Yes, messages are encrypted in transit and only visible to you and your match. Our moderation team can review reported conversations, but we do not monitor private chats proactively.",
      },
      {
        question: "How do I end a conversation?",
        answer: "Open the conversation, click the menu (⋮) in the header, and select 'End Conversation.' The other person will be notified but cannot continue messaging.",
      },
      {
        question: "What happens when a conversation ends?",
        answer: "The conversation becomes read-only. Neither participant can send new messages. You can still view the history unless you block the user.",
      },
    ],
  },
  {
    id: "identity-reveal",
    title: "Identity Reveal",
    icon: Shield,
    items: [
      {
        question: "How does identity reveal work?",
        answer: "Either participant can request an identity reveal. Both must explicitly accept for real names and contact info to be shared. This is a one-way process — once revealed, it cannot be undone.",
      },
      {
        question: "What information is shared during reveal?",
        answer: "Only the information you've chosen to share in your profile settings (typically real name and email). You control what's revealed in Settings → Privacy.",
      },
      {
        question: "Can I reveal my identity without them revealing theirs?",
        answer: "No, identity reveal requires mutual consent. Both parties must accept the reveal request for any information to be exchanged.",
      },
      {
        question: "Is identity reveal permanent?",
        answer: "Yes, once both parties accept, the reveal is permanent and cannot be reversed. Please be certain before accepting.",
      },
    ],
  },
  {
    id: "safety",
    title: "Safety & Moderation",
    icon: LifeBuoy,
    items: [
      {
        question: "How do I block someone?",
        answer: "In a conversation, click the menu (⋮) → 'Block User.' Blocked users cannot match with you, message you, or see your profile. You can manage blocked users in Settings → Blocked Users.",
      },
      {
        question: "How do I report someone?",
        answer: "In a conversation or on their profile, click 'Report User.' Select a reason and add details. Our moderation team reviews all reports within 24 hours.",
      },
      {
        question: "What happens after I report someone?",
        answer: "The report goes to our moderation queue. You'll receive a notification when action is taken (warning, suspension, or ban). The reported user is not notified that you specifically reported them.",
      },
      {
        question: "Can I unblock someone?",
        answer: "Yes, go to Settings → Blocked Users and click 'Unblock' next to their name. They'll be able to match and message you again (if eligible).",
      },
      {
        question: "What if I'm in immediate danger?",
        answer: "Call emergency services (911 in US) immediately. Your safety comes first. You can report the user afterward through the platform.",
      },
    ],
  },
  {
    id: "account",
    title: "Account Management",
    icon: BookOpen,
    items: [
      {
        question: "How do I update my profile?",
        answer: "Go to Settings → Profile. You can update your display name, anonymous identifier, introduction, and preferences at any time.",
      },
      {
        question: "How do I change my email or password?",
        answer: "Go to Settings → Account. You can update your email (requires re-verification) and change your password.",
      },
      {
        question: "Can I delete my account?",
        answer: "Yes, go to Settings → Account → Delete Account. This permanently removes your data within 30 days. Safety records may be retained for 2 years.",
      },
      {
        question: "What happens to my matches if I delete my account?",
        answer: "Your conversations will be anonymized. Your matches will see 'Deleted User' and cannot message you. Any pending chat requests or identity reveals are cancelled.",
      },
      {
        question: "How do I stop email notifications?",
        answer: "Go to Settings → Notifications and toggle off the email notifications you don't want. You'll still receive critical security emails.",
      },
    ],
  },
];

export default function HelpPage() {
  const [openItems, setOpenItems] = useState<string[]>(["getting-started"]);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredSections = helpSections.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) =>
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  }));

  const hasResults = filteredSections.some((s) => s.items.length > 0);

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-16">
        <div className="mx-auto max-w-4xl">
          <div className="mb-12 text-center">
            <Button variant="ghost" size="sm" asChild className="mb-6 justify-start">
              <Link href="/"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Home</Link>
            </Button>
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <LifeBuoy className="h-8 w-8 text-burgundy-600 dark:text-burgundy-400" />
            </div>
            <h1 className="font-display font-semibold text-4xl text-fg-primary mb-4">Help & Support</h1>
            <p className="text-fg-secondary text-lg">Find answers to common questions about using AH Valentine&apos;s 2027</p>
          </div>

          {/* Search */}
          <Card className="mb-8">
            <CardContent className="pt-6">
              <div className="relative max-w-xl mx-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-fg-muted" />
                <Input
                  type="search"
                  placeholder="Search help articles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 text-lg py-3"
                />
              </div>
            </CardContent>
          </Card>

          {searchQuery && !hasResults && (
            <Card className="mb-8 border-burgundy-200 dark:border-burgundy-800 bg-burgundy-50/30 dark:bg-burgundy-900/20">
              <CardContent className="pt-6 text-center">
                <Search className="mx-auto h-12 w-12 text-fg-muted/50 mb-4" />
                <h3 className="font-semibold text-fg-primary mb-2">No Results Found</h3>
                <p className="text-fg-secondary">Try different keywords or browse the categories below.</p>
              </CardContent>
            </Card>
          )}

          {/* Contact Card */}
          <Card className="mb-8 border-burgundy-200 dark:border-burgundy-800 bg-burgundy-50/30 dark:bg-burgundy-900/20">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-burgundy-100 dark:bg-burgundy-900 flex-shrink-0">
                  <Mail className="h-6 w-6 text-burgundy-600 dark:text-burgundy-400" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-fg-primary mb-1">Can&apos;t Find What You Need?</h3>
                  <p className="text-fg-secondary">
                    Our support team is here to help. Email us at{" "}
                    <a href="mailto:support@ahvalentines.com" className="text-burgundy-600 hover:underline font-medium">
                      support@ahvalentines.com
                    </a>
                    {" — we typically respond within 24 hours."}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Accordion Sections */}
          <div className="space-y-4">
            {filteredSections.map((section) => {
              if (section.items.length === 0) return null;
              const Icon = section.icon;
              return (
                <Card key={section.id}>
                  <CardContent className="pt-2">
                    <Accordion type="multiple" className="space-y-2" value={openItems} onValueChange={setOpenItems}>
                      <AccordionItem value={section.id}>
                        <AccordionTrigger className="flex items-center gap-3 py-4">
                          <Icon className="h-5 w-5 text-burgundy-600 dark:text-burgundy-400 flex-shrink-0" />
                          <span className="font-medium text-fg-primary flex-1 text-left">{section.title}</span>
                          <ChevronDown className="h-5 w-5 text-fg-muted" />
                        </AccordionTrigger>
                        <AccordionContent className="pb-4 space-y-4">
                          {section.items.map((item, index) => (
                            <div key={index} className="border-t border-border-primary pt-4 first:border-0 first:pt-0">
                              <h4 className="font-medium text-fg-primary mb-2">{item.question}</h4>
                              <p className="text-fg-secondary">{item.answer}</p>
                            </div>
                          ))}
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Quick Links */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Quick Links
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Button variant="outline" asChild className="justify-start">
                  <Link href="/safety"><Shield className="h-4 w-4 mr-2" /> Safety Guidelines</Link>
                </Button>
                <Button variant="outline" asChild className="justify-start">
                  <Link href="/privacy"><Shield className="h-4 w-4 mr-2" /> Privacy Policy</Link>
                </Button>
                <Button variant="outline" asChild className="justify-start">
                  <Link href="/terms"><BookOpen className="h-4 w-4 mr-2" /> Terms of Service</Link>
                </Button>
                <Button variant="outline" asChild className="justify-start">
                  <Link href="/how-it-works"><BookOpen className="h-4 w-4 mr-2" /> How It Works</Link>
                </Button>
                <Button variant="outline" asChild className="justify-start">
                  <Link href="/faq"><CheckCircle className="h-4 w-4 mr-2" /> FAQ</Link>
                </Button>
                <Button variant="outline" asChild className="justify-start">
                  <Link href="/contact"><Mail className="h-4 w-4 mr-2" /> Contact Us</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}