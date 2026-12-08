"use client";

import { Heart, Users, Shield, Sparkles, ArrowLeft, Target, Award, Calendar } from "lucide-react";
import Link from "next/link";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui";
import { useState } from "react";

const missionPoints = [
  {
    icon: Heart,
    title: "Authentic Connections",
    description: "We believe the best relationships start with genuine conversation, not curated profiles or algorithms optimizing for engagement.",
  },
  {
    icon: Users,
    title: "Inclusive Community",
    description: "Everyone deserves a chance at connection. Our platform welcomes all adults regardless of background, orientation, or relationship goals.",
  },
  {
    icon: Shield,
    title: "Safety First",
    description: "Every feature is designed with safety in mind. Anonymity, mutual consent, and human moderation create a respectful environment.",
  },
  {
    icon: Sparkles,
    title: "Serendipity Over Swiping",
    description: "Random matching brings back the excitement of chance encounters — no endless swiping, no pressure, just possibility.",
  },
];

const values = [
  {
    title: "Anonymity by Default",
    description: "Your real identity is never visible unless you explicitly choose to share it with a specific person who also agrees to share theirs.",
  },
  {
    title: "Mutual Consent Always",
    description: "Matching, chatting, and identity reveal all require explicit agreement from both parties. No surprises, no pressure, ever.",
  },
  {
    title: "Human-Centered Design",
    description: "Real people review every report. Our moderation team makes nuanced decisions, not automated systems that can't understand context.",
  },
  {
    title: "Privacy as a Right",
    description: "We collect minimal data, never sell it, and give you full control. Delete your account and data anytime — no questions asked.",
  },
  {
    title: "Transparency",
    description: "Open about how matching works, how data is used, and how decisions are made. Audit logs track all administrative actions.",
  },
  {
    title: "Continuous Improvement",
    description: "We listen to participant feedback and iterate. The platform evolves based on what actually helps people connect meaningfully.",
  },
];

const team = [
  { role: "Founder & CEO", name: "Alex Chen", bio: "Previously built safety tools at a major dating platform. Passionate about creating spaces where authenticity thrives." },
  { role: "CTO", name: "Maria Rodriguez", bio: "Security engineer turned product leader. Ensures every line of code prioritizes participant privacy and safety." },
  { role: "Head of Community", name: "James Park", bio: "Community builder with a background in trust & safety. Oversees moderation and participant experience." },
  { role: "Lead Designer", name: "Sarah Kim", bio: "Designs for empathy and accessibility. Believes the best interfaces disappear, leaving only human connection." },
];

const timeline = [
  { date: "Jan 2026", title: "Concept & Research", description: "Interviewed 200+ people about dating app frustrations. Identified anonymity and safety as top unmet needs." },
  { date: "Mar 2026", title: "Architecture & Security Design", description: "Designed defense-in-depth architecture with RLS, mutual consent at DB level, and zero-trust principles." },
  { date: "Jun 2026", title: "Alpha Development", description: "Built core matching, messaging, and identity reveal systems. Internal testing with 50 volunteers." },
  { date: "Sep 2026", title: "Beta Launch", description: "Opened to 500 participants. Iterated on matching algorithm, safety tools, and UX based on feedback." },
  { date: "Dec 2026", title: "Security Audit & Compliance", description: "Third-party penetration testing, GDPR/CCPA compliance review, accessibility audit (WCAG 2.1 AA)." },
  { date: "Feb 2027", title: "AH Valentine's 2027 Launch", description: "Public launch for Valentine's 2027 season. Matching rounds begin February 1st." },
];

