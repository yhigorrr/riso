import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

// Own visits
const mine = /(^|; )me=1/.test(document.cookie);

// Tiles framed by anything but the live site
const framed =
    new URLSearchParams(location.search).has("embed") &&
    !document.referrer.startsWith("https://www.yhigorrr.xyz/");

if (
    KEY &&
    process.env.NEXT_PUBLIC_VERCEL_ENV === "production" &&
    !location.hostname.endsWith(".vercel.app") &&
    !mine &&
    !framed
) {
    posthog.init(KEY, {
        api_host: "/ingest",
        ui_host: "https://eu.posthog.com",
        defaults: "2026-08-30",
        capture_exceptions: true,
        capture_performance: { web_vitals: true },
    });
}
