import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

let off = false;
try {
    const params = new URLSearchParams(location.search);
    // Tiles framed by anything but the live site
    off = params.has("embed") && !document.referrer.startsWith("https://www.yhigorrr.xyz/");
    // Own visits: ?posthog=off once per browser, ?posthog=on to undo
    const toggle = params.get("posthog");
    if (toggle === "off") localStorage.setItem("posthog", "off");
    if (toggle === "on") localStorage.removeItem("posthog");
    off ||= localStorage.getItem("posthog") === "off";
} catch {}

if (KEY && process.env.NEXT_PUBLIC_VERCEL_ENV === "production" && !off) {
    posthog.init(KEY, {
        api_host: "/ingest",
        ui_host: "https://eu.posthog.com",
        defaults: "2026-08-30",
        capture_exceptions: true,
        capture_performance: { web_vitals: true },
    });
}
