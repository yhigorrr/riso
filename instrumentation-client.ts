import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

if (KEY && process.env.NEXT_PUBLIC_VERCEL_ENV === "production") {
    posthog.init(KEY, {
        api_host: "/ingest",
        ui_host: "https://eu.posthog.com",
        defaults: "2026-08-30",
        cookieless_mode: "always",
        capture_exceptions: true,
        capture_performance: { web_vitals: true },
    });
}
