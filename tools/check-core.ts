import assert from "node:assert/strict";
import { initialOverprint, parseRecipe } from "../lib/overprint-state";
const recipe = {
    version: 2,
    ...initialOverprint,
    count: 4,
    chips: 60,
    overrides: { 15: "#ae3988" },
};
const { version: _version, ...expected } = recipe;
assert.equal(_version, 2);
assert.deepEqual(parseRecipe(JSON.parse(JSON.stringify(recipe))), expected);
const oldRecipe = { version: 1, ...initialOverprint } as Record<string, unknown>;
for (const key of [
    "count",
    "c",
    "d",
    "textC",
    "textD",
    "overrides",
    "chips",
    "dxC",
    "dyC",
    "rotationC",
    "densityC",
    "dxD",
    "dyD",
    "rotationD",
    "densityD",
])
    delete oldRecipe[key];
assert.equal(parseRecipe(oldRecipe).count, 2);
assert.equal(parseRecipe(oldRecipe).chips, 0);
for (const invalid of [
    { ...recipe, count: 5 },
    { ...recipe, chips: -1 },
    { ...recipe, overrides: { 15: "red" } },
    { ...recipe, textA: "x".repeat(13) },
    { ...recipe, seed: NaN },
    { ...recipe, count: 2, view: "d" },
    { ...recipe, version: 9 },
])
    assert.throws(() => parseRecipe(invalid));
console.log("PASS: overprint recipe round trip, v1 compatibility and invalid input rejection.");
