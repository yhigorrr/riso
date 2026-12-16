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
const button = (name) => page.getByRole("button", { name, exact: true });
const preset = (id) => page.getByTestId(`composition-${id}`);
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
async function exported(name) {
    const download = page.waitForEvent("download");
    await button(name).click();
    return await download;
}

try {
    await page.goto(process.env.RISO_URL || "http://localhost:3000");
    await page.locator(".print-engine canvas[data-ready=true]").waitFor();
    await ready();

    // Presets
    const initial = await pixels();
    assert(initial.width >= 900 && initial.width % 225 === 0, `prints at ${initial.width}px`);
    assert.equal(initial.height * 900, initial.width * 1080);
    for (const id of ["shapes", "atlas", "fonts", "night"]) {
        await preset(id).click();
        await ready();
        assert((await pixels()).ink > 10000, `${id} is nonblank`);
    }
    await preset("shapes").click();
    await ready();
    assert.equal((await pixels()).hash, initial.hash, "presets reset to their artwork");

    // Finishes
    await button("Fine tune").click();
    await button("Screen").click();
    await ready();
    assert.notEqual((await pixels()).hash, initial.hash, "finish changes the print");
    await button("Soft").click();

    // Canvas editing
    await preset("night").click();
    await ready();
    const plate = page.locator("[data-element=title]");
    const placed = await plate.getAttribute("style");
    const grab = await plate.evaluate((el) => {
        const p = new DOMPoint(el.offsetWidth * 0.5, el.offsetHeight * 0.35).matrixTransform(
            new DOMMatrix(el.style.transform),
        );
        const box = el.offsetParent.getBoundingClientRect();
        return { x: box.x + p.x, y: box.y + p.y };
    });
    await page.mouse.move(grab.x, grab.y);
    await page.mouse.down();
    await page.mouse.move(grab.x + 65, grab.y + 40, { steps: 12 });
    await page.mouse.up();
    await ready();
    const dragged = await plate.getAttribute("style");
    assert.notEqual(dragged, placed, "drag moves the element");
    await button("Undo").click();
    await ready();
    assert.equal(await plate.getAttribute("style"), placed, "undo restores placement");
    await button("Redo").click();
    await ready();
    assert.equal(await plate.getAttribute("style"), dragged, "redo restores the drag");
    const corner = await page.locator('.moveable-control[data-direction="se"]').boundingBox();
    await page.mouse.move(corner.x + corner.width / 2, corner.y + corner.height / 2);
    await page.mouse.down();
    await page.mouse.move(corner.x + 35, corner.y + 30, { steps: 8 });
    await page.mouse.up();
    await ready();
    assert.notEqual(await plate.getAttribute("style"), dragged, "corner handle scales");

    // Layers
    await button("Duplicate element").click();
    assert.equal(await page.locator(".element-list button").count(), 8);
    await button("Delete element").click();
    assert.equal(await page.locator(".element-list button").count(), 7);
    await button("Layers").click();
    await page.locator(".element-list button").first().click();
    await page.getByLabel("Text", { exact: true }).fill("RISO");
    await ready();

    // Persistence
    await page.reload();
    await page.locator(".print-engine canvas[data-ready=true]").waitFor();
    await ready();
    assert.equal(await page.locator("[data-element=heading]").textContent(), "RISO");

    // Exports
    await (await exported("Save recipe")).saveAs(".verification/recipe.json");
    const recipe = JSON.parse(await readFile(".verification/recipe.json", "utf8"));
    assert.equal(recipe.version, 2);
    assert.equal(recipe.title, "night");
    await (await exported("Export PNG")).saveAs(".verification/print.png");
    const png = await readFile(".verification/print.png");
    assert.equal(png.readUInt32BE(16), 900);
    assert.equal(png.readUInt32BE(20), 1080);
    await page.getByRole("combobox", { name: "Export format" }).click();
    await page.getByRole("option", { name: "SVG", exact: true }).click();
    await (await exported("Export SVG")).saveAs(".verification/print.svg");
    const svg = await readFile(".verification/print.svg", "utf8");
    assert(svg.includes("<metadata>") && svg.includes("data:image/png;base64"));

    // Imports
    await button("Print").click();
    await preset("fonts").click();
    await ready();
    const recipeInput = page.locator('input[type=file][accept=".json"]');
    await recipeInput.setInputFiles({
        name: "bad.json",
        mimeType: "application/json",
        buffer: Buffer.from('{"kind":"broken"}'),
    });
    await page
        .locator("[data-sonner-toast]")
        .filter({ hasText: "Choose a riso recipe." })
        .waitFor();
    assert.equal(await page.locator("[data-element=word-a]").textContent(), "FORM");
    await recipeInput.setInputFiles(".verification/recipe.json");
    await ready();
    assert.equal(await page.locator("[data-element=heading]").textContent(), "RISO");

    // Layouts
    for (const [width, height] of [
        [390, 844],
        [1920, 1080],
    ]) {
        await page.setViewportSize({ width, height });
        await ready();
        assert(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            `fits ${width}px`,
        );
        assert((await pixels()).ink > 10000, `prints at ${width}px`);
    }
    assert.deepEqual(errors, []);
    console.log("PASS: presets, finishes, canvas editing, layers, persistence, exports, imports.");
} finally {
    await browser.close();
}
