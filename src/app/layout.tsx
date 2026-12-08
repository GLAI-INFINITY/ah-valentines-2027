import type { Metadata, Viewport } from "next";
import { Playfair_Display, DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["400", "500", "600", "700", "800", "900"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["100", "200", "300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "AH Valentine's 2027",
    template: "%s | AH Valentine's 2027",
  },
  description:
    "Some connections begin with a mystery. Meet someone new this Valentine's. Connect anonymously, discover a connection, and reveal only when you're both ready.",
  keywords: [
    "valentines",
    "dating",
    "anonymous",
    "matching",
    "AH Valentine's 2027",
    "anonymous dating",
    "secret admirer",
  ],
  authors: [{ name: "AH" }],
  creator: "AH",
  publisher: "AH",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://valentines.ah.events",
    siteName: "AH Valentine's 2027",
    title: "AH Valentine's 2027",
    description:
      "Some connections begin with a mystery. Meet someone new this Valentine's. Connect anonymously, discover a connection, and reveal only when you're both ready.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "AH Valentine's 2027 - Anonymous Matching Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AH Valentine's 2027",
    description:
      "Some connections begin with a mystery. Meet someone new this Valentine's. Connect anonymously, discover a connection, and reveal only when you're both ready.",
    images: ["/og-image.png"],
    creator: "@ahvalentines",
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon-16x16.png",
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fefefe" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0a09" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfairDisplay.variable} ${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-full flex flex-col bg-bg-primary text-fg-primary">
        {children}
      </body>
    </html>
  );
}