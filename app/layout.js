import { Philosopher, Jost, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/navbar/Navbar";
import { ThemeProvider } from "@/providers/themeProvider";
import { Toaster } from "@/components/ui/sonner";
import DynamicHeight from "@/components/ui/DynamicHeight";
import { Analytics } from "@vercel/analytics/react";

// Display face: headings, names, big figures. Only Bold is used by the design.
const philosopher = Philosopher({
  subsets: ["latin"],
  weight: "700",
  style: ["normal", "italic"],
  variable: "--font-philosopher",
  display: "swap",
});

// Interface and body face. Variable font, so 300 / 400 / 500 cost one file.
const jost = Jost({
  subsets: ["latin"],
  variable: "--font-jost",
  display: "swap",
});

// Code only (editors, JSON, snapshots).
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_BASE_URL || "https://angstrom.vercel.app",
  ),
  title: "Angstrom: Developer Portfolio, Resume & Tools",
  description:
    "Build a developer portfolio and resume, compare code, make code snapshots, slice JSON and write Markdown, all in one place.",
  icons: { icon: "/logo.svg" },
  keywords: [
    "Angstrom",
    "developer portfolio",
    "developer resume builder",
    "code snapshot",
    "code differ",
    "JSON slicer",
    "markdown editor",
    "github profile builder",
  ],
  // The preview image is app/opengraph-image.jpg. Profiles make their own.
  openGraph: { type: "website", siteName: "Angstrom" },
  twitter: { card: "summary_large_image" },
  robots: "index, follow",
  authors: [{ name: "Ujjwal" }],
  publisher: "Ujjwal",
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f2e6" },
    { media: "(prefers-color-scheme: dark)", color: "#14120f" },
  ],
};

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: next-themes sets the class on <html> client-side.
    // data-scroll-behavior: the CSS sets smooth scrolling; Next's router needs
    // to be told that is intentional.
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${philosopher.variable} ${jost.variable} ${geistMono.variable}`}
    >
      <body>
        <DynamicHeight />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Navbar />
          {/* Kept for the pages not redesigned yet. Step 3 replaces this
              wrapper with proper layouts and removes the -m-10 hacks. */}
          <div className="p-10 pt-24">{children}</div>
          <Analytics />
          <Toaster closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
