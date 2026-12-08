import Link from "next/link";
import { Heart, Shield, Lock, Users, MessageCircle, Sparkles, ArrowRight, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui";
import { MainLayout } from "@/components/layout/main-layout";
import { EVENT_TAGLINE, EVENT_DESCRIPTION } from "@/lib/constants";

const features = [
  {
    icon: Lock,
    title: "Complete Anonymity",
    description:
      "Your real identity is never revealed until both you and your match explicitly consent. No emails, no real names, no pressure.",
  },
  {
    icon: Heart,
    title: "Random Matching",
    description:
      "Our algorithm creates genuine random pairings among verified, eligible participants. No swiping, no games — just serendipity.",
  },
  {
    icon: MessageCircle,
    title: "Mutual Consent Chat",
    description:
      "Conversations only begin when both participants accept a chat request. You&apos;re always in control of who you talk to.",
  },
  {
    icon: Sparkles,
    title: "Mutual Identity Reveal",
    description:
      "The moment of truth: both participants must agree to reveal identities. One-sided reveals are impossible by design.",
  },
  {
    icon: Shield,
    title: "Built-in Safety",
    description:
      "Block, report, or end conversations at any time. Our moderation team reviews every report with a transparent process.",
  },
  {
    icon: Users,
    title: "Exclusive Community",
    description:
      "This is a curated event for verified participants. Registration requires approval to ensure a safe, genuine experience.",
  },
];

const howItWorks = [
  {
    step: "01",
    title: "Register & Verify",
    description: "Create your account, verify your email, and await event approval.",
  },
  {
    step: "02",
    title: "Get Matched",
    description: "When matching opens, you&apos;ll be randomly paired with another participant.",
  },
  {
    step: "03",
    title: "Request Chat",
    description: "Send a chat request to your match. They can accept or decline.",
  },
  {
    step: "04",
    title: "Connect Anonymously",
    description: "Chat privately without knowing each other&apos;s real identities.",
  },
  {
    step: "05",
    title: "Reveal (Optional)",
    description: "Both of you can choose to reveal identities — only if you both agree.",
  },
];

export default function LandingPage() {
  return (
    <MainLayout showFooter={true}>
      {/* Hero Section */}
      <section className="relative py-20 md:py-32 lg:py-40 overflow-hidden">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            {/* Decorative background element */}
            <div className="absolute inset-0 -z-10 opacity-5" aria-hidden="true">
              <svg className="w-full h-full" viewBox="0 0 1200 600" fill="none">
                <circle cx="200" cy="150" r="300" fill="currentColor" className="text-burgundy-200" />
                <circle cx="1000" cy="450" r="250" fill="currentColor" className="text-rose-200" />
                <circle cx="600" cy="300" r="150" fill="currentColor" className="text-champagne-200" />
              </svg>
            </div>

            <div className="relative animate-fade-in">
              <Heart className="mx-auto h-14 w-14 text-burgundy-600 mb-6" aria-hidden="true" />
              <h1 className="font-display font-semibold text-4xl md:text-5xl lg:text-6xl text-fg-primary tracking-tight leading-tight mb-6">
                Some connections begin with a mystery.
              </h1>
              <p className="text-lg md:text-xl text-fg-secondary max-w-2xl mx-auto mb-10 leading-relaxed">
                {EVENT_DESCRIPTION}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/auth/register">
                  <Button size="xl" className="w-full sm:w-auto">
                    Join the Event
                    <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
                  </Button>
                </Link>
                <Link href="/auth/login">
                  <Button variant="outline" size="xl" className="w-full sm:w-auto">
                    Already Registered
                  </Button>
                </Link>
              </div>
            </div>

            {/* Trust indicators */}
            <div className="mt-16 flex flex-wrap items-center justify-center gap-8 text-sm text-fg-muted animate-slide-up">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-burgundy-500" aria-hidden="true" />
                <span>Verified Participants Only</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-burgundy-500" aria-hidden="true" />
                <span>End-to-End Encrypted Messages</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-burgundy-500" aria-hidden="true" />
                <span>No Data Sharing</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 md:py-32 bg-bg-secondary" aria-labelledby="how-it-works-heading">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center mb-16">
            <h2 id="how-it-works-heading" className="font-display font-semibold text-3xl md:text-4xl text-fg-primary mb-4">
              How It Works
            </h2>
            <p className="text-lg text-fg-secondary">
              Five simple steps to a meaningful connection
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-6">
            {howItWorks.map((step, index) => (
              <article
                key={step.step}
                className="relative text-center p-6 rounded-2xl bg-bg-card border border-border-primary animate-slide-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-burgundy-100 text-burgundy-700 font-display font-bold text-xl dark:bg-burgundy-900 dark:text-burgundy-200">
                  {step.step}
                </div>
                <h3 className="font-semibold text-lg text-fg-primary mb-2">{step.title}</h3>
                <p className="text-fg-secondary text-sm">{step.description}</p>
                {index < howItWorks.length - 1 && (
                  <div className="absolute top-6 right-0 w-full md:w-1/2 h-px bg-border-primary" aria-hidden="true" />
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 md:py-32" aria-labelledby="features-heading">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center mb-16">
            <h2 id="features-heading" className="font-display font-semibold text-3xl md:text-4xl text-fg-primary mb-4">
              Designed for Trust & Romance
            </h2>
            <p className="text-lg text-fg-secondary">
              Every feature is built to protect your privacy while enabling genuine connections
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <article
                key={feature.title}
                className="p-6 rounded-2xl bg-bg-card border border-border-primary hover:shadow-lg transition-shadow duration-300 animate-fade-in"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-burgundy-100 text-burgundy-700 dark:bg-burgundy-900 dark:text-burgundy-200">
                  <feature.icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="font-semibold text-lg text-fg-primary mb-2">{feature.title}</h3>
                <p className="text-fg-secondary text-sm leading-relaxed">{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Safety */}
      <section className="py-20 md:py-32 bg-bg-secondary" aria-labelledby="privacy-heading">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 id="privacy-heading" className="font-display font-semibold text-3xl md:text-4xl text-fg-primary mb-6">
                  Your Privacy, Our Promise
                </h2>
                <div className="space-y-4 text-fg-secondary">
                  <p>
                    AH Valentine's 2027 is built on a foundation of trust. We understand that anonymous
                    matching requires absolute confidence in the platform&apos;s integrity.
                  </p>
                  <ul className="space-y-3">
                    {[
                      "Real identities are stored separately from anonymous profiles — never linked in queries",
                      "Identity reveal requires mutual, explicit consent — enforced at the database level",
                      "Administrators cannot bypass mutual consent or access private messages without audit-logged investigation",
                      "All messages are encrypted in transit and at rest",
                      "You control your data — request deletion at any time",
                      "No tracking, no analytics, no third-party data sharing",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <CheckCircle className="h-5 w-5 text-burgundy-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="relative">
                <div className="aspect-square rounded-2xl bg-gradient-to-br from-burgundy-100 to-rose-100 dark:from-burgundy-900 dark:to-rose-900 p-8 flex items-center justify-center">
                  <Lock className="h-24 w-24 text-burgundy-300 dark:text-burgundy-700 opacity-50" aria-hidden="true" />
                </div>
                <div className="absolute -bottom-6 -left-6 md:-bottom-8 md:-left-8 p-6 rounded-2xl bg-bg-card border border-border-primary shadow-xl max-w-sm animate-slide-up">
                  <h3 className="font-semibold text-fg-primary mb-2">Privacy by Design</h3>
                  <p className="text-sm text-fg-secondary">
                    Every architectural decision prioritizes your anonymity. From database constraints to
                    API authorization, privacy isn&apos;t a feature &mdash; it&apos;s the foundation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 md:py-32" aria-labelledby="cta-heading">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center">
            <h2 id="cta-heading" className="font-display font-semibold text-3xl md:text-4xl text-fg-primary mb-6">
              Ready to Begin?
            </h2>
            <p className="text-lg text-fg-secondary mb-10">
              Registration is open for a limited time. Join a community of verified participants
              looking for meaningful connections this Valentine&apos;s.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/auth/register">
                <Button size="xl" className="w-full sm:w-auto">
                  Create Your Account
                  <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
                </Button>
              </Link>
              <Link href="/auth/login">
                <Button variant="outline" size="xl" className="w-full sm:w-auto">
                  Sign In
                </Button>
              </Link>
            </div>
            <p className="mt-6 text-sm text-fg-muted">
              By registering, you agree to our{" "}
              <Link href="/terms" className="underline hover:text-burgundy-600">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline hover:text-burgundy-600">
                Privacy Policy
              </Link>
              . Must be 18+ to participate.
            </p>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}