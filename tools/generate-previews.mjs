import { chromium } from "@playwright/test";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";

// Thumbnail size, twice the largest display width
const WIDTH = 240;
const HEIGHT = 288;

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
    // loading splash covers the artboard until it leaves
    await page
        .locator("[role=status]", {
            hasText: /Warming up the press|Setting the type|Inking the drums|Ready to print/,
        })
        .waitFor({ state: "detached", timeout: 15000 });
    for (const file of await readdir("public/previews")) await rm(`public/previews/${file}`);
    const count = await page.locator(".print-presets button").count();
    for (let i = 0; i < count; i++) {
        await page.locator(".print-presets button").nth(i).click();
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(800);
        const png = await page.locator(".artboard").screenshot();
        const webp = await page.evaluate(
            async ({ data, width, height }) => {
                const image = new Image();
                image.src = `data:image/png;base64,${data}`;
                await image.decode();
                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const context = canvas.getContext("2d");
                context.imageSmoothingQuality = "high";
                context.drawImage(image, 0, 0, width, height);
                return canvas.toDataURL("image/webp", 0.82).split(",")[1];
            },
            { data: png.toString("base64"), width: WIDTH, height: HEIGHT },
        );
        await writeFile(`public/previews/${i}.webp`, Buffer.from(webp, "base64"));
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
