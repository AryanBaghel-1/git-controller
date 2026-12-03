import type { Metadata } from "next";
import localFont from "next/font/local";
import Navbar from "../components/layout/navbar";
import Sidebar from "../components/layout/sidebar";
import "./globals.css";

const geistSans = localFont({
    src: "./fonts/GeistVF.woff",
    variable: "--font-geist-sans",
});

const geistMono = localFont({
    src: "./fonts/GeistMonoVF.woff",
    variable: "--font-geist-mono",
});

export const metadata: Metadata = {
    title: "RepoPilot — AI Git Assistant",
    description: "Manage, monitor, and automate your Git repositories with an intelligent AI-powered dashboard.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body
                className={`${geistSans.variable} ${geistMono.variable} font-[family-name:var(--font-geist-sans)] antialiased`}
            >
                {/* App Shell */}
                <div className="flex h-[100svh] flex-col overflow-hidden">
                    {/* Top Navbar — full width */}
                    <Navbar />

                    {/* Body — sidebar + content */}
                    <div className="flex min-h-0 flex-1 flex-col-reverse overflow-hidden md:flex-row">
                        <Sidebar />

                        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-zinc-950 px-4 py-5 pb-6 sm:p-6 lg:p-8">
                            {children}
                        </main>
                    </div>
                </div>
            </body>
        </html>
    );
}
