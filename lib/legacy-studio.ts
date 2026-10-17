import { inRange, isColor, isRecord } from "./validate";
import type { Ink, OverlapModel } from "@/types/riso";

type Matrix = [number, number, number, number, number, number];
type Form = "text" | "ring" | "saw" | "triangle" | "block";
type Element = {
    id: string;
    form: Form;
    text: string;
    ink: number;
    size: number;
    font: "outfit" | "serif" | "noto";
    matrix: Matrix;
};
type Recipe = {
    version: 1;
    kind: "riso-studio";
    title: string;
    paper: string;
    seed: number;
    inks: string[];
    densities: number[];
    texture: Ink;
    model: OverlapModel;
    overlaps: Record<number, string>;
    elements: Element[];
};
type Composition = "Play" | "Type" | "Forms" | "Numerals";
const element = (
    id: string,
    form: Form,
    text: string,
    ink: number,
    x: number,
    y: number,
    size: number,
    angle = 0,
): Element => {
    const a = (angle * Math.PI) / 180;
    return {
        id,
        form,
        text,
        ink,
        size,
        font: "outfit",
        matrix: [Math.cos(a), Math.sin(a), -Math.sin(a) || 0, Math.cos(a), x, y],
    };
};
export function makeRecipe(composition: Composition = "Play"): Recipe {
    const elements: Record<Composition, Element[]> = {
        Play: [
            element("one", "text", "PLAY", 0, 50, 190, 222, -7),
            element("two", "text", "PLAY", 1, 80, 298, 222, 6),
            element("three", "ring", "", 2, 370, 470, 245),
            element("four", "saw", "", 0, 90, 520, 160, -12),
        ],
        Type: [
            element("one", "text", "FORM", 0, 45, 230, 220, -5),
            { ...element("two", "text", "form", 1, 105, 340, 240, 5), font: "serif" },
        ],
        Forms: [
            element("one", "saw", "", 0, 75, 135, 440),
            element("two", "ring", "", 1, 250, 305, 400),
            element("three", "triangle", "", 2, 100, 430, 230, -12),
        ],
        Numerals: [
            { ...element("one", "text", "壹", 0, 150, 90, 450), font: "noto" },
            element("two", "text", "ONE", 1, 105, 430, 230, -8),
        ],
    };
    return {
        version: 1,
        kind: "riso-studio",
        title: composition,
        paper: "#ffffff",
        seed: 31,
        inks: ["#1860fc", "#ff6c2d", "#c3e600", "#fd44a4"],
        densities: [94, 90, 88, 85],
        texture: { grain: 25, chips: 2, edgeSize: 40, bleed: 30 },
        model: "spot",
        overlaps: {},
        elements: elements[composition],
    };
}

export function parseStudio(value: unknown): Recipe {
    if (!isRecord(value) || value.version !== 1 || value.kind !== "riso-studio")
        throw new Error("Choose a studio recipe.");
    if (
        typeof value.title !== "string" ||
        value.title.length > 80 ||
        !isColor(value.paper) ||
        !inRange(value.seed, 1, 99999) ||
        !Number.isInteger(value.seed)
    )
        throw new Error("Invalid print settings.");
    if (
        !Array.isArray(value.inks) ||
        value.inks.length !== 4 ||
        !value.inks.every(isColor) ||
        !Array.isArray(value.densities) ||
        value.densities.length !== 4 ||
        !value.densities.every((v) => inRange(v, 0, 100))
    )
        throw new Error("Invalid inks.");
    if (
        !isRecord(value.texture) ||
        !["grain", "chips", "edgeSize", "bleed"].every((k) =>
            inRange((value.texture as Record<string, unknown>)[k], 0, 100),
        )
    )
        throw new Error("Invalid texture.");
    if (
        !["spot", "multiply"].includes(String(value.model)) ||
        !isRecord(value.overlaps) ||
        !Object.entries(value.overlaps).every(
            ([k, v]) => /^(3|5|6|7|9|10|11|12|13|14|15)$/.test(k) && isColor(v),
        )
    )
        throw new Error("Invalid overlaps.");
    if (!Array.isArray(value.elements) || value.elements.length < 1 || value.elements.length > 16)
        throw new Error("A print needs 1 to 16 elements.");
    const ids = new Set<string>();
    for (const e of value.elements) {
        if (
            !isRecord(e) ||
            typeof e.id !== "string" ||
            !/^[\w-]{1,50}$/.test(e.id) ||
            ids.has(e.id)
        )
            throw new Error("Invalid element identifier.");
        ids.add(e.id);
        if (
            !["text", "ring", "saw", "triangle", "block"].includes(String(e.form)) ||
            typeof e.text !== "string" ||
            e.text.length > 24 ||
            !["outfit", "serif", "noto"].includes(String(e.font)) ||
            !inRange(e.size, 20, 600) ||
            !inRange(e.ink, 0, 3) ||
            !Number.isInteger(e.ink)
        )
            throw new Error("Invalid element.");
        if (
            !Array.isArray(e.matrix) ||
            e.matrix.length !== 6 ||
            !e.matrix.every((v) => inRange(v, -3000, 3000))
        )
            throw new Error("Invalid placement.");
        const [a, b, c, d] = e.matrix;
        if (Math.abs(a * d - b * c) < 0.01 || Math.hypot(a, b) > 10 || Math.hypot(c, d) > 10)
            throw new Error("Invalid scale.");
    }
    // only the schema's keys
    return {
        version: 1,
        kind: "riso-studio",
        title: value.title,
        paper: value.paper,
        seed: value.seed,
        inks: [...value.inks],
        densities: [...value.densities],
        texture: {
            grain: value.texture.grain as number,
            chips: value.texture.chips as number,
            edgeSize: value.texture.edgeSize as number,
            bleed: value.texture.bleed as number,
        },
        model: value.model as OverlapModel,
        overlaps: { ...value.overlaps } as Record<number, string>,
        elements: value.elements.map((e) => ({
            id: e.id,
            form: e.form,
            text: e.text,
            ink: e.ink,
            size: e.size,
            font: e.font,
            matrix: [...e.matrix] as Matrix,
        })),
    };
}
