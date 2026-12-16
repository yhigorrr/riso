import type { NextConfig } from "next";

const config: NextConfig = {
    devIndicators: false,
    transpilePackages: ["riso-ink"],
    allowedDevOrigins: ["100.81.241.73"],
    // Tailwind
    turbopack: {
        rules: {
            "*.css": { loaders: ["@tailwindcss/turbopack"] },
        },
    },
    // PostHog proxy
    async rewrites() {
        return [
            {
                source: "/ingest/static/:path*",
                destination: "https://eu-assets.i.posthog.com/static/:path*",
            },
            { source: "/ingest/:path*", destination: "https://eu.i.posthog.com/:path*" },
        ];
    },
    skipTrailingSlashRedirect: true,
};
export default config;
