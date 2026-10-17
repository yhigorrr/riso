import type { Ink, OverlapModel } from "@/types/riso";
import { inRange, isColor, isRecord } from "./validate";
import { parseStudio as parseV1 } from "./legacy-studio";
import { parseRecipe as parseOverprint, printDefaults } from "./overprint-state";

export type Matrix = [number, number, number, number, number, number];
export type Form =
    "text" | "circle" | "flower" | "ring" | "saw" | "triangle" | "square" | "block" | "leaf";
export type Element = {
    id: string;
    form: Form;
    text: string;
    ink: number;
    size: number;
    font: string;
    matrix: Matrix;
    coverage: number;
    weight: number;
};
export type PrintTexture = Ink & {
    mode: "fine" | "soft" | "screen";
    scale: number;
    mottle: number;
    overprint: number;
    spacing: number;
};
export type Recipe = {
    version: 2;
    kind: "riso-studio";
    title: string;
    paper: string;
    background: "plain" | "grid" | "editorial";
    seed: number;
    inks: string[];
    densities: number[];
    texture: PrintTexture;
    model: OverlapModel;
    overlaps: Record<number, string>;
    elements: Element[];
    registration: { x: number; y: number; rotation: number }[];
    fonts: { id: string; name: string; data: string }[];
};
export const palettes = [
    { name: "Citrus", colors: ["#ffe329", "#218fc9", "#fa65b1", "#ff763b"] },
    { name: "Orchid", colors: ["#fa65b1", "#32b4ce", "#ffe329", "#ff763b"] },
    { name: "Tomato", colors: ["#ff665e", "#00ae80", "#218fc9", "#ffe329"] },
    { name: "YGB", colors: ["#1860fc", "#ff6c2d", "#c3e600", "#fd44a4"] },
] as const;
export const textures = {
    Soft: {
        grain: 45,
        chips: 0,
        edgeSize: 32,
        bleed: 24,
        mode: "soft",
        scale: 1,
        mottle: 45,
        overprint: 70,
        spacing: 4,
    },
    Fine: {
        grain: 45,
        chips: 3,
        edgeSize: 32,
        bleed: 24,
        mode: "fine",
        scale: 1,
        mottle: 15,
        overprint: 85,
        spacing: 4,
    },
    Dry: {
        grain: 75,
        chips: 22,
        edgeSize: 32,
        bleed: 12,
        mode: "soft",
        scale: 1,
        mottle: 65,
        overprint: 35,
        spacing: 4,
    },
    Wet: {
        grain: 28,
        chips: 22,
        edgeSize: 32,
        bleed: 78,
        mode: "fine",
        scale: 1,
        mottle: 28,
        overprint: 54,
        spacing: 4,
    },
    Screen: {
        grain: 32,
        chips: 0,
        edgeSize: 32,
        bleed: 12,
        mode: "screen",
        scale: 1,
        mottle: 24,
        overprint: 0,
        spacing: 4,
    },
} satisfies Record<string, PrintTexture>;
export const compositionNames = [
    "Colour play",
    "Off register",
    "Blue note",
    "Colour atlas",
    "Night shift",
    "Font play",
] as const;
export type Composition = (typeof compositionNames)[number];
export const formNames: Record<Form, string> = {
    text: "Text",
    circle: "Circle",
    flower: "Flower",
    ring: "Ring",
    saw: "Sawblade",
    triangle: "Triangle",
    square: "Set square",
    block: "Block",
    leaf: "Leaf",
};
export function element(
    id: string,
    form: Form,
    text: string,
    ink: number,
    x: number,
    y: number,
    size: number,
    angle = 0,
    sx = 1,
    sy = 1,
): Element {
    const a = (angle * Math.PI) / 180;
    return {
        id,
        form,
        text,
        ink,
        size,
        font: "outfit",
        matrix: [
            Math.cos(a) * sx,
            Math.sin(a) * sx,
            -Math.sin(a) * sy || 0,
            Math.cos(a) * sy,
            x,
            y,
        ],
        coverage: 100,
        weight: 900,
    };
}
export function makeRecipe(name: Composition = "Colour play"): Recipe {
    const base: Recipe = {
        version: 2,
        kind: "riso-studio",
        title: name,
        paper: "#ffffff",
        background: "plain",
        seed: 31,
        inks: [...palettes[0].colors],
        densities: [94, 90, 88, 85],
        texture: { ...textures.Soft },
        model: "multiply",
        overlaps: {},
        elements: [],
        registration: Array.from({ length: 4 }, () => ({
            x: 0,
            y: 0,
            rotation: 0,
        })),
        fonts: [],
    };
    const label = (id: string, text: string, x: number, y: number, ink = 1, size = 13) => ({
        ...element(id, "text", text, ink, x, y, size),
        weight: 500,
    });
    const footer = [
        label("footer-a", "INDEPENDENT IMPRESSIONS", 85, 974),
        label("footer-b", "RISO / 001", 690, 974),
    ];
    if (name === "Colour play" || name === "Colour atlas") {
        base.registration = [
            { x: 0, y: 0, rotation: 0 },
            { x: printDefaults.dx, y: printDefaults.dy, rotation: printDefaults.rotation },
            { x: printDefaults.dxC, y: printDefaults.dyC, rotation: printDefaults.rotationC },
            { x: printDefaults.dxD, y: printDefaults.dyD, rotation: printDefaults.rotationD },
        ];
    }
    if (name === "Colour play")
        base.elements = [
            element("circle", "circle", "", 0, 107, 237, 436),
            element(
                "block",
                "block",
                "",
                0,
                490 - 240 * Math.cos(0.24) - 150 * Math.sin(0.24),
                700 + 240 * Math.sin(0.24) - 150 * Math.cos(0.24),
                480,
                (-0.24 * 180) / Math.PI,
                1,
                285 / 480,
            ),
            element("flower", "flower", "", 1, 321, 199, 472),
            element("ring", "ring", "", 1, 175, 579, 310),
            {
                ...element("triangle", "triangle", "", 2, 0, 0, 100),
                matrix: [575 / 98, 0, -22.5 / 98, 5, 480 - (50 * 575 - 22.5) / 98, 285],
            },
            element(
                "band",
                "block",
                "",
                3,
                470 - 290 * Math.cos(0.32) + 80 * Math.sin(0.32),
                540 - 290 * Math.sin(0.32) - 80 * Math.cos(0.32),
                580,
                (0.32 * 180) / Math.PI,
                1,
                160 / 580,
            ),
        ];
    if (name === "Off register")
        base.elements = [
            label("heading", "A little out of register.", 85, 95, 1, 32),
            element("word-a", "text", "FORM", 0, 93, 292, 232),
            element("word-b", "text", "FORM", 1, 104, 286, 232),
            element("word-c", "text", "FORM", 0, 93, 529, 232),
            element("word-d", "text", "FORM", 1, 104, 523, 232),
            element("rule-a", "block", "", 0, 98, 800, 692, 0, 1, 0.035),
            element("rule-b", "block", "", 1, 109, 794, 692, 0, 1, 0.035),
            ...footer,
        ];
    if (name === "Blue note") {
        base.inks = [...palettes[3].colors];
        base.background = "editorial";
        base.texture = { ...textures.Fine };
        base.elements = [
            { ...element("numeral", "text", "壹", 0, 263, 229, 360), font: "noto" },
            element("word", "text", "FORM", 0, 170, 620, 192),
        ];
    }
    if (name === "Colour atlas") {
        for (let row = 0; row < 3; row++)
            for (let col = 0; col < 3; col++)
                for (let ink = 0; ink < 4; ink++)
                    base.elements.push({
                        ...element(
                            `dot-${row}-${col}-${ink}`,
                            "circle",
                            "",
                            ink,
                            165 + col * 270 + [0, 50, 25, 25][ink] - 81,
                            255 + row * 280 + [0, 0, 36, -36][ink] - 81,
                            162,
                        ),
                        coverage: [100, 65, 30][ink ? col : row],
                    });
    }
    if (name === "Night shift") {
        base.inks = [...palettes[1].colors];
        base.texture = { ...textures.Screen };
        base.elements = [
            label("heading", "NIGHT / SHIFT", 80, 87, 1, 16),
            element("moon", "circle", "", 0, 212, 212, 454),
            element("arc", "ring", "", 1, 334, 374, 365),
            element("title", "text", "AFTER", 1, 83, 637, 171),
            element("title-b", "text", "HOURS", 0, 122, 779, 164),
            ...footer,
        ];
    }
    if (name === "Font play") {
        base.inks = [...palettes[1].colors];
        base.elements = [
            element("word-a", "text", "FORM", 0, 32, 30, 280),
            { ...element("word-b", "text", "form", 1, 32, 150, 340), font: "serif" },
            element("word-c", "text", "TYPE", 2, 32, 470, 310),
            { ...element("word-d", "text", "type", 3, 80, 580, 350), font: "serif" },
        ];
    }
    return base;
}
// Type study preview
interface PreviewState {
    numeral: string;
    word: string;
    grain: number;
    chips: number;
    bleed: number;
    overprint: number;
    color: string;
    background: "editorial" | "grid" | "plain";
    clean: boolean;
}
function isPreviewMessage(value: unknown): value is { type: "ink-state"; state: PreviewState } {
    if (
        !value ||
        typeof value !== "object" ||
        !("type" in value) ||
        value.type !== "ink-state" ||
        !("state" in value)
    )
        return false;
    const state = value.state as Partial<PreviewState> | null;
    return (
        !!state &&
        typeof state.numeral === "string" &&
        state.numeral.length <= 2 &&
        typeof state.word === "string" &&
        state.word.length <= 8 &&
        [state.grain, state.chips, state.bleed, state.overprint].every(
            (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100,
        ) &&
        isColor(state.color) &&
        ["editorial", "grid", "plain"].includes(state.background ?? "") &&
        typeof state.clean === "boolean"
    );
}
export function parseStudio(input: unknown): Recipe {
    if (!isRecord(input)) throw new Error("Choose a riso recipe.");
    const copiedType = { type: "ink-state", state: input };
    if (isPreviewMessage(copiedType)) {
        const old = copiedType.state;
        const result = makeRecipe("Blue note");
        result.inks[0] = old.color;
        result.background = old.background;
        result.elements[0].text = old.numeral;
        result.elements[1].text = old.word;
        result.texture = {
            ...(input.variant === "soft" ? textures.Soft : textures.Fine),
            grain: old.grain,
            chips: old.chips,
            bleed: old.bleed,
            overprint: old.overprint,
        };
        return result;
    }
    if (input.kind === "riso-studio" && input.version === 1) {
        const old = parseV1(input);
        return {
            ...makeRecipe(),
            ...old,
            version: 2,
            background: "plain",
            texture: { ...textures.Soft, ...old.texture },
            elements: old.elements.map((e) => ({
                ...e,
                form: e.form === "triangle" ? "square" : e.form,
                coverage: 100,
                weight: 900,
                size: (e.size * 900) / 760,
                matrix: [
                    ...e.matrix.slice(0, 4),
                    (e.matrix[4] * 900) / 760,
                    (e.matrix[5] * 1080) / 880,
                ] as Matrix,
            })),
        };
    }
    if (input.kind !== "riso-studio" && (input.version === 1 || input.version === 2)) {
        const old = parseOverprint(input);
        const compositions = {
            shapes: "Colour play",
            chart: "Colour atlas",
            type: "Font play",
            word: "Off register",
        } as const;
        const r = makeRecipe(compositions[old.composition]);
        r.inks = [old.a, old.b, old.c, old.d];
        r.densities = [old.densityA, old.densityB, old.densityC, old.densityD];
        r.seed = old.seed;
        r.model = old.model;
        r.overlaps = { ...old.overrides, 3: old.ab };
        r.texture = {
            ...textures.Soft,
            mode: old.texture === "screen" ? "screen" : "soft",
            spacing: old.scale,
            grain: old.grain,
            chips: old.chips,
            bleed: old.edge,
        };
        r.registration = [
            { x: 0, y: 0, rotation: 0 },
            { x: old.dx, y: old.dy, rotation: old.rotation },
            { x: old.dxC, y: old.dyC, rotation: old.rotationC },
            { x: old.dxD, y: old.dyD, rotation: old.rotationD },
        ];
        r.elements = r.elements
            .filter((e) => e.ink < old.count)
            .map((e) =>
                e.form === "text" && e.id.startsWith("word")
                    ? {
                          ...e,
                          text:
                              old.composition === "word"
                                  ? old.textA
                                  : [old.textA, old.textB, old.textC, old.textD][e.ink],
                      }
                    : e,
            );
        for (let i = 2; i < old.count; i++) {
            if (r.elements.some((e) => e.ink === i)) continue;
            r.elements.push(
                element(
                    `extra-${i}`,
                    old.composition === "shapes" ? "triangle" : "text",
                    i === 2 ? old.textC : old.textD,
                    i,
                    180 + i * 40,
                    350 + i * 100,
                    280,
                ),
            );
        }
        return r;
    }
    if (input.version !== 2 || input.kind !== "riso-studio")
        throw new Error("Choose a riso recipe.");
    if (
        typeof input.title !== "string" ||
        input.title.length > 80 ||
        !isColor(input.paper) ||
        !inRange(input.seed, 1, 99999) ||
        !Number.isInteger(input.seed) ||
        !["plain", "grid", "editorial"].includes(String(input.background))
    )
        throw new Error("Invalid print settings.");
    if (
        !Array.isArray(input.inks) ||
        input.inks.length !== 4 ||
        !input.inks.every(isColor) ||
        !Array.isArray(input.densities) ||
        input.densities.length !== 4 ||
        !input.densities.every((v) => inRange(v, 0, 100))
    )
        throw new Error("Invalid inks.");
    if (
        !isRecord(input.texture) ||
        !["grain", "chips", "bleed", "edgeSize", "mottle", "overprint"].every((k) =>
            inRange((input.texture as Record<string, unknown>)[k], 0, 100),
        ) ||
        !inRange(input.texture.scale, 0.25, 4) ||
        !inRange(input.texture.spacing, 1, 12) ||
        !["fine", "soft", "screen"].includes(String(input.texture.mode))
    )
        throw new Error("Invalid texture.");
    if (
        !["spot", "multiply"].includes(String(input.model)) ||
        !isRecord(input.overlaps) ||
        !Object.entries(input.overlaps).every(
            ([k, v]) => /^(3|5|6|7|9|10|11|12|13|14|15)$/.test(k) && isColor(v),
        )
    )
        throw new Error("Invalid overlaps.");
    if (
        !Array.isArray(input.registration) ||
        input.registration.length !== 4 ||
        !input.registration.every(
            (v) =>
                isRecord(v) &&
                inRange(v.x, -100, 100) &&
                inRange(v.y, -100, 100) &&
                inRange(v.rotation, -15, 15),
        )
    )
        throw new Error("Invalid registration.");
    if (
        !Array.isArray(input.fonts) ||
        input.fonts.length > 8 ||
        !input.fonts.every(
            (f) =>
                isRecord(f) &&
                typeof f.id === "string" &&
                /^custom-[\w-]{1,50}$/.test(f.id) &&
                typeof f.name === "string" &&
                f.name.length < 150 &&
                typeof f.data === "string" &&
                f.data.length < 16_000_000 &&
                /^data:[\w/+.-]*;base64,[A-Za-z0-9+/=]+$/.test(f.data),
        )
    )
        throw new Error("Invalid fonts.");
    if (input.fonts.reduce((n, f) => n + f.data.length, 0) > 24_000_000)
        throw new Error("Font files are too large.");
    if (!Array.isArray(input.elements) || input.elements.length < 1 || input.elements.length > 48)
        throw new Error("A print needs 1 to 48 elements.");
    const ids = new Set<string>();
    if (
        [0, 1, 2, 3].some(
            (ink) =>
                (input.elements as Record<string, unknown>[]).filter((e) => e?.ink === ink).length >
                16,
        )
    )
        throw new Error("Each ink supports up to 16 elements.");
    const allowedFonts = ["outfit", "serif", "noto", ...input.fonts.map((f) => f.id)];
    for (const e of input.elements) {
        if (
            !isRecord(e) ||
            typeof e.id !== "string" ||
            !/^[\w-]{1,50}$/.test(e.id) ||
            ids.has(e.id) ||
            !Object.keys(formNames).includes(String(e.form)) ||
            typeof e.text !== "string" ||
            e.text.length > 64 ||
            !allowedFonts.includes(String(e.font)) ||
            !inRange(e.ink, 0, 3) ||
            !Number.isInteger(e.ink) ||
            !inRange(e.size, 8, 700) ||
            !inRange(e.coverage, 0, 100) ||
            !inRange(e.weight, 100, 900)
        )
            throw new Error("Invalid element.");
        ids.add(e.id);
        if (
            !Array.isArray(e.matrix) ||
            e.matrix.length !== 6 ||
            !e.matrix.every((v) => typeof v === "number" && Number.isFinite(v))
        )
            throw new Error("Invalid placement.");
        const [a, b, c, d] = e.matrix;
        const determinant = a * d - b * c;
        if (!Number.isFinite(determinant) || determinant === 0) throw new Error("Invalid scale.");
    }
    return structuredClone(input) as Recipe;
}
export const openRecipe = (json: string): Recipe => ({
    ...parseStudio(JSON.parse(json)),
    model: "multiply",
    overlaps: {},
});
