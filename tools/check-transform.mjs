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
    await page.waitForTimeout(350);
};
try {
    await page.goto(process.env.RISO_URL || "http://localhost:4180");
    await page.locator(".print-engine canvas[data-ready=true]").waitFor();
    await ready();
    const recipe = JSON.parse(await readFile(".verification/recipe.json", "utf8"));
    recipe.registration = Array.from({ length: 4 }, () => ({
        x: 0,
        y: 0,
        rotation: 0,
    }));
    const e = (id, form, ink, x, y, size) => ({
        ...recipe.elements[0],
        id,
        form,
        ink,
        text: "",
        size,
        weight: 900,
        coverage: 100,
        matrix: [1, 0, 0, 1, x, y],
    });
    async function load(elements) {
        await page.locator('input[accept=".json"]').setInputFiles({
            name: "picking.json",
            mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify({ ...recipe, elements })),
        });
        await ready();
    }
    async function click(x, y) {
        const b = await page.locator(".artboard").boundingBox();
        await page.mouse.click(b.x + (x * b.width) / 900, b.y + (y * b.width) / 900);
        await ready();
    }
    const chosen = () => page.locator(".element-list button[aria-pressed=true]").textContent();
    await load([e("under", "circle", 0, 200, 200, 250), e("over", "circle", 1, 250, 200, 250)]);
    await click(350, 300);
    assert((await chosen()).endsWith("B"), "top ink selected");
    await click(350, 300);
    assert((await chosen()).endsWith("A"), "repeated click cycles to underlying ink");
    const styles = await page
        .locator(".moveable-control.moveable-direction")
        .first()
        .evaluate((el) => {
            const s = getComputedStyle(el);
            return {
                width: s.width,
                backgroundSize: s.backgroundSize,
                mask: s.maskImage,
                filter: s.filter,
                border: s.borderWidth,
            };
        });
    assert.equal(styles.width, "16px");
    assert.equal(styles.backgroundSize, "10px 10px");
    assert.equal(styles.border, "0px");
    assert(styles.mask.includes("radial-gradient"));
    assert(styles.filter.includes("url("));
    assert.equal(await page.locator(".moveable-control.moveable-direction").count(), 4);
    assert.equal(await page.locator(".moveable-around-control").count(), 4);
    assert.equal(await page.locator(".riso-transform-badge").textContent(), "A");
    assert.equal(await page.locator(".moveable-rotation").count(), 0);
    await page.screenshot({
        path: ".verification/transform-desktop.png",
        fullPage: true,
    });
    // Scaling corners stretch freely. Shift constrains, Ctrl restores the intrinsic ratio.
    async function scale(keys = []) {
        for (const key of keys) await page.keyboard.down(key);
        const b = await page.locator('.moveable-control[data-direction="se"]').boundingBox();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
        await page.mouse.down();
        await page.mouse.move(b.x + 65, b.y + 25, { steps: 8 });
        await page.mouse.up();
        for (const key of keys) await page.keyboard.up(key);
        await ready();
        return page.locator("[data-element=under]").evaluate((el) => {
            const m = new DOMMatrix(el.style.transform);
            return Math.hypot(m.a, m.b) / Math.hypot(m.c, m.d);
        });
    }
    assert(Math.abs((await scale()) - 1) > 0.08, "free corner scaling changes aspect ratio");
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await ready();
    assert(Math.abs((await scale(["Shift"])) - 1) < 0.01, "Shift preserves ratio");
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await ready();
    await scale();
    assert(Math.abs((await scale(["Control"])) - 1) < 0.01, "Ctrl restores intrinsic ratio");
    const rotate = await page
        .locator('.moveable-around-control[data-direction="ne"]')
        .boundingBox();
    const before = await page.locator("[data-element=under]").getAttribute("style");
    await page.mouse.move(rotate.x + rotate.width - 3, rotate.y + 3);
    await page.mouse.down();
    await page.mouse.move(rotate.x + rotate.width + 35, rotate.y + 65, {
        steps: 10,
    });
    await page.mouse.up();
    await ready();
    assert.notEqual(
        await page.locator("[data-element=under]").getAttribute("style"),
        before,
        "outside corner rotates",
    );
    await load([e("ring", "ring", 1, 200, 200, 300), e("inside", "block", 0, 325, 325, 50)]);
    await click(350, 350);
    assert((await chosen()).startsWith("Block"), "ring hole selects ink underneath");
    // Stay outside the selected block's deliberately generous rotation targets.
    await click(350, 280);
    assert.equal(
        await page.locator(".element-list button[aria-pressed=true]").count(),
        0,
        "empty part of ring hole clears selection",
    );
    await click(215, 350);
    assert((await chosen()).startsWith("Ring"), "ring edge selects ring");
    await page.setViewportSize({ width: 390, height: 844 });
    await ready();
    await page.screenshot({
        path: ".verification/transform-mobile.png",
        fullPage: true,
    });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log(
        "PASS: textured frame, punched corners, badge, corner rotation, modifier scaling, overlap cycling, ink-aware holes, mobile layout.",
    );
} finally {
    await browser.close();
}
