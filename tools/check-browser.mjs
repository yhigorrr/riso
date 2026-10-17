import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
await mkdir(".verification", { recursive: true });
const browser = await chromium.launch({
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
});
const origin = process.env.RISO_URL || "http://localhost:4180";
const ready = async () => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
};
const pixels = async () =>
    page.locator(".print-engine canvas").evaluate((c) => {
        const copy = document.createElement("canvas");
        copy.width = c.width;
        copy.height = c.height;
        const ctx = copy.getContext("2d");
        ctx.drawImage(c, 0, 0);
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        let ink = 0,
            hash = 0;
        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] > 50) ink++;
            hash =
                (hash + data[i] * ((i % 97) + 1) + data[i + 1] + data[i + 2] + data[i + 3]) %
                1000000007;
        }
        return { ink, hash, width: c.width, height: c.height };
    });
const button = (name) => page.getByRole("button", { name, exact: true });
async function exported(name) {
    const promise = page.waitForEvent("download");
    await button(name).click();
    return await promise;
}
try {
    await page.goto(origin);
    await page.locator(".print-engine canvas[data-ready=true]").waitFor();
    await ready();
    const initial = await pixels();
    assert(initial.ink > 10000);
    assert.equal(initial.width, 900);
    assert.equal(initial.height, 1080);
    const compositions = await page.locator(".print-presets button").count();
    assert.equal(compositions, 6);
    for (let i = 0; i < compositions; i++) {
        await page.locator(".print-presets button").nth(i).click();
        await ready();
        assert((await pixels()).ink > 10000, `composition ${i} is nonblank`);
    }
    await page.locator(".print-presets button").first().click();
    await ready();
    await button("Pull another print").click();
    await ready();
    assert.notEqual((await pixels()).hash, initial.hash);
    await button("Undo").click();
    await ready();
    assert.equal((await pixels()).hash, initial.hash);
    await button("Compare clean").click();
    await ready();
    assert.notEqual((await pixels()).hash, initial.hash);
    await button("Compare clean").click();
    for (const name of ["Fine", "Dry", "Screen"]) {
        await button(name).click();
        await ready();
        assert.notEqual((await pixels()).hash, initial.hash, `${name} affects image`);
    }
    await button("Soft").click();
    await button("Off register").click();
    await button("Orchid palette").click();
    await ready();
    assert.notEqual((await pixels()).hash, initial.hash);
    await page.getByLabel("Paper colour", { exact: true }).fill("#eee8d5");
    await ready();
    await button("Layers").click();
    await page.locator(".element-list button").first().click();
    await page.getByLabel("Text", { exact: true }).fill("RISO");
    await ready();
    await page.reload();
    await page.locator(".print-engine canvas[data-ready=true]").waitFor();
    await ready();
    assert.equal(await page.locator("[data-element=heading]").textContent(), "RISO");
    await (await exported("Save recipe")).saveAs(".verification/recipe.json");
    const recipe = JSON.parse(await readFile(".verification/recipe.json", "utf8"));
    assert.equal(recipe.version, 2);
    assert.equal(recipe.paper, "#eee8d5");
    assert.equal(recipe.model, "multiply");
    await (await exported("Export PNG")).saveAs(".verification/print.png");
    const png = await readFile(".verification/print.png");
    assert.equal(png.readUInt32BE(16), 900);
    assert.equal(png.readUInt32BE(20), 1080);
    assert(png.length > 10000);
    await page.getByRole("combobox", { name: "Export format" }).click();
    await page.getByRole("option", { name: "SVG", exact: true }).click();
    await (await exported("Export SVG")).saveAs(".verification/print.svg");
    const svg = await readFile(".verification/print.svg", "utf8");
    assert(svg.includes("<metadata>"));
    assert(svg.includes("data:image/png;base64"));
    await page.getByRole("combobox", { name: "Export format" }).click();
    await page.getByRole("option", { name: "Texture", exact: true }).click();
    const before = await pixels();
    await (await exported("Export Texture")).saveAs(".verification/texture.png");
    await ready();
    assert.equal((await pixels()).hash, before.hash, "texture export restores preview");
    await page.screenshot({
        path: ".verification/unified-desktop.png",
        fullPage: true,
    });
    for (const width of [320, 390, 768, 1920]) {
        await page.setViewportSize({ width, height: width === 1920 ? 1080 : 900 });
        await ready();
        assert(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            `fits ${width}`,
        );
        const p = await pixels();
        assert.equal(p.width, 900);
        assert(p.ink > 10000);
        if (width === 390)
            await page.screenshot({
                path: ".verification/unified-mobile.png",
                fullPage: true,
            });
    }
    for (const route of ["/type", "/overprint"]) {
        const response = await page.request.get(origin + route);
        assert.equal(response.status(), 200);
        assert.equal(new URL(response.url()).pathname, "/");
    }
    assert.deepEqual(errors, []);
    console.log(
        "PASS: six compositions, finishes, palettes, paper, undo, persistence, PNG/SVG/texture/recipe exports, redirects, 320-1920px layouts.",
    );
} finally {
    await browser.close();
}
