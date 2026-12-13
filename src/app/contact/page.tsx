"use client";

import { Mail, MessageSquare, Shield, LifeBuoy, ArrowLeft, Send, Loader2, CheckCircle, MapPin, Clock, Globe } from "lucide-react";
import Link from "next/link";
import { MainLayout } from "@/components/layout/main-layout";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Input } from "@/components/ui";
import { Textarea } from "@/components/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui";
import { useState } from "react";
import { useToast } from "@/components/ui/use-toast";

const contactOptions = [
  {
    id: "general",
    label: "General Inquiry",
    description: "Questions about the platform, features, or how it works",
    icon: MessageSquare,
    email: "hello@ahvalentines.com",
  },
  {
    id: "support",
    label: "Technical Support",
    description: "Account issues, login problems, bugs, or technical difficulties",
    icon: LifeBuoy,
    email: "support@ahvalentines.com",
  },
  {
    id: "safety",
    label: "Safety & Moderation",
    description: "Report urgent safety concerns, appeals, or moderation questions",
    icon: Shield,
    email: "safety@ahvalentines.com",
  },
  {
    id: "privacy",
    label: "Privacy & Data",
    description: "Data requests, deletion requests, or privacy policy questions",
    icon: Shield,
    email: "privacy@ahvalentines.com",
  },
  {
    id: "press",
    label: "Press & Partnerships",
    description: "Media inquiries, partnerships, or collaboration proposals",
    icon: Globe,
    email: "press@ahvalentines.com",
  },
  {
    id: "legal",
    label: "Legal",
    description: "Terms of service, compliance, or legal inquiries",
    icon: Shield,
    email: "legal@ahvalentines.com",
  },
];

const faqLinks = [
  { label: "How matching works", href: "/how-it-works" },
  { label: "Safety guidelines", href: "/safety" },
  { label: "Privacy policy", href: "/privacy" },
  { label: "Terms of service", href: "/terms" },
  { label: "Account management", href: "/help#account" },
  { label: "Troubleshooting", href: "/help#technical" },
];

