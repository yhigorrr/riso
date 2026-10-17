import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
await mkdir("public/previews", { recursive: true });
await mkdir(".verification", { recursive: true });
const browser = await chromium.launch({
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
    const page = await browser.newPage({
        viewport: { width: 1440, height: 1000 },
    });
    page.on("pageerror", (e) => console.error(e.message));
    page.on("console", (msg) => {
        if (msg.type() === "error") console.error(msg.text());
    });
    await page.goto(process.env.RISO_URL || "http://localhost:4180");
    await page.locator(".print-engine canvas[data-ready=true]").waitFor();
    const count = await page.locator(".print-presets button").count();
    for (let i = 0; i < count; i++) {
        await page.locator(".print-presets button").nth(i).click();
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(800);
        await page.locator(".artboard").screenshot({ path: `public/previews/${i}.png` });
        console.log("preview", i);
    }
    await page.locator(".print-presets button").first().click();
    await page.waitForTimeout(500);
    await page.screenshot({
        path: ".verification/unified-desktop.png",
        fullPage: true,
    });
} finally {
    await browser.close();
}
