import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const button = (name) => page.getByRole("button", { name, exact: true });
const ready = async () => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
};
const settled = async () => {
    await page.waitForFunction(() => {
        const frame = document.querySelector(".zoom-frame");
        return !frame.dataset.target || frame.dataset.zoom === frame.dataset.target;
    });
    await ready();
};

try {
    await page.goto(process.env.RISO_URL || "http://localhost:4180");
    await page.locator("canvas[data-ready=true]").waitFor();
    const recipe = JSON.parse(await readFile(".verification/recipe.json", "utf8"));
    recipe.registration = Array.from({ length: 4 }, () => ({ x: 0, y: 0, rotation: 0 }));
    const textElement = recipe.elements.find((element) => element.form === "text");
    recipe.elements = [
        {
            ...textElement,
            id: "canvas-text",
            text: "RISO",
            size: 130,
            matrix: [1, 0, 0, 1, 200, 300],
        },
        {
            ...textElement,
            id: "canvas-shape",
            form: "block",
            text: "",
            size: 160,
            matrix: [1, 0, 0, 1, 500, 650],
        },
    ];
    await page.locator('input[accept=".json"]').setInputFiles({
        name: "canvas.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(recipe)),
    });
    await ready();
    const artboard = page.locator(".artboard");
    const width = (await artboard.boundingBox()).width;
    await button("Zoom in").click();
    await settled();
    assert(Math.abs((await artboard.boundingBox()).width - width * 1.25) < 1);
    await button("Zoom out").click();
    await settled();
    assert(Math.abs((await artboard.boundingBox()).width - width) < 1);
    for (let i = 0; i < 8; i++) await button("Zoom in").click();
    await settled();
    assert(await button("Zoom in").isDisabled());
    assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
    );
    const scrollable = await page
        .locator(".canvas-well")
        .evaluate((el) => el.scrollWidth > el.clientWidth && el.scrollHeight > el.clientHeight);
    assert(scrollable, "enlarged canvas can be scrolled on both axes");
    await button("Fit canvas").click();
    await settled();
    assert(Math.abs((await artboard.boundingBox()).width - width) < 1);

    // Text transactions
    const plate = page.locator("[data-element=canvas-text]");
    const textPixels = () =>
        page.locator(".print-engine canvas").evaluate((source) => {
            const copy = document.createElement("canvas");
            copy.width = 900;
            copy.height = 1080;
            const context = copy.getContext("2d");
            context.drawImage(source, 0, 0);
            const pixels = context.getImageData(200, 300, 500, 160).data;
            let count = 0;
            for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 30) count++;
            return count;
        });
    await plate.dblclick({ position: { x: 10, y: 25 } });
    const input = page.getByRole("textbox", { name: "Edit canvas text", exact: true });
    await input.waitFor();
    await input.fill("NEW TYPE");
    await input.press("ArrowLeft");
    assert.equal(await input.inputValue(), "NEW TYPE");
    await input.press("Enter");
    await ready();
    assert.equal(await plate.textContent(), "NEW TYPE");
    await page.keyboard.press("Control+z");
    await ready();
    assert.equal(await plate.textContent(), "RISO", "one undo restores the full text edit");
    await page.keyboard.press("Control+y");
    await ready();
    assert.equal(await plate.textContent(), "NEW TYPE");
    await page.keyboard.press("Control+z");
    await ready();
    await page.keyboard.press("Control+Shift+z");
    await ready();
    assert.equal(await plate.textContent(), "NEW TYPE");
    await plate.dblclick({ position: { x: 10, y: 25 } });
    await input.fill("CANCEL");
    await input.press("Escape");
    await ready();
    assert.equal(await plate.textContent(), "NEW TYPE", "Escape cancels text edits");
    assert.equal(
        await page.locator(".moveable-control.moveable-direction").count(),
        4,
        "cancelling restores transform controls",
    );
    await plate.dblclick({ position: { x: 10, y: 25 } });
    await input.fill("CLICK AWAY");
    await artboard.click({ position: { x: 10, y: 10 } });
    await ready();
    assert.equal(await input.count(), 0);
    assert.equal(await plate.textContent(), "CLICK AWAY", "clicking blank canvas commits the edit");
    assert((await textPixels()) > 1000, "committed text remains visible in the print");
    await page.locator(".element-list button").nth(1).click();
    await ready();
    assert.equal(
        await page.locator(".moveable-control.moveable-direction").count(),
        4,
        "shape frame appears after text blur",
    );
    await page.locator("[data-element=canvas-shape]").click();
    await ready();
    assert.equal(
        await page.locator(".moveable-control.moveable-direction").count(),
        4,
        "canvas picking works after text blur",
    );
    await plate.dblclick({ position: { x: 10, y: 25 } });
    await input.fill("SHAPE CLICK");
    await page.locator("[data-element=canvas-shape]").click();
    await ready();
    assert.equal(
        await plate.textContent(),
        "SHAPE CLICK",
        "clicking a shape commits text before selecting it",
    );
    assert.equal(await input.count(), 0);
    assert((await textPixels()) > 1000);
    assert.equal(await page.locator(".moveable-control.moveable-direction").count(), 4);

    // Frame alignment during zoom
    await page.evaluate(() => {
        window.frameSamples = [];
        let frames = 40;
        const sample = () => {
            const shape = document
                .querySelector("[data-element=canvas-shape]")
                .getBoundingClientRect();
            const corner = document
                .querySelector('.moveable-control[data-direction="nw"]')
                .getBoundingClientRect();
            window.frameSamples.push(
                Math.hypot(
                    corner.x + corner.width / 2 - shape.x,
                    corner.y + corner.height / 2 - shape.y,
                ),
            );
            if (--frames) requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
    });
    await button("Zoom in").click();
    await settled();
    await button("Zoom in").click();
    await settled();
    const samples = await page.evaluate(() => window.frameSamples);
    assert(
        Math.max(...samples) < 3,
        `frame stays aligned while zooming (${Math.max(...samples)}px)`,
    );
    await button("Fit canvas").click();
    await settled();

    // Wheel zoom and ordinary scrolling
    const well = page.locator(".canvas-well");
    const viewport = await well.boundingBox();
    const pointer = { x: viewport.x + viewport.width / 2, y: viewport.y + viewport.height / 2 };
    const paperBefore = await artboard.boundingBox();
    const paperPoint = {
        x: (pointer.x - paperBefore.x) / paperBefore.width,
        y: (pointer.y - paperBefore.y) / paperBefore.height,
    };
    await page.mouse.move(pointer.x, pointer.y);
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -400);
    await page.keyboard.up("Control");
    await settled();
    assert((await artboard.boundingBox()).width > width * 1.5, "Ctrl+wheel zooms the canvas");
    const paperAfter = await artboard.boundingBox();
    assert(Math.abs(paperAfter.x + paperPoint.x * paperAfter.width - pointer.x) < 2);
    assert(
        Math.abs(paperAfter.y + paperPoint.y * paperAfter.height - pointer.y) < 2,
        "wheel zoom preserves the point under the cursor",
    );
    const zoomedWidth = (await artboard.boundingBox()).width;
    const scrollBefore = await well.evaluate((el) => el.scrollTop);
    await page.mouse.wheel(0, 100);
    await settled();
    assert(
        (await well.evaluate((el) => el.scrollTop)) > scrollBefore,
        "plain wheel scrolls the zoomed canvas",
    );
    assert.equal(
        (await artboard.boundingBox()).width,
        zoomedWidth,
        "plain wheel leaves zoom unchanged",
    );
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, 100);
    await page.keyboard.up("Control");
    await settled();
    assert((await artboard.boundingBox()).width < zoomedWidth, "Ctrl+wheel zooms out");
    await button("Fit canvas").click();
    await settled();

    // Editing at zoom
    await button("Zoom in").click();
    await settled();
    await plate.dblclick({ position: { x: 10, y: 25 } });
    await input.fill("ZOOMED");
    await button("Zoom out").click();
    await settled();
    assert.equal(await plate.textContent(), "ZOOMED", "clicking elsewhere commits text");
    await artboard.focus();
    const before = await plate.getAttribute("style");
    await page.keyboard.press("ArrowRight");
    await ready();
    const after = await plate.getAttribute("style");
    assert.notEqual(after, before);
    await page.keyboard.press("Control+z");
    await ready();
    assert.equal(await plate.getAttribute("style"), before);
    await page.keyboard.press("Control+y");
    await ready();
    assert.equal(await plate.getAttribute("style"), after);

    // Responsive zoom
    for (const width of [320, 390, 768, 1024]) {
        await page.setViewportSize({ width, height: 844 });
        await ready();
        if (width < 768) {
            assert(!(await button("Zoom in").isVisible()), "zoom hidden on phone");
        } else {
            await button("Zoom in").click();
            await button("Fit canvas").click();
        }
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    assert.deepEqual(errors, []);
    console.log(
        "PASS: stable zoom frame, Ctrl+wheel zoom, normal scrolling, text blur pixels and selection, history shortcuts, phone layout and narrow zoom.",
    );
} finally {
    await browser.close();
}
