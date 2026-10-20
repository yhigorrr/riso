import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
const browser = await chromium.launch({
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const ready = async () => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
};
const corners = () =>
    page.locator("[data-element=anchor]").evaluate((el) => {
        const m = new DOMMatrix(el.style.transform);
        const style = getComputedStyle(el);
        const width = parseFloat(style.width),
            height = parseFloat(style.height);
        return [
            [0, 0],
            [width, 0],
            [0, height],
            [width, height],
        ].map(([x, y]) => {
            const p = new DOMPoint(x, y).matrixTransform(m);
            return { x: p.x, y: p.y };
        });
    });
const close = (a, b, message, tolerance = 2) =>
    assert(
        Math.hypot(a.x - b.x, a.y - b.y) < tolerance,
        `${message}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`,
    );
try {
    await page.goto(process.env.RISO_URL || "http://localhost:4180");
    await page.locator(".print-engine canvas[data-ready=true]").waitFor();
    await ready();
    const base = JSON.parse(await readFile(".verification/recipe.json", "utf8"));
    base.registration = Array.from({ length: 4 }, () => ({
        x: 0,
        y: 0,
        rotation: 0,
    }));
    async function load(angle, form = "block") {
        const a = (angle * Math.PI) / 180;
        const element = {
            ...base.elements[0],
            id: "anchor",
            form,
            text: form === "text" ? "RISO" : "",
            size: 280,
            ink: 0,
            matrix: [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 260, 280],
        };
        await page.locator('input[accept=".json"]').setInputFiles({
            name: "anchors.json",
            mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify({ ...base, elements: [element] })),
        });
        await ready();
        await page.getByRole("button", { name: "Layers", exact: true }).click();
        await page.locator(".element-list button").first().click();
        await ready();
    }
    for (const angle of [0, 23])
        for (const [corner, index, opposite, dx, dy] of [
            ["nw", 0, 3, -35, -25],
            ["ne", 1, 2, 35, -25],
            ["sw", 2, 1, -35, 25],
            ["se", 3, 0, 35, 25],
        ]) {
            await load(angle);
            const before = await corners();
            const h = await page
                .locator(`.moveable-control[data-direction="${corner}"]`)
                .boundingBox();
            const x = h.x + h.width / 2,
                y = h.y + h.height / 2;
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x + dx, y + dy, { steps: 12 });
            await page.waitForTimeout(80);
            const during = await corners();
            close(
                during[opposite],
                before[opposite],
                `${angle}deg ${corner}: opposite anchor holds`,
            );
            close(
                during[index],
                { x: before[index].x + dx, y: before[index].y + dy },
                `${angle}deg ${corner}: handle tracks cursor`,
            );
            await page.mouse.up();
            await ready();
            const after = await corners();
            after.forEach((p, i) => close(p, during[i], `${corner}: no release jump`));
            await page.getByRole("button", { name: "Undo", exact: true }).click();
            await ready();
            (await corners()).forEach((p, i) =>
                close(p, before[i], `${corner}: undo restores geometry`),
            );
            console.log("PASS anchor", angle, corner);
        }
    await load(23);
    const before = await corners();
    const centre = (points) => ({
        x: (points[0].x + points[3].x) / 2,
        y: (points[0].y + points[3].y) / 2,
    });
    const point = await page
        .locator('.moveable-around-control[data-direction="ne"]')
        .evaluate((el) => {
            const b = el.getBoundingClientRect();
            const m = new DOMMatrix(getComputedStyle(el).transform);
            return {
                x: b.x + b.width / 2 + 14 * m.a - 14 * m.c,
                y: b.y + b.height / 2 + 14 * m.b - 14 * m.d,
            };
        });
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
    await page.mouse.move(point.x + 35, point.y + 65, { steps: 12 });
    await page.mouse.up();
    await ready();
    const after = await corners();
    close(centre(after), centre(before), "rotation keeps centre fixed");
    assert(
        Math.hypot(after[0].x - before[0].x, after[0].y - before[0].y) > 5,
        "rotation actually moves corners",
    );
    for (const form of ["block", "text"]) {
        await load(23, form);
        const pivot = centre(await corners());
        const marker = await page.locator(".riso-transform-center").boundingBox();
        const board = await page.locator(".artboard").boundingBox();
        close(
            { x: marker.x + marker.width / 2 - board.x, y: marker.y + marker.height / 2 - board.y },
            pivot,
            `${form}: cross marks centre`,
        );
        for (const [label, value, axis] of [
            ["Width (X)", 360, 0],
            ["Height (Y)", 140, 1],
            ["Width (X)", 20000, 0],
            ["Width (X)", 140, 0],
        ]) {
            const beforeDimensions = await page.locator("[data-element=anchor]").evaluate((el) => {
                const m = new DOMMatrix(el.style.transform);
                const factor = el.closest(".artboard").getBoundingClientRect().width / 900;
                const style = getComputedStyle(el);
                return [
                    (parseFloat(style.width) * Math.hypot(m.a, m.b)) / factor,
                    (parseFloat(style.height) * Math.hypot(m.c, m.d)) / factor,
                ];
            });
            const input = page.getByRole("textbox", { name: label, exact: true });
            assert.equal(await input.getAttribute("max"), null);
            await input.fill(String(value));
            await input.press("Enter");
            await ready();
            const afterDimensions = await page.locator("[data-element=anchor]").evaluate((el) => {
                const m = new DOMMatrix(el.style.transform);
                const factor = el.closest(".artboard").getBoundingClientRect().width / 900;
                const style = getComputedStyle(el);
                return [
                    (parseFloat(style.width) * Math.hypot(m.a, m.b)) / factor,
                    (parseFloat(style.height) * Math.hypot(m.c, m.d)) / factor,
                ];
            });
            assert(
                Math.abs(afterDimensions[axis] - value) < 0.1,
                `${form}: typed dimension applies`,
            );
            assert(
                Math.abs(afterDimensions[1 - axis] - beforeDimensions[1 - axis]) < 0.1,
                `${form}: other dimension stays fixed`,
            );
            close(centre(await corners()), pivot, `${form}: typed dimension holds centre`);
        }
        for (const rotation of [90, -35, 0]) {
            await page.getByLabel("Rotation", { exact: true }).fill(String(rotation));
            await ready();
            close(centre(await corners()), pivot, `${form}: rotation slider holds centre`);
        }
    }
    console.log(
        "PASS: corner anchors, rotation, centre cross, and independent centred dimensions for shapes and text.",
    );
} finally {
    await browser.close();
}
