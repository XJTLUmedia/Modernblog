import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ModernBlog · Embeddable article quizzes",
  description: "Create quizzes with source passages and spaced review for your own blog or documentation.",
  keywords: ["Markdown", "active recall", "web components", "documentation", "spaced repetition"],
  icons: {
    icon: "/learn/mark.svg",
  },
  openGraph: {
    title: "ModernBlog · Embeddable article quizzes",
    description: "Add source-linked questions to your articles.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Modern Blog",
    description: "Embeddable article quizzes",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