export default function AboutPage() {
  const [openItems, setOpenItems] = useState<string[]>(["mission"]);

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-16">
        <div className="mx-auto max-w-4xl">
          {/* Hero */}
          <div className="mb-16 text-center">
            <Button variant="ghost" size="sm" asChild className="mb-6 justify-start">
              <Link href="/"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Home</Link>
            </Button>
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <Heart className="h-8 w-8 text-burgundy-600 dark:text-burgundy-400" />
            </div>
            <h1 className="font-display font-semibold text-4xl md:text-5xl text-fg-primary mb-4">About AH Valentine&apos;s 2027</h1>
            <p className="text-fg-secondary text-lg md:text-xl max-w-2xl mx-auto">
              A different kind of connection platform — built on anonymity, mutual consent, and genuine human connection.
            </p>
          </div>

          {/* Mission */}
          <Card className="mb-8 border-burgundy-200 dark:border-burgundy-800 bg-burgundy-50/30 dark:bg-burgundy-900/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Our Mission
              </CardTitle>
              <CardDescription>Why we built this platform</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-fg-secondary mb-6 text-lg">
                Modern dating apps optimize for engagement, not connection. They gamify romance, encourage superficial judgments, and leave people feeling more lonely than before.
              </p>
              <p className="text-fg-secondary mb-6">
                AH Valentine&apos;s 2027 was created to answer a simple question: <strong>What if a platform prioritized safety, authenticity, and serendipity over metrics?</strong>
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                {missionPoints.map((point, index) => (
                  <div key={index} className="flex items-start gap-4 p-4 rounded-xl bg-bg-card border border-border-primary">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-burgundy-100 dark:bg-burgundy-900 flex-shrink-0">
                      <point.icon className="h-6 w-6 text-burgundy-600 dark:text-burgundy-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-fg-primary mb-1">{point.title}</h4>
                      <p className="text-fg-secondary text-sm">{point.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Values */}
          <Accordion type="multiple" className="space-y-4 mb-8" value={openItems} onValueChange={setOpenItems}>
            <AccordionItem value="values">
              <AccordionTrigger className="flex items-center gap-3 py-4">
                <Shield className="h-5 w-5 text-burgundy-600 dark:text-burgundy-400 flex-shrink-0" />
                <span className="font-medium text-fg-primary flex-1 text-left">Our Values</span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {values.map((value, index) => (
                    <Card key={index}>
                      <CardContent className="pt-6">
                        <h4 className="font-semibold text-fg-primary mb-2">{value.title}</h4>
                        <p className="text-fg-secondary text-sm">{value.description}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          {/* Team */}
          <Accordion type="multiple" className="space-y-4 mb-8" value={openItems} onValueChange={setOpenItems}>
            <AccordionItem value="team">
              <AccordionTrigger className="flex items-center gap-3 py-4">
                <Users className="h-5 w-5 text-burgundy-600 dark:text-burgundy-400 flex-shrink-0" />
                <span className="font-medium text-fg-primary flex-1 text-left">The Team</span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <div className="grid gap-4 md:grid-cols-2">
                  {team.map((member, index) => (
                    <Card key={index}>
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900 flex-shrink-0">
                            <span className="font-display font-bold text-xl text-burgundy-600 dark:text-burgundy-400">
                              {member.name.split(" ").map((n) => n[0]).join("")}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-fg-primary">{member.name}</p>
                            <p className="text-burgundy-600 dark:text-burgundy-400 text-sm mb-2">{member.role}</p>
                            <p className="text-fg-secondary text-sm">{member.bio}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          {/* Timeline */}
          <Accordion type="multiple" className="space-y-4 mb-8" value={openItems} onValueChange={setOpenItems}>
            <AccordionItem value="timeline">
              <AccordionTrigger className="flex items-center gap-3 py-4">
                <Calendar className="h-5 w-5 text-burgundy-600 dark:text-burgundy-400 flex-shrink-0" />
                <span className="font-medium text-fg-primary flex-1 text-left">Our Journey</span>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <div className="relative border-l-2 border-border-primary pl-6 ml-4">
                  {timeline.map((item, index) => (
                    <div key={index} className="relative pb-8 last:pb-0">
                      <div className="absolute left-[-14px] top-1 h-4 w-4 rounded-full bg-burgundy-600 border-4 border-bg-primary" />
                      <p className="text-burgundy-600 dark:text-burgundy-400 font-medium text-sm mb-1">{item.date}</p>
                      <h4 className="font-semibold text-fg-primary mb-1">{item.title}</h4>
                      <p className="text-fg-secondary text-sm">{item.description}</p>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-4 mb-8">
            <Card>
              <CardContent className="pt-6 text-center">
                <Award className="mx-auto h-10 w-10 text-burgundy-600 dark:text-burgundy-400 mb-3" />
                <p className="font-display font-bold text-3xl text-fg-primary">100%</p>
                <p className="text-fg-secondary text-sm">Human Moderation</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6 text-center">
                <Shield className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400 mb-3" />
                <p className="font-display font-bold text-3xl text-fg-primary">Zero</p>
                <p className="text-fg-secondary text-sm">Data Sold</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6 text-center">
                <Sparkles className="mx-auto h-10 w-10 text-amber-600 dark:text-amber-400 mb-3" />
                <p className="font-display font-bold text-3xl text-fg-primary">1</p>
                <p className="text-fg-secondary text-sm">Match Per Round</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6 text-center">
                <Heart className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400 mb-3" />
                <p className="font-display font-bold text-3xl text-fg-primary">∞</p>
                <p className="text-fg-secondary text-sm">Possibilities</p>
              </CardContent>
            </Card>
          </div>

          {/* CTA */}
          <Card className="border-burgundy-200 dark:border-burgundy-800 bg-burgundy-50/30 dark:bg-burgundy-900/20">
            <CardContent className="pt-6 text-center">
              <h3 className="font-display font-semibold text-2xl text-fg-primary mb-3">Ready to Experience Something Different?</h3>
              <p className="text-fg-secondary mb-6 max-w-md mx-auto">
                Join thousands of participants seeking genuine connections this Valentine&apos;s season.
              </p>
              <Button size="lg" asChild>
                <Link href="/register">Create Your Anonymous Profile</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}