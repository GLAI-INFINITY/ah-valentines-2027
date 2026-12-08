"use client";

import Link from "next/link";
import { Search, ChevronDown, ArrowLeft, Heart, Shield, MessageSquare, Lock, Users, Clock, Mail, LifeBuoy } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui";
import { Input } from "@/components/ui";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";
import { useState, useMemo } from "react";

const faqData = [
  // Getting Started
  {
    category: "getting-started",
    icon: Heart,
    questions: [
      {
        q: "Is AH Valentine's 2027 free to use?",
        a: "Yes, completely free. No subscriptions, no premium features, no hidden costs. The platform is funded to provide a safe, accessible space for genuine connections.",
      },
      {
        q: "Who can join?",
        a: "Any adult (18+) with a valid email address. We welcome people of all genders, orientations, backgrounds, and relationship goals. One account per person.",
      },
      {
        q: "Do I need to use my real name?",
        a: "Never. You choose an anonymous display name and identifier (like 'Rose#4829'). Your real name, email, and contact info are never visible to other participants unless you mutually consent to reveal them.",
      },
      {
        q: "How do I verify my email?",
        a: "After signing up, check your inbox for a verification email from AH Valentine's 2027. Click the link to activate your account. Check spam/junk folders if you don't see it.",
      },
      {
        q: "Can I have multiple accounts?",
        a: "No. One account per person. Duplicate accounts will be detected and terminated to maintain fairness and safety for all participants.",
      },
    ],
  },
  // Profile & Matching
  {
    category: "matching",
    icon: Users,
    questions: [
      {
        q: "How does matching work?",
        a: "Admins schedule matching rounds. Eligible participants are randomly paired using a Fisher-Yates shuffle algorithm. You'll be notified when a round starts and when you get a match.",
      },
      {
        q: "When are matching rounds?",
        a: "Rounds are scheduled by the admin team, typically weekly during the Valentine's season. You'll receive email and in-app notifications before each round with exact dates.",
      },
      {
        q: "Can I choose my match?",
        a: "No. Matches are random within each round. This preserves serendipity and ensures fairness. You only chat with someone after you both accept a chat request.",
      },
      {
        q: "What if there's an odd number of participants?",
        a: "One person won't receive a match that round but will be prioritized for the next round. Everyone gets a fair chance over time.",
      },
      {
        q: "How many matches do I get?",
        a: "One match per round. Quality over quantity — focus on one conversation at a time.",
      },
      {
        q: "Can I see my matching history?",
        a: "Yes, visit the Matching page to see past rounds, your matches, and whether you chatted with them.",
      },
    ],
  },
  // Messaging
  {
    category: "messaging",
    icon: MessageSquare,
    questions: [
      {
        q: "How do I start a conversation?",
        a: "After receiving a match, go to the Matching page and click 'Request Chat' on their card. They must accept before either of you can send messages.",
      },
      {
        q: "What if they don't accept my chat request?",
        a: "Requests expire after 7 days. You'll be notified if they accept or if it expires. You can't send another request to the same match in that round.",
      },
      {
        q: "Are messages private?",
        a: "Yes. Messages are encrypted in transit (TLS 1.3) and protected by Row Level Security. Only you and your match can read them. Moderators only access reported conversations.",
      },
      {
        q: "Can I send links or images?",
        a: "For safety, external links are automatically blocked in messages. Image sharing is not supported. Share contact info only through the mutual identity reveal system.",
      },
      {
        q: "How do I end a conversation?",
        a: "Open the conversation, click the menu (⋮) in the header, and select 'End Conversation.' The other person is notified but cannot continue messaging.",
      },
      {
        q: "Is there a message limit?",
        a: "No limits on message count or conversation length. Chat as much as you like within an active conversation.",
      },
    ],
  },
  // Identity Reveal
  {
    category: "reveal",
    icon: Lock,
    questions: [
      {
        q: "How does identity reveal work?",
        a: "Either participant can request a reveal. Both must explicitly accept. Only then are real names and contact info (as configured in your privacy settings) shared. It's permanent and irreversible.",
      },
      {
        q: "What information is shared?",
        a: "You control this in Settings → Privacy. By default, only your real name and email are shared. You can choose to share more or less.",
      },
      {
        q: "Can I reveal without them revealing?",
        a: "No. Identity reveal requires mutual consent. Both parties must accept for any information to be exchanged.",
      },
      {
        q: "Can I undo a reveal?",
        a: "No. Once both parties accept, the reveal is permanent and cannot be reversed. A confirmation step ensures you understand this before accepting.",
      },
      {
        q: "Is identity reveal required?",
        a: "Not at all. Many participants never use it and build meaningful connections anonymously. It's entirely optional.",
      },
    ],
  },
  // Safety
  {
    category: "safety",
    icon: Shield,
    questions: [
      {
        q: "How do I block someone?",
        a: "In a conversation, click the menu (⋮) → 'Block User.' Blocked users cannot match with you, message you, or see your profile. Manage blocked users in Settings → Blocked Users.",
      },
      {
        q: "How do I report someone?",
        a: "In a conversation or on their profile, click 'Report User.' Select a reason and add details. Our moderation team reviews all reports within 24 hours.",
      },
      {
        q: "What happens after I report someone?",
        a: "The report goes to our moderation queue. You'll receive a notification when action is taken (warning, suspension, or ban). The reported user is not notified that you specifically reported them.",
      },
      {
        q: "Can I unblock someone?",
        a: "Yes, go to Settings → Blocked Users and click 'Unblock' next to their name. They'll be able to match and message you again (if eligible).",
      },
      {
        q: "What if I'm in immediate danger?",
        a: "Call emergency services (911 in US) immediately. Your safety comes first. You can report the user afterward through the platform.",
      },
      {
        q: "Can admins read my private messages?",
        a: "Only if a conversation is reported. The moderation team reviews reported conversations for safety violations. We don't proactively monitor private chats.",
      },
    ],
  },
  // Account & Privacy
  {
    category: "account",
    icon: Clock,
    questions: [
      {
        q: "How do I update my profile?",
        a: "Go to Settings → Profile. Update your display name, anonymous identifier, introduction, and preferences anytime.",
      },
      {
        q: "How do I change my email or password?",
        a: "Go to Settings → Account. Update your email (requires re-verification) or change your password.",
      },
      {
        q: "Can I delete my account?",
        a: "Yes, go to Settings → Account → Delete Account. This permanently removes your data within 30 days. Safety records (reports, blocks) may be retained for 2 years.",
      },
      {
        q: "What happens to my data when I delete?",
        a: "Account data deleted within 30 days. Messages anonymized after event + 90 days. Safety records retained 2 years. Aggregated analytics retained indefinitely.",
      },
      {
        q: "How do I manage notifications?",
        a: "Go to Settings → Notifications. Toggle email and push notifications for matches, chat requests, messages, identity reveals, and reports.",
      },
      {
        q: "Do you sell my data?",
        a: "Never. We don't sell, rent, or share your personal information with third parties for advertising or marketing. See our Privacy Policy for details.",
      },
    ],
  },
  // Technical
  {
    category: "technical",
    icon: Mail,
    questions: [
      {
        q: "What browsers are supported?",
        a: "Modern versions of Chrome, Firefox, Safari, and Edge. The platform uses standard web technologies and should work on any up-to-date browser.",
      },
      {
        q: "Is there a mobile app?",
        a: "Not yet. The platform is a Progressive Web App (PWA) — install it from your browser's menu for an app-like experience on mobile.",
      },
      {
        q: "I'm not receiving emails",
        a: "Check spam/junk folders. Add 'noreply@ahvalentines.com' to your contacts. If still missing, verify your email in Settings → Account or contact support.",
      },
      {
        q: "The site isn't loading properly",
        a: "Try refreshing, clearing cache, or using a different browser. If issues persist, contact support with your browser/OS details and any error messages.",
      },
      {
        q: "How do I contact support?",
        a: "Email support@ahvalentines.com — we typically respond within 24 hours. For safety emergencies, see the Safety Guidelines page.",
      },
    ],
  },
];

