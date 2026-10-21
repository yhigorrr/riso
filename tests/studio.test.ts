import assert from "node:assert/strict";
import { test } from "node:test";
import { compositions, makeRecipe, parseStudio } from "../lib/studio";
import { buildPalette } from "../lib/riso/mix";

test("every composition survives a recipe round trip", () => {
    for (const name of Object.keys(compositions) as (keyof typeof compositions)[]) {
        const recipe = makeRecipe(name);
        assert.deepEqual(parseStudio(JSON.parse(JSON.stringify(recipe))), recipe);
    }
});
test("four-ink starting points and spike coverage atlas", () => {
    assert.equal(Object.keys(compositions).length, 4);
    for (const name of ["shapes", "atlas"] as const)
        assert.equal(new Set(makeRecipe(name).elements.map((e) => e.ink)).size, 4);
    const atlas = makeRecipe("atlas");
    assert(atlas.elements.every((e) => e.form === "circle"));
    const cells = new Map<string, number>();
    for (const e of atlas.elements) {
        const cell = e.id.split("-").slice(1, 3).join("-");
        cells.set(cell, (cells.get(cell) ?? 0) | (1 << e.ink));
    }
    assert.equal(cells.size, 9);
    assert([...cells.values()].every((mask) => mask === 15));
    assert.equal(makeRecipe("shapes").elements.length, 6);
});
test("reject corrupt and singular imported geometry", () => {
    const recipe = makeRecipe();
    for (const invalid of [
        { ...recipe, seed: Infinity },
        { ...recipe, inks: ["red"] },
        { ...recipe, elements: [] },
        { ...recipe, elements: [recipe.elements[0], recipe.elements[0]] },
        {
            ...recipe,
            elements: [{ ...recipe.elements[0], matrix: [0, 0, 0, 0, 0, 0] }],
        },
        {
            ...recipe,
            elements: [{ ...recipe.elements[0], matrix: [Infinity, 0, 0, 1, 0, 0] }],
        },
        { ...recipe, texture: { ...recipe.texture, grain: 101 } },
        { ...recipe, overlaps: { 99: "#ffffff" } },
    ])
        assert.throws(() => parseStudio(invalid));
});
test("typed dimensions beyond the old scale and placement limits survive saving", () => {
    for (const matrix of [
        [80, 0, 0, 30, -10000, -8000],
        [0.001, 0, 0, 0.001, 400, 400],
    ]) {
        const recipe = makeRecipe();
        recipe.elements[0].matrix = matrix as [number, number, number, number, number, number];
        assert.deepEqual(parseStudio(JSON.parse(JSON.stringify(recipe))), recipe);
    }
});
test("YGB mixer honors subset overrides only in spot mode", () => {
    const inks = [
        [255, 0, 0],
        [0, 255, 0],
        [0, 0, 255],
    ];
    assert.equal(buildPalette(inks).length, 8);
    assert.deepEqual(buildPalette(inks, "spot", { 3: [12, 34, 56] })[3], [12, 34, 56]);
    assert.deepEqual(buildPalette(inks, "multiply", { 3: [12, 34, 56] })[3], [0, 0, 0]);
});
test("validate texture, font and ink capacity limits", () => {
    const r = makeRecipe();
    for (const invalid of [
        { ...r, texture: { ...r.texture, scale: 0 } },
        {
            ...r,
            registration: [{ x: 1000, y: 0, rotation: 0 }, ...r.registration.slice(1)],
        },
        {
            ...r,
            fonts: [
                {
                    id: "custom-test",
                    name: "test",
                    data: "https://example.com/font.ttf",
                },
            ],
        },
        {
            ...r,
            elements: Array.from({ length: 17 }, (_, i) => ({
                ...r.elements[0],
                id: `item-${i}`,
            })),
        },
        { ...r, elements: [{ ...r.elements[0], coverage: -1 }] },
    ])
        assert.throws(() => parseStudio(invalid));
});
