import Link from "next/link";
import { Heart, Shield, Lock, Info } from "lucide-react";

export function Footer() {
  // Static year for the Valentine's 2027 event
  const currentYear = 2027;

  const footerLinks = {
    support: [
      { href: "/privacy", label: "Privacy Policy", icon: Lock },
      { href: "/terms", label: "Terms of Service", icon: Info },
      { href: "/safety", label: "Safety Guidelines", icon: Shield },
      { href: "/help", label: "Help Center", icon: Info },
    ],
    about: [
      { href: "/about", label: "About AH Valentine's", icon: Info },
      { href: "/how-it-works", label: "How It Works", icon: Info },
      { href: "/faq", label: "FAQ", icon: Info },
      { href: "/contact", label: "Contact Us", icon: Info },
    ],
  };

  return (
    <footer className="border-t border-border-primary bg-bg-card" role="contentinfo">
      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4" aria-label="AH Valentine&apos;s 2027 Home">
              <Heart className="h-8 w-8 text-burgundy-600" aria-hidden="true" />
              <span className="font-display font-semibold text-2xl text-fg-primary tracking-tight">
                AH Valentine&apos;s 2027
              </span>
            </Link>
            <p className="text-fg-secondary text-sm leading-relaxed max-w-xs">
              Some connections begin with a mystery. Connect anonymously, discover a connection,
              and reveal only when you're both ready.
            </p>
          </div>

          {/* Support */}
          <nav aria-label="Support">
            <h3 className="font-semibold text-fg-primary mb-4">Support</h3>
            <ul className="space-y-3">
              {footerLinks.support.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-2 text-sm text-fg-secondary hover:text-burgundy-600 transition-colors"
                  >
                    <item.icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* About */}
          <nav aria-label="About">
            <h3 className="font-semibold text-fg-primary mb-4">About</h3>
            <ul className="space-y-3">
              {footerLinks.about.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-2 text-sm text-fg-secondary hover:text-burgundy-600 transition-colors"
                  >
                    <item.icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact / Legal */}
          <div>
            <h3 className="font-semibold text-fg-primary mb-4">Legal</h3>
            <address className="not-italic text-sm text-fg-secondary space-y-2">
              <p>AH Valentine&apos;s 2027</p>
              <p>Anonymous Matching Platform</p>
              <p>
                <a href="mailto:privacy@ahvalentines.com" className="hover:text-burgundy-600 transition-colors">
                  privacy@ahvalentines.com
                </a>
              </p>
            </address>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-border-primary">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-fg-muted text-center md:text-left">
              &copy; {currentYear} AH Valentine&apos;s 2027. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-sm text-fg-muted">
              <Link href="/privacy" className="hover:text-burgundy-600 transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-burgundy-600 transition-colors">
                Terms
              </Link>
              <Link href="/safety" className="hover:text-burgundy-600 transition-colors">
                Safety
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}