import type { NextConfig } from "next";
import { withKit } from "ygb-kit/next";

const config: NextConfig = {
    devIndicators: false,
    allowedDevOrigins: ["100.81.241.73"],
    // PostHog proxy
    async rewrites() {
        return [
            { source: "/ingest/static/:path*", destination: "https://eu-assets.i.posthog.com/static/:path*" },
            { source: "/ingest/:path*", destination: "https://eu.i.posthog.com/:path*" },
        ];
    },
    skipTrailingSlashRedirect: true,
};
export default withKit(config);
