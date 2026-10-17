import Script from "next/script";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "riso / a little out of register",
    description:
        "An open risograph playground. Mix inks, move type and shapes, and pull a print. Made by YGB.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body>
                {children}
                <Script src="https://www.yhigorrr.xyz/play/embed.js" strategy="beforeInteractive" />
            </body>
        </html>
    );
}
