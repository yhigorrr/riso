import assert from "node:assert/strict";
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
    await page.waitForTimeout(300);
};
try {
    await page.goto(process.env.RISO_URL || "http://localhost:4180");
    await page.locator(".print-engine canvas[data-ready=true]").waitFor();
    await page.getByRole("button", { name: "Night shift", exact: true }).click();
    await ready();
    const plate = page.locator("[data-element=title]");
    const before = await plate.getAttribute("style");
    const point = await plate.evaluate((el) => {
        const p = new DOMPoint(el.offsetWidth * 0.5, el.offsetHeight * 0.35).matrixTransform(
            new DOMMatrix(el.style.transform),
        );
        const box = el.offsetParent.getBoundingClientRect();
        return {
            x: box.x + p.x,
            y: box.y + p.y,
            hit: document.elementFromPoint(box.x + p.x, box.y + p.y)?.getAttribute("data-element"),
        };
    });
    console.log("Drag start", point);
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
    await page.mouse.move(point.x + 65, point.y + 40, { steps: 12 });
    await page.mouse.up();
    await ready();
    const after = await plate.getAttribute("style");
    assert.notEqual(after, before, "canvas drag moves the element");
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await ready();
    assert.equal(await plate.getAttribute("style"), before, "undo restores canvas placement");
    await page.getByRole("button", { name: "Redo", exact: true }).click();
    await ready();
    assert.equal(await plate.getAttribute("style"), after, "redo restores drag");
    await page.locator(".artboard").focus();
    await page.keyboard.press("ArrowRight");
    await ready();
    assert.notEqual(
        await plate.getAttribute("style"),
        after,
        "keyboard nudges the selected element",
    );
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await ready();
    const corner = page.locator('.moveable-control[data-direction="se"]');
    const handle = await corner.boundingBox();
    assert(handle, "scale handle is visible");
    await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
    await page.mouse.down();
    await page.mouse.move(handle.x + 35, handle.y + 30, { steps: 8 });
    await page.mouse.up();
    await ready();
    assert.notEqual(await plate.getAttribute("style"), after, "corner handle scales artwork");
    await page.getByRole("button", { name: "Duplicate element", exact: true }).click();
    assert.equal(await page.locator(".element-list button").count(), 8);
    await page.getByRole("button", { name: "Delete element", exact: true }).click();
    assert.equal(await page.locator(".element-list button").count(), 7);
    await page.getByRole("button", { name: "Print", exact: true }).click();
    await page.getByRole("button", { name: "Colour play", exact: true }).click();
    await ready();
    assert.equal(await page.locator("[data-shape]").count(), 6);
    await page.getByRole("button", { name: "Font play", exact: true }).click();
    await ready();
    assert.equal(await page.locator("[data-element=word-a]").textContent(), "FORM");
    await page.locator('input[type=file][accept=".json"]').setInputFiles({
        name: "bad.json",
        mimeType: "application/json",
        buffer: Buffer.from('{"kind":"broken"}'),
    });
    await page.getByRole("status").filter({ hasText: "Choose a riso recipe." }).waitFor();
    assert.equal(
        await page.locator("[data-element=word-a]").textContent(),
        "FORM",
        "bad import leaves artwork untouched",
    );
    await page
        .locator('input[type=file][accept=".json"]')
        .setInputFiles(".verification/recipe.json");
    await ready();
    assert.equal(
        await page.locator("[data-element=heading]").textContent(),
        "RISO",
        "valid import restores text",
    );
    for (const width of [320, 768, 1920]) {
        await page.setViewportSize({ width, height: width === 1920 ? 1080 : 900 });
        await ready();
        assert(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            `layout fits ${width}`,
        );
    }
    assert.deepEqual(errors, []);
    console.log(
        "PASS: canvas drag, undo/redo, duplicate/delete, shapes, type, invalid/valid imports, 320/768/1920px layouts",
    );
} finally {
    await browser.close();
}
