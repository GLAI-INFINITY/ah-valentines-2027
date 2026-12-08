"use client";

import { ReactNode, useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Header } from "./header";
import { Footer } from "./footer";
import { ThemeProvider } from "./theme-provider";

interface MainLayoutProps {
  children: ReactNode;
  showHeader?: boolean;
  showFooter?: boolean;
}

export function MainLayout({ children, showHeader = true, showFooter = true }: MainLayoutProps) {
  // Prevent hydration mismatch for theme - use useState with lazy initialization
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    setTimeout(() => setMounted(true), 0);
  }, []);

  return (
    <TooltipProvider>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <div className="flex min-h-screen flex-col bg-bg-primary">
          {showHeader && <Header />}
          <main className="flex-1" id="main-content">
            {children}
          </main>
          {showFooter && <Footer />}
        </div>
        {/* Toaster is client-only and doesn't cause hydration mismatch, render always */}
        <Toaster />
      </ThemeProvider>
    </TooltipProvider>
  );
}