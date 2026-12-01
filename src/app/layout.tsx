import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/components/my-ui/theme";
import { ThemeScript } from "@/components/my-ui/theme-script";
import { TooltipProvider } from "@/components/my-ui/tooltip";
import { ToastProvider } from "@/components/my-ui/toast";
import "./globals.css";

// Polices chargées par le NAVIGATEUR (pas au moment du build) : `npm run build` ne dépend donc
// d'aucun accès à Google. Si Google Fonts est bloqué, des polices système de secours s'affichent.
const FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Allison&family=Cinzel:wght@400;600&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Great+Vibes&family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@400;500;600&display=swap";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "Votre Invitation",
  applicationName: "Votre Invitation",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  description: "Plateforme de gestion des invitations de mariage",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0f17" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={FONTS_URL} />
        <ThemeScript defaultTheme="light" />
      </head>
      <body className="bg-page font-sans text-ink">
        <ThemeProvider defaultTheme="light" defaultAccent="#b45309">
          <ToastProvider>
            <TooltipProvider>{children}</TooltipProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
