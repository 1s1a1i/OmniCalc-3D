import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/providers/AppProvider";
import { DashboardShell } from "@/components/layout/DashboardShell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "OmniCalc 3D – Universal Computational Platform",
  description: "One Platform. Every Calculation. Scientific, matrix, calculus, statistics, programming, and 3D computational workbench.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`} data-theme="dark" data-accent="purple">
      <body className="font-sans antialiased">
        <AppProvider>
          <DashboardShell>{children}</DashboardShell>
        </AppProvider>
      </body>
    </html>
  );
}