export default function ContactPage() {
  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState("general");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500));

    setSubmitting(false);
    setSubmitSuccess(true);
    setFormData({ name: "", email: "", subject: "", message: "" });

    toast({
      title: "Message Sent",
      description: "We'll get back to you within 24 hours.",
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (submitSuccess) setSubmitSuccess(false);
  };

  const category = contactOptions.find((c) => c.id === selectedCategory);

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8 md:py-16">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <Button variant="ghost" size="sm" asChild className="mb-6 justify-start">
              <Link href="/"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Home</Link>
            </Button>
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
              <Mail className="h-8 w-8 text-burgundy-600 dark:text-burgundy-400" />
            </div>
            <h1 className="font-display font-semibold text-4xl text-fg-primary mb-4">Contact Us</h1>
            <p className="text-fg-secondary text-lg">We'd love to hear from you. Choose a topic below or send a general message.</p>
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Contact Form */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Send a Message</CardTitle>
                  <CardDescription>We typically respond within 24 hours</CardDescription>
                </CardHeader>
                <CardContent>
                  {submitSuccess ? (
                    <div className="text-center py-12">
                      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success-100 dark:bg-success-900/30">
                        <CheckCircle className="h-8 w-8 text-success-600 dark:text-success-400" />
                      </div>
                      <h3 className="font-semibold text-fg-primary mb-2">Message Sent!</h3>
                      <p className="text-fg-secondary mb-6">Thank you for reaching out. We&apos;ll respond to <strong>{formData.email || "your email"}</strong> within 24 hours.</p>
                      <Button variant="outline" onClick={() => setSubmitSuccess(false)}>
                        Send Another Message
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="name" className="block text-sm font-medium text-fg-primary mb-1">
                            Your Name
                          </label>
                          <Input
                            id="name"
                            name="name"
                            type="text"
                            placeholder="Alex Chen"
                            value={formData.name}
                            onChange={handleChange}
                            required
                            disabled={submitting}
                          />
                        </div>
                        <div>
                          <label htmlFor="email" className="block text-sm font-medium text-fg-primary mb-1">
                            Email Address
                          </label>
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="alex@example.com"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            disabled={submitting}
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="category" className="block text-sm font-medium text-fg-primary mb-1">
                          Category
                        </label>
                        <Select value={selectedCategory} onValueChange={setSelectedCategory} disabled={submitting}>
                          <SelectTrigger id="category" name="category">
                            <SelectValue placeholder="Select a topic..." />
                          </SelectTrigger>
                          <SelectContent>
                            {contactOptions.map((opt) => (
                              <SelectItem key={opt.id} value={opt.id}>
                                <div className="flex items-center gap-2">
                                  <opt.icon className="h-4 w-4" />
                                  <span>{opt.label}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label htmlFor="subject" className="block text-sm font-medium text-fg-primary mb-1">
                          Subject
                        </label>
                        <Input
                          id="subject"
                          name="subject"
                          type="text"
                          placeholder="Brief summary of your inquiry"
                          value={formData.subject}
                          onChange={handleChange}
                          required
                          disabled={submitting}
                        />
                      </div>

                      <div>
                        <label htmlFor="message" className="block text-sm font-medium text-fg-primary mb-1">
                          Message
                        </label>
                        <Textarea
                          id="message"
                          name="message"
                          placeholder="Tell us how we can help..."
                          value={formData.message}
                          onChange={handleChange}
                          required
                          disabled={submitting}
                          rows={6}
                        />
                      </div>

                      <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
                        {submitting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Send className="mr-2 h-4 w-4" />
                            Send Message
                          </>
                        )}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Contact Info & Quick Links */}
            <div className="space-y-6">
              {/* Category Cards */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    Direct Email Addresses
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {contactOptions.map((opt) => (
                    <Button
                      key={opt.id}
                      variant={selectedCategory === opt.id ? "primary" : "outline"}
                      className="w-full justify-start gap-3"
                      onClick={() => setSelectedCategory(opt.id)}
                    >
                      <opt.icon className="h-4 w-4" />
                      <div className="text-left flex-1">
                        <p className="font-medium">{opt.label}</p>
                        <p className="text-xs text-fg-muted">{opt.description}</p>
                      </div>
                    </Button>
                  ))}
                </CardContent>
              </Card>

              {/* Quick Help */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <LifeBuoy className="h-5 w-5" />
                    Quick Help
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {faqLinks.map((link) => (
                    <Button key={link.href} variant="ghost" className="w-full justify-start gap-3" asChild>
                      <Link href={link.href}>{link.label}</Link>
                    </Button>
                  ))}
                </CardContent>
              </Card>

              {/* Response Times */}
              <Card className="border-burgundy-200 dark:border-burgundy-800 bg-burgundy-50/30 dark:bg-burgundy-900/20">
                <CardContent className="pt-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
                      <Clock className="h-5 w-5 text-burgundy-600 dark:text-burgundy-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-fg-primary">Response Times</h4>
                      <p className="text-fg-secondary text-sm">
                        General & Support: <strong>Within 24 hours</strong><br />
                        Safety & Urgent: <strong>Within 4 hours</strong><br />
                        Legal & Privacy: <strong>Within 48 hours</strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-burgundy-100 dark:bg-burgundy-900">
                      <MapPin className="h-5 w-5 text-burgundy-600 dark:text-burgundy-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-fg-primary">Office Hours</h4>
                      <p className="text-fg-secondary text-sm">
                        Monday–Friday, 9am–6pm EST<br />
                        Safety team monitors 24/7 during event season
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Category Details */}
          {category && (
            <Card className="mt-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <category.icon className="h-5 w-5" />
                  {category.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-fg-secondary mb-4">{category.description}</p>
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-fg-muted" />
                  <span className="text-fg-secondary">Direct email: </span>
                  <a href={`mailto:${category.email}`} className="text-burgundy-600 hover:underline font-medium">
                    {category.email}
                  </a>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </MainLayout>
  );
}