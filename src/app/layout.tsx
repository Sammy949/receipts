import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"

import { Analytics } from "@/components/analytics"
import { SiteFooter } from "@/components/site-footer"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

import "./globals.css"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Receipts", template: "%s · Receipts" },
  description: "Your GitHub year, printed as a receipt. Plain enough for the people in your life who don't code.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <TooltipProvider>
          {children}
          <SiteFooter />
        </TooltipProvider>
        <Toaster position="bottom-center" theme="dark" />
        <Analytics />
      </body>
    </html>
  )
}