const categories = [
  { id: "all", label: "All", icon: Heart },
  { id: "getting-started", label: "Getting Started", icon: Heart },
  { id: "matching", label: "Matching", icon: Users },
  { id: "messaging", label: "Messaging", icon: MessageSquare },
  { id: "reveal", label: "Identity Reveal", icon: Lock },
  { id: "safety", label: "Safety", icon: Shield },
  { id: "account", label: "Account & Privacy", icon: Clock },
  { id: "technical", label: "Technical", icon: Mail },
];

export default function FAQPage() {
  const [openItems, setOpenItems] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredFAQ = useMemo(() => {
    return faqData
      .filter((cat) => activeCategory === "all" || cat.category === activeCategory)
      .flatMap((cat) =>
        cat.questions
          .filter(
            (q) =>
              q.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
              q.a.toLowerCase().includes(searchQuery.toLowerCase())
          )
          .map((q) => ({ ...q, categoryIcon: cat.icon }))
      );
  }, [activeCategory, searchQuery]);

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-16">
        <div className="mx-auto max-w-3xl">
          <div className="mb-12 text-center">
            <Button variant="ghost" size="sm" asChild className="mb-6 justify-start">
              <Link href="/"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Home</Link>
            </Button>
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <LifeBuoy className="h-8 w-8 text-burgundy-600 dark:text-burgundy-400" />
            </div>
            <h1 className="font-display font-semibold text-4xl text-fg-primary mb-4">Frequently Asked Questions</h1>
            <p className="text-fg-secondary text-lg">Quick answers to common questions about AH Valentine&apos;s 2027</p>
          </div>

          {/* Search */}
          <Card className="mb-8">
            <CardContent className="pt-6">
              <div className="relative max-w-xl mx-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-fg-muted" />
                <Input
                  type="search"
                  placeholder="Search questions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 text-lg py-3"
                />
              </div>
            </CardContent>
          </Card>

          {/* Category Tabs */}
          <div className="mb-6 overflow-x-auto">
            <Tabs value={activeCategory} onValueChange={setActiveCategory} className="space-y-2">
              <TabsList className="flex gap-2 pb-1">
                {categories.map((cat) => (
                  <TabsTrigger key={cat.id} value={cat.id} className="flex items-center gap-2 whitespace-nowrap px-4 py-2">
                    <cat.icon className="h-4 w-4" />
                    {cat.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          {searchQuery && filteredFAQ.length === 0 && (
            <Card className="mb-8 border-burgundy-200 dark:border-burgundy-800 bg-burgundy-50/30 dark:bg-burgundy-900/20">
              <CardContent className="pt-6 text-center">
                <Search className="mx-auto h-12 w-12 text-fg-muted/50 mb-4" />
                <h3 className="font-semibold text-fg-primary mb-2">No Results Found</h3>
                <p className="text-fg-secondary">Try different keywords or browse all categories.</p>
              </CardContent>
            </Card>
          )}

          {/* FAQ Accordion */}
          <div className="space-y-4">
            {faqData
              .filter((cat) => activeCategory === "all" || cat.category === activeCategory)
              .map((cat) => {
                const catQuestions = cat.questions.filter(
                  (q) =>
                    q.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    q.a.toLowerCase().includes(searchQuery.toLowerCase())
                );
                if (catQuestions.length === 0) return null;

                return (
                  <div key={cat.category} className="space-y-4">
                    {activeCategory === "all" && (
                      <h3 className="flex items-center gap-2 font-semibold text-fg-primary text-lg">
                        <cat.icon className="h-5 w-5 text-burgundy-600 dark:text-burgundy-400" />
                        {categories.find((c) => c.id === cat.category)?.label}
                      </h3>
                    )}
                    <Accordion type="multiple" className="space-y-3" value={openItems} onValueChange={setOpenItems}>
                      {catQuestions.map((q, index) => (
                        <AccordionItem key={index} value={`${cat.category}-${index}`}>
                          <AccordionTrigger className="flex items-center gap-3 py-4">
                            <span className="font-medium text-fg-primary flex-1 text-left">{q.q}</span>
                            <ChevronDown className="h-5 w-5 text-fg-muted" />
                          </AccordionTrigger>
                          <AccordionContent className="pb-4 text-fg-secondary">{q.a}</AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </div>
                );
              })}
          </div>

          {/* Still need help? */}
          <Card className="mt-12 border-burgundy-200 dark:border-burgundy-800 bg-burgundy-50/30 dark:bg-burgundy-900/20">
            <CardContent className="pt-6 text-center">
              <h3 className="font-display font-semibold text-xl text-fg-primary mb-3">Still Have Questions?</h3>
              <p className="text-fg-secondary mb-6 max-w-md mx-auto">
                Can't find what you're looking for? Our support team is here to help.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button variant="outline" asChild>
                  <a href="mailto:support@ahvalentines.com"><Mail className="h-4 w-4 mr-2" /> Email Support</a>
                </Button>
                <Button variant="outline" asChild>
                  <a href="/help"><LifeBuoy className="h-4 w-4 mr-2" /> Help Center</a>
                </Button>
                <Button variant="outline" asChild>
                  <a href="/safety"><Shield className="h-4 w-4 mr-2" /> Safety Guidelines</a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}