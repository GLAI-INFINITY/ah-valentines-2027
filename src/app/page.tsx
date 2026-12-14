"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  Heart,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Stars,
  UserRound,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui";
import { MainLayout } from "@/components/layout/main-layout";
import { EVENT_DESCRIPTION, EVENT_TAGLINE } from "@/lib/constants";

const pillars = [
  {
    icon: LockKeyhole,
    title: "Your identity stays yours",
    description:
      "Start with an anonymous profile. Your personal details stay private unless you both choose to share them.",
  },
  {
    icon: Sparkles,
    title: "A little bit of serendipity",
    description:
      "Thoughtful matching brings eligible participants together without the endless swipe-and-scroll routine.",
  },
  {
    icon: MessageCircle,
    title: "A conversation, by choice",
    description:
      "Chat begins only after a request is accepted. You decide when to connect and when to step away.",
  },
  {
    icon: ShieldCheck,
    title: "Safety is part of the experience",
    description:
      "Block, report, or end a connection when you need to. Clear controls keep you in charge.",
  },
];

const steps = [
  { number: "01", title: "Create your account", detail: "Sign up and verify your email." },
  { number: "02", title: "Build your anonymous profile", detail: "Share the things that make you, you." },
  { number: "03", title: "Meet your match", detail: "Get introduced when matching is open." },
  { number: "04", title: "See where it goes", detail: "Accept a chat and connect at your pace." },
];

export default function LandingPage() {
  return (
    <MainLayout showFooter>
      <div className="overflow-hidden">
        <section className="relative isolate">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
          >
            <div className="absolute -left-40 top-0 h-[34rem] w-[34rem] rounded-full bg-rose-200/45 blur-3xl" />
            <div className="absolute -right-40 top-20 h-[32rem] w-[32rem] rounded-full bg-champagne-200/45 blur-3xl" />
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-burgundy-200 to-transparent" />
          </div>

          <div className="container mx-auto grid min-h-[680px] items-center gap-14 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:px-8">
            <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-burgundy-200/80 bg-white/75 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-burgundy-700 shadow-sm backdrop-blur">
                <Sparkles className="h-4 w-4" />
                AH Valentine&apos;s · 2027
              </div>

              <h1 className="font-display text-5xl font-semibold leading-[1.04] tracking-tight text-charcoal-900 sm:text-6xl lg:text-7xl">
                {EVENT_TAGLINE.split(" begin")[0]}
                <span className="block italic text-burgundy-600">begin with a mystery.</span>
              </h1>

              <p className="mx-auto mt-7 max-w-xl text-base leading-8 text-charcoal-600 sm:text-lg lg:mx-0">
                {EVENT_DESCRIPTION}
              </p>

              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <Button asChild size="xl" className="group rounded-full shadow-lg shadow-burgundy-900/15">
                  <Link href="/auth/register">
                    Join the experience
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Button>
                <Button asChild size="xl" variant="outline" className="rounded-full border-burgundy-300 bg-white/70">
                  <Link href="/auth/login">I already have an account</Link>
                </Button>
              </div>

              <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-charcoal-600 lg:justify-start">
                <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-burgundy-600" /> Anonymous by default</span>
                <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-burgundy-600" /> Consent comes first</span>
                <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-burgundy-600" /> You stay in control</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[510px]">
              <div aria-hidden="true" className="absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-burgundy-200/70 via-rose-100/40 to-champagne-200/70 blur-2xl" />
              <div className="relative rounded-[2rem] border border-white/80 bg-white/80 p-4 shadow-2xl shadow-burgundy-950/10 backdrop-blur-xl sm:p-6">
                <div className="flex items-center justify-between px-1 pb-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-burgundy-600">A new connection</p>
                    <p className="mt-1 font-display text-2xl text-charcoal-900">Someone out there</p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-burgundy-600">
                    <Heart className="h-5 w-5 fill-current" />
                  </div>
                </div>

                <div className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-burgundy-950 via-burgundy-800 to-rose-700 p-6 text-white sm:p-8">
                  <div aria-hidden="true" className="absolute -right-12 -top-16 h-56 w-56 rounded-full border border-white/10" />
                  <div aria-hidden="true" className="absolute -right-1 top-10 h-32 w-32 rounded-full border border-white/10" />
                  <div className="relative flex min-h-[260px] flex-col items-center justify-center text-center">
                    <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-full border border-white/25 bg-white/10 shadow-inner backdrop-blur">
                      <UserRound className="h-11 w-11 text-rose-100" />
                    </div>
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-rose-100">Identity protected</span>
                    <h2 className="mt-4 font-display text-3xl font-medium text-white">Your mystery match</h2>
                    <p className="mt-2 max-w-xs text-sm leading-6 text-rose-100/85">A real person. A fresh story. A connection that unfolds at your pace.</p>
                  </div>
                  <div className="relative mt-5 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-rose-100/80">
                    <span className="inline-flex items-center gap-2"><LockKeyhole className="h-3.5 w-3.5" /> Private until you agree</span>
                    <Stars className="h-4 w-4" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4">
                  <div className="rounded-2xl bg-rose-50 p-4">
                    <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-burgundy-600"><MessageCircle className="h-4 w-4" /></div>
                    <p className="text-sm font-semibold text-charcoal-900">Mutual chat</p>
                    <p className="mt-1 text-xs leading-5 text-charcoal-500">Both people say yes.</p>
                  </div>
                  <div className="rounded-2xl bg-champagne-50 p-4">
                    <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-champagne-700"><ShieldCheck className="h-4 w-4" /></div>
                    <p className="text-sm font-semibold text-charcoal-900">Your boundaries</p>
                    <p className="mt-1 text-xs leading-5 text-charcoal-500">Always respected.</p>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-7 -left-5 hidden items-center gap-3 rounded-2xl border border-white/80 bg-white/90 px-4 py-3 shadow-xl backdrop-blur sm:flex">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-burgundy-100 text-burgundy-700"><Heart className="h-5 w-5 fill-current" /></div>
                <div><p className="text-xs font-semibold text-charcoal-900">No pressure. Just possibility.</p><p className="text-[11px] text-charcoal-500">Your story, your timing.</p></div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-ivory-300 bg-white/70 py-7">
          <div className="container mx-auto grid grid-cols-1 gap-5 px-4 text-center sm:grid-cols-3 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center gap-3 text-sm font-medium text-charcoal-700"><LockKeyhole className="h-5 w-5 text-burgundy-600" /> Privacy-first by design</div>
            <div className="flex items-center justify-center gap-3 text-sm font-medium text-charcoal-700"><Heart className="h-5 w-5 text-burgundy-600" /> Meaningful introductions</div>
            <div className="flex items-center justify-center gap-3 text-sm font-medium text-charcoal-700"><Users className="h-5 w-5 text-burgundy-600" /> A community built on respect</div>
          </div>
        </section>

        <section id="experience" className="container mx-auto px-4 py-20 sm:px-6 md:py-28 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-burgundy-600">The experience</p>
            <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight text-charcoal-900 sm:text-5xl">More than a match.<br /><span className="italic text-burgundy-600">A moment worth discovering.</span></h2>
            <p className="mt-5 text-charcoal-600">Every part of the experience is designed to make meeting someone feel exciting, comfortable, and entirely on your terms.</p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {pillars.map((item, index) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="group rounded-3xl border border-ivory-300 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-burgundy-200 hover:shadow-xl hover:shadow-burgundy-950/5">
                  <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-burgundy-600 transition-colors group-hover:bg-burgundy-600 group-hover:text-white"><Icon className="h-5 w-5" /></div>
                  <p className="mb-3 text-xs font-bold tracking-[0.18em] text-burgundy-500">0{index + 1}</p>
                  <h3 className="font-display text-2xl font-semibold text-charcoal-900">{item.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-charcoal-600">{item.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section id="how-it-works" className="bg-[#2b1018] py-20 text-white md:py-24">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-rose-300">A simple beginning</p>
              <h2 className="mt-4 font-display text-4xl font-semibold leading-tight text-white sm:text-5xl">Four steps. One unexpected connection.</h2>
              <p className="mt-5 text-rose-100/75">No endless swiping. No pressure to reveal more than you want.</p>
            </div>
            <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => (
                <div key={step.number} className="relative border-l border-rose-200/25 pl-5">
                  <span className="font-mono text-sm text-rose-300">{step.number}</span>
                  <h3 className="mt-4 font-display text-2xl text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-rose-100/70">{step.detail}</p>
                  {index < steps.length - 1 && <ArrowRight className="absolute -right-4 top-1 hidden h-5 w-5 text-rose-300/50 lg:block" />}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-20 sm:px-6 md:py-28 lg:px-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-rose-100 via-blush-50 to-champagne-100 px-6 py-14 text-center sm:px-12 md:py-20">
            <div aria-hidden="true" className="absolute -right-20 -top-28 h-72 w-72 rounded-full border-[36px] border-white/30" />
            <div aria-hidden="true" className="absolute -bottom-32 -left-20 h-72 w-72 rounded-full border-[36px] border-burgundy-200/20" />
            <div className="relative mx-auto max-w-2xl">
              <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-burgundy-600 shadow-sm"><Heart className="h-6 w-6 fill-current" /></div>
              <h2 className="font-display text-4xl font-semibold text-charcoal-900 sm:text-5xl">Your next chapter could start here.</h2>
              <p className="mx-auto mt-5 max-w-xl text-charcoal-600">Take the first step. Create your anonymous profile and be ready when the next matching round opens.</p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Button asChild size="xl" className="rounded-full shadow-lg shadow-burgundy-900/15"><Link href="/auth/register">Create your account <ArrowRight className="h-5 w-5" /></Link></Button>
                <Button asChild size="xl" variant="outline" className="rounded-full border-burgundy-300 bg-white/70"><Link href="/how-it-works">See how it works</Link></Button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </MainLayout>
  );
}
