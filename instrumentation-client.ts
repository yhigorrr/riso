import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

// Own visits: ?posthog=off once per browser, ?posthog=on to undo
let off = false;
try {
    const toggle = new URLSearchParams(location.search).get("posthog");
    if (toggle === "off") localStorage.setItem("posthog", "off");
    if (toggle === "on") localStorage.removeItem("posthog");
    off = localStorage.getItem("posthog") === "off";
} catch {}

if (KEY && process.env.NEXT_PUBLIC_VERCEL_ENV === "production" && !off) {
    posthog.init(KEY, {
        api_host: "/ingest",
        ui_host: "https://eu.posthog.com",
        defaults: "2026-08-30",
        cookieless_mode: "always",
        capture_exceptions: true,
        capture_performance: { web_vitals: true },
    });
}
