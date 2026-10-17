import { isColor, isRecord } from "./validate";
export const printDefaults = {
    dx: 18,
    dy: -10,
    rotation: -1,
    grain: 38,
    chips: 0,
    edge: 22,
    densityA: 94,
    densityB: 90,
    scale: 4,
    dxC: -42,
    dyC: 30,
    rotationC: 1,
    densityC: 88,
    dxD: 48,
    dyD: 45,
    rotationD: -2,
    densityD: 85,
};
type PrintKey = keyof typeof printDefaults;
interface OverprintState extends Record<PrintKey, number> {
    count: 2 | 3 | 4;
    a: string;
    b: string;
    c: string;
    d: string;
    ab: string;
    overrides: Record<string, string>;
    pair: "citrus" | "orchid" | "tomato" | "custom";
    name: string;
    note: string;
    composition: "word" | "type" | "shapes" | "chart";
    textA: string;
    textB: string;
    textC: string;
    textD: string;
    model: "spot" | "multiply";
    texture: "grain" | "screen";
    view: "both" | "a" | "b" | "c" | "d";
    clean: boolean;
    seed: number;
}
const palettes = {
    citrus: {
        a: "#ffe329",
        b: "#218fc9",
        ab: "#469644",
        c: "#fa65b1",
        d: "#ff763b",
        name: "Yellow / blue",
        note: "Yellow and blue meet in green. Registration reveals both parent colours at the edge; each plate carries its own grain.",
    },
    orchid: {
        a: "#fa65b1",
        b: "#32b4ce",
        ab: "#9950b2",
        c: "#ffe329",
        d: "#ff763b",
        name: "Pink / aqua",
        note: "Pink and aqua meet in violet. A third colour holds the intersection without swallowing either shape.",
    },
    tomato: {
        a: "#ff665e",
        b: "#00ae80",
        ab: "#496b48",
        c: "#218fc9",
        d: "#ffe329",
        name: "Coral / green",
        note: "Coral and green make a deeper olive. Complementary inks can make a dark overlap and still retain colour.",
    },
} as const;
export const initialOverprint: OverprintState = {
    ...printDefaults,
    ...palettes.citrus,
    count: 2,
    overrides: {},
    pair: "citrus",
    composition: "word",
    textA: "FORM",
    textB: "form",
    textC: "TYPE",
    textD: "ink",
    model: "spot",
    texture: "grain",
    view: "both",
    clean: false,
    seed: 31,
};
// legal range of each number
const ranges: Record<PrintKey, [number, number]> = {
    dx: [-100, 100],
    dy: [-100, 100],
    rotation: [-8, 8],
    grain: [0, 100],
    edge: [0, 100],
    densityA: [0, 100],
    densityB: [0, 100],
    scale: [1, 12],
    chips: [0, 100],
    dxC: [-100, 100],
    dyC: [-100, 100],
    rotationC: [-8, 8],
    densityC: [0, 100],
    dxD: [-100, 100],
    dyD: [-100, 100],
    rotationD: [-8, 8],
    densityD: [0, 100],
};
export function parseRecipe(value: unknown): OverprintState {
    if (!isRecord(value) || (value.version !== 1 && value.version !== 2))
        throw new Error("Unsupported recipe");
    const recipe =
        value.version === 1
            ? { ...initialOverprint, ...value, count: 2, overrides: {}, chips: 0 }
            : value;
    const result = {
        ...initialOverprint,
        overrides: {} as Record<string, string>,
    };
    if (recipe.count !== 2 && recipe.count !== 3 && recipe.count !== 4)
        throw new Error("Invalid plate count");
    result.count = recipe.count;
    for (const [key, [min, max]] of Object.entries(ranges) as [PrintKey, [number, number]][]) {
        const v = recipe[key];
        if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
            throw new Error(`Invalid ${key}`);
        result[key] = v;
    }
    const options = {
        composition: ["word", "type", "shapes", "chart"],
        model: ["spot", "multiply"],
        texture: ["grain", "screen"],
        view: ["both", ..."abcd".slice(0, result.count)],
        pair: ["citrus", "orchid", "tomato", "custom"],
    };
    for (const [key, allowed] of Object.entries(options))
        if (typeof recipe[key] !== "string" || !allowed.includes(recipe[key]))
            throw new Error(`Invalid ${key}`);
    result.composition = recipe.composition as OverprintState["composition"];
    result.model = recipe.model as OverprintState["model"];
    result.texture = recipe.texture as OverprintState["texture"];
    result.view = recipe.view as OverprintState["view"];
    result.pair = recipe.pair as OverprintState["pair"];
    for (const key of ["a", "b", "ab", "c", "d"] as const) {
        const v = recipe[key];
        if (!isColor(v)) throw new Error("Invalid ink");
        result[key] = v;
    }
    for (const key of ["textA", "textB", "textC", "textD"] as const) {
        const v = recipe[key];
        if (typeof v !== "string" || v.length > 12) throw new Error("Invalid text");
        result[key] = v;
    }
    if (
        typeof recipe.seed !== "number" ||
        !Number.isInteger(recipe.seed) ||
        recipe.seed < 1 ||
        recipe.seed > 99999 ||
        typeof recipe.clean !== "boolean"
    )
        throw new Error("Invalid seed or clean state");
    result.seed = recipe.seed;
    result.clean = recipe.clean;
    if (!isRecord(recipe.overrides)) throw new Error("Invalid overrides");
    for (const [mask, colour] of Object.entries(recipe.overrides)) {
        if (
            !/^(3|5|6|7|9|10|11|12|13|14|15)$/.test(mask) ||
            typeof colour !== "string" ||
            !isColor(colour)
        )
            throw new Error("Invalid overlap");
        result.overrides[mask] = colour;
    }
    result.name = result.pair === "custom" ? "Custom inks" : palettes[result.pair].name;
    result.note =
        result.pair === "custom" ? "A restored custom ink recipe." : palettes[result.pair].note;
    return result;
}
