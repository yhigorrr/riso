import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
const browser = await chromium.launch({
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const ready = async () => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
};
try {
    await page.goto(process.env.RISO_URL || "http://localhost:4180");
    await page.locator(".print-engine canvas[data-ready=true]").waitFor();
    await page.getByRole("button", { name: "Off register", exact: true }).click();
    await ready();
    await page.getByRole("button", { name: "Layers", exact: true }).click();
    await page.locator(".element-list button").first().click();
    await page
        .locator('input[accept=".woff,.woff2,.ttf,.otf"]')
        .setInputFiles("public/fonts/outfit.woff2");
    await page.getByRole("status").filter({ hasText: "Font added." }).waitFor();
    await ready();
    let font = await page.getByRole("combobox", { name: "Typeface" }).getAttribute("data-value");
    assert(font.startsWith("custom-"));
    await page.reload();
    await page.locator(".print-engine canvas[data-ready=true]").waitFor();
    await ready();
    assert(
        await page.evaluate(
            (id) => [...document.fonts].some((f) => f.family === id && f.status === "loaded"),
            font,
        ),
        "uploaded font restores from draft",
    );
    await page.getByRole("button", { name: "Preview ink A", exact: true }).click();
    assert.equal(await page.locator('[data-ink="1"]').count(), 0);
    await page.getByRole("button", { name: "All inks", exact: true }).click();
    assert((await page.locator('[data-ink="1"]').count()) > 0);
    await page.getByRole("combobox", { name: "Export format" }).click();
    await page.getByRole("option", { name: "Texture", exact: true }).click();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export Texture", exact: true }).click();
    await (await download).saveAs(".verification/surface.png");
    const data =
        "data:image/png;base64," + (await readFile(".verification/surface.png")).toString("base64");
    const alpha = await page.evaluate(async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        const c = document.createElement("canvas");
        c.width = image.width;
        c.height = image.height;
        const ctx = c.getContext("2d");
        ctx.drawImage(image, 0, 0);
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        const values = new Set();
        for (let i = 3; i < d.length; i += 4) values.add(d[i]);
        return {
            min: Math.min(...values),
            max: Math.max(...values),
            levels: values.size,
        };
    }, data);
    assert(alpha.min < alpha.max && alpha.levels > 20, "texture export contains varying alpha");
    assert.deepEqual(errors, []);
    console.log(
        "PASS: uploaded font survives reload, ink isolation, and reusable texture alpha.",
        alpha,
    );
} finally {
    await browser.close();
}
