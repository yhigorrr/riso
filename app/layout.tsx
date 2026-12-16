import Script from "next/script";
import type { Metadata } from "next";
import { TouchVisualiser } from "@/components/shared/touch-visualiser";
import "./globals.css";

export const metadata: Metadata = {
    title: "riso · yhigor",
    description:
        "An open risograph playground. Mix inks, move type and shapes, and pull a print. Made by YGB.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body>
                <link
                    rel="preload"
                    href="/fonts/zarathustra.woff2"
                    as="font"
                    type="font/woff2"
                    crossOrigin=""
                />
                {children}
                <TouchVisualiser />
                <Script src="https://www.yhigorrr.xyz/play/embed.js" strategy="beforeInteractive" />
            </body>
        </html>
    );
}
