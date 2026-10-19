"use client";

import clsx from "clsx";
import { createContext, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import { SEED, bleedScale, edgeContrast, edgeFrequency } from "@/lib/riso/ink";
import { buildPalette } from "@/lib/riso/mix";
import { FRAG, VERT } from "@/lib/riso/shader";
import type { Ink, OverlapModel, RGB } from "@/types/riso";
import type { PrintTexture } from "@/lib/studio";

// elements per drum, told apart by green
const MEMBERS = 16;

const Printed = createContext(false);

export type PrintHandle = {
    reprint: () => void;
    exportPng: (paper: string, background?: string) => Promise<Blob>;
    exportTexture: () => Promise<Blob>;
    inked: (x: number, y: number) => HTMLElement[];
};

// shape: an even-odd SVG path in a 100 x 100 box
export function Plate({
    color,
    density = 90, // 0-100: how much ink took
    shape,
    className,
    style,
    children,
    id,
    inkIndex = 0,
    coverage = 100,
}: {
    color: string;
    density?: number;
    shape?: string;
    className?: string;
    style?: React.CSSProperties;
    children?: string;
    id?: string;
    inkIndex?: number;
    coverage?: number;
}) {
    const printed = useContext(Printed);
    return (
        <span
            data-element={id}
            data-ink={inkIndex}
            data-coverage={coverage}
            data-plate={density}
            data-shape={shape}
            className={clsx("whitespace-nowrap", className)}
            style={{
                ...style,
                color,
                // fallback, before print or without WebGL2
                mixBlendMode: "multiply",
                opacity: printed ? 0 : 1,
            }}
        >
            {shape ? (
                <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="block size-full fill-current"
                >
                    <path d={shape} fillRule="evenodd" />
                </svg>
            ) : (
                children
            )}
        </span>
    );
}

function link(gl: WebGL2RenderingContext) {
    const program = gl.createProgram()!;
    for (const [type, src] of [
        [gl.VERTEX_SHADER, VERT],
        [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
    console.error(gl.getProgramInfoLog(program));
}

// the canvas reads any CSS colour back as hex
function rgb(ctx: CanvasRenderingContext2D, colour: string) {
    ctx.fillStyle = colour;
    return [1, 3, 5].map((i) => parseInt(ctx.fillStyle.toString().slice(i, i + 2), 16) || 0);
}

// one element onto its plate; returns the edit's paper map and zoom
function draw(ctx: CanvasRenderingContext2D, el: HTMLElement, box: DOMRect, dpr: number) {
    const cs = getComputedStyle(el);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // copied first: cs is live
    const { translate, rotate, scale, transform, transformOrigin } = cs;
    // the editor's
    const user = el.style.transform;
    // measured untransformed, then drawn through the transform
    const props = ["translate", "rotate", "scale", "transform"] as const;
    const inline = props.map((p) => el.style[p]);
    for (const p of props) el.style[p] = "none";
    const e = el.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el);
    const t = range.getBoundingClientRect();
    props.forEach((p, i) => (el.style[p] = inline[i]));
    // CSS order: translate (% of the plate's box), rotate, scale, transform
    const [tx = "0", ty = "0"] = translate === "none" ? [] : translate.split(" ");
    const px = (v: string, size: number) =>
        v.endsWith("%") ? (parseFloat(v) / 100) * size : parseFloat(v);
    const place = (edited: boolean) =>
        new DOMMatrix()
            .translate(px(tx, e.width), px(ty, e.height))
            .multiply(
                new DOMMatrix(
                    [
                        rotate !== "none" && `rotate(${rotate})`,
                        scale !== "none" && `scale(${scale.replace(" ", ",")})`,
                        edited && transform !== "none" && transform,
                    ]
                        .filter(Boolean)
                        .join(" "),
                ),
            );
    const matrix = place(true);
    const [ox, oy] = transformOrigin.split(" ").map(parseFloat);
    const x = e.left - box.left + ox;
    const y = e.top - box.top + oy;
    let paper = [1, 0, 0, 0, 1, 0];
    let zoom = 1;
    if (user) {
        // the edit alone, about the origin
        const d = matrix.multiply(place(false).inverse());
        const det = d.a * d.d - d.b * d.c;
        zoom = Math.sqrt(Math.abs(det));
        const [ax, ay, bx, by] = [d.d / det, -d.c / det, -d.b / det, d.a / det];
        const snap = (v: number) => Math.round(v * dpr) / dpr;
        const [mx, my] = [x + snap(d.e), y + snap(d.f)];
        // origin + undone (at - moved origin)
        paper = [ax, ay, x - ax * mx - ay * my, bx, by, y - bx * mx - by * my];
    }
    ctx.translate(x, y);
    ctx.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
    ctx.translate(-x, -y);
    const shape = el.dataset.shape;
    if (shape) {
        ctx.translate(e.left - box.left, e.top - box.top);
        ctx.scale(e.width / 100, e.height / 100);
        ctx.fill(new Path2D(shape), "evenodd");
        return { paper, zoom };
    }
    const text = el.textContent ?? "";
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
    // centre the font's content area in the text box
    const m = ctx.measureText(text);
    const content = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
    ctx.fillText(
        text,
        t.left - box.left,
        t.top - box.top + (t.height - content) / 2 + m.fontBoundingBoxAscent,
    );
    return { paper, zoom };
}

function pngBlob(canvas: HTMLCanvasElement, error: string) {
    return new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(error))), "image/png"),
    );
}

export default function Overprint({
    ink,
    overlapModel = "spot",
    overlaps = {},
    seed = SEED,
    ref,
    onPrint,
    className = "",
    children,
}: {
    ink: Ink & Partial<PrintTexture>;
    overlapModel?: OverlapModel;
    // spot only: a colour per ink bitmask
    overlaps?: Record<number, string>;
    seed?: number;
    ref?: React.Ref<PrintHandle>;
    onPrint?: () => void;
    className?: string;
    children: React.ReactNode;
}) {
    const boxRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [printed, setPrinted] = useState(false);
    const latest = useRef({
        ink,
        onPrint,
        overlapModel,
        overlaps,
        seed,
        // one element's drum, or all of them
        reprint: (() => {}) as (el?: HTMLElement) => void,
        printNow: (() => {}) as () => void,
        surface: (() => {}) as (enabled: boolean) => void,
        inked: (() => []) as (x: number, y: number) => HTMLElement[],
    });

    useImperativeHandle(
        ref,
        () => ({
            reprint: () => latest.current.reprint(),
            inked: (x: number, y: number) => latest.current.inked(x, y),
            exportTexture: async () => {
                latest.current.printNow();
                const source = canvasRef.current!;
                if (!source.dataset.ready) throw new Error("The print is not ready.");
                const output = document.createElement("canvas");
                output.width = source.width;
                output.height = source.height;
                try {
                    latest.current.surface(true);
                    output.getContext("2d")!.drawImage(source, 0, 0);
                } finally {
                    latest.current.surface(false);
                    latest.current.printNow();
                }
                return pngBlob(output, "Could not export texture.");
            },
            exportPng: async (paper: string, background?: string) => {
                await document.fonts.ready;
                latest.current.printNow();
                const source = canvasRef.current!;
                if (!source.width || !source.height || !source.dataset.ready)
                    throw new Error("The print is not ready.");
                const output = document.createElement("canvas");
                output.width = source.width;
                output.height = source.height;
                const ctx = output.getContext("2d")!;
                ctx.fillStyle = paper;
                ctx.fillRect(0, 0, output.width, output.height);
                if (background) {
                    const image = new Image();
                    image.src = background;
                    await image.decode();
                    ctx.drawImage(image, 0, 0, output.width, output.height);
                }
                latest.current.printNow();
                ctx.globalCompositeOperation = "multiply";
                ctx.drawImage(source, 0, 0);
                return pngBlob(output, "Could not export this print.");
            },
        }),
        [],
    );

    useEffect(() => {
        const box = boxRef.current!;
        const canvas = canvasRef.current!;
        const gl = canvas.getContext("webgl2", {
            antialias: false,
            preserveDrawingBuffer: true,
        });
        const program = gl && link(gl);
        if (!gl || !program) return;
        gl.useProgram(program);
        const uniform = (name: string) => gl.getUniformLocation(program, name);
        // up to four plates: ink in red, which element in green
        const textures = [0, 1, 2, 3].map((i) => {
            const texture = gl.createTexture();
            gl.activeTexture(gl.TEXTURE0 + i);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 1, 1, 0, gl.RG, gl.UNSIGNED_BYTE, null);
            gl.uniform1i(uniform(`plate${i}`), i);
            return texture;
        });
        const ctx = document.createElement("canvas").getContext("2d")!;
        // kept between prints
        const colours: RGB[] = [];
        const hitMasks = [0, 1, 2, 3].map(() =>
            document.createElement("canvas").getContext("2d", { willReadFrequently: true })!,
        );
        let drums: [string, HTMLElement[]][] = [];
        const paperX = new Float32Array(4 * MEMBERS * 3);
        const paperY = new Float32Array(4 * MEMBERS * 3);
        const zooms = new Float32Array(4 * MEMBERS);
        const coverageValues = new Float32Array(4 * MEMBERS);
        let dirty: HTMLElement | "all" | null = null;
        let dpr = 1;

        const print = () => {
            const { ink, overlapModel, overlaps, seed } = latest.current;
            // one drum per ink
            const elements = [...box.querySelectorAll<HTMLElement>("[data-plate]")];
            const plates: [string, HTMLElement[]][] = [0, 1, 2, 3].map((i) => {
                const els = elements.filter((el) => Number(el.dataset.ink) === i);
                return [els[0] ? getComputedStyle(els[0]).color : "#ffffff", els];
            });
            const r = box.getBoundingClientRect();
            if (!r.width || !r.height) return;
            dpr = 900 / r.width;
            const w = 900;
            const h = 1080;
            const only = dirty;
            dirty = null;
            const same = (a: HTMLElement[], b?: HTMLElement[]) =>
                a.length === b?.length && a.every((el, k) => el === b[k]);
            const all =
                only === "all" ||
                canvas.width !== w ||
                canvas.height !== h ||
                plates.length !== drums.length ||
                plates.some(([, els], i) => !same(els, drums[i][1]));
            drums = plates;
            if (all) {
                canvas.width = ctx.canvas.width = w;
                canvas.height = ctx.canvas.height = h;
                colours.length = plates.length;
                paperX.fill(0);
                paperY.fill(0);
                zooms.fill(1);
                coverageValues.fill(1);
            }
            plates.forEach(([colour, els], i) => {
                if (!all && !els.includes(only as HTMLElement)) return;
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.fillStyle = "#000";
                ctx.fillRect(0, 0, w, h);
                els.forEach((el, k) => {
                    const m = Math.min(k, MEMBERS - 1);
                    // member index as green over red
                    ctx.fillStyle = `rgb(255 ${Math.round((m * 255) / (MEMBERS - 1))} 0)`;
                    const { paper, zoom } = draw(ctx, el, r, dpr);
                    const j = i * MEMBERS + m;
                    paperX.set(paper.slice(0, 3), j * 3);
                    paperY.set(paper.slice(3), j * 3);
                    zooms[j] = zoom;
                    coverageValues[j] = Number(el.dataset.coverage ?? 100) / 100;
                });
                gl.activeTexture(gl.TEXTURE0 + i);
                gl.bindTexture(gl.TEXTURE_2D, textures[i]);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, ctx.canvas);
                colours[i] = rgb(ctx, colour);
                const mask = hitMasks[i];
                mask.canvas.width = w / 4;
                mask.canvas.height = h / 4;
                mask.drawImage(ctx.canvas, 0, 0, w / 4, h / 4);
            });
            const pinned = Object.fromEntries(
                Object.entries(overlaps).map(([mask, colour]) => [mask, rgb(ctx, colour)]),
            );
            const density = [0, 1, 2, 3].map(
                (i) => Number(plates[i]?.[1][0]?.dataset.plate ?? 0) / 100,
            );
            gl.uniform1i(uniform("count"), plates.length);
            gl.uniform1i(uniform("seed"), seed);
            gl.uniform1f(uniform("dpr"), dpr);
            gl.uniform2f(uniform("size"), w, h);
            gl.uniform1f(uniform("grain"), ink.grain / 100);
            gl.uniform1f(uniform("chips"), ink.chips / 100);
            gl.uniform1f(uniform("edge"), edgeFrequency(ink));
            gl.uniform1f(uniform("bleed"), bleedScale(ink));
            gl.uniform1f(uniform("contrast"), edgeContrast(ink));
            gl.uniform1i(
                uniform("textureMode"),
                { fine: 0, soft: 1, screen: 2 }[ink.mode ?? "soft"],
            );
            gl.uniform1f(uniform("textureScale"), ink.scale ?? 1);
            gl.uniform1f(uniform("mottle"), (ink.mottle ?? ink.grain) / 100);
            gl.uniform1f(uniform("overprint"), (ink.overprint ?? 0) / 100);
            gl.uniform1f(uniform("spacing"), ink.spacing ?? 4);
            gl.uniform4fv(uniform("density"), density);
            gl.uniform1iv(
                uniform("members"),
                [0, 1, 2, 3].map((i) => plates[i]?.[1].length ?? 0),
            );
            gl.uniform3fv(uniform("paperX"), paperX);
            gl.uniform3fv(uniform("paperY"), paperY);
            gl.uniform1fv(uniform("zoom"), zooms);
            gl.uniform1fv(uniform("coverageValues"), coverageValues);
            gl.uniform3fv(
                uniform("palette"),
                buildPalette(colours, overlapModel, pinned)
                    .flat()
                    .map((v) => v / 255),
            );
            gl.viewport(0, 0, w, h);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            canvas.dataset.ready = "true";
            setPrinted(true);
            latest.current.onPrint?.();
        };

        // at most once a frame
        let frame = 0;
        let live = true;
        const reprint = (el?: HTMLElement) => {
            const only = el ?? "all";
            dirty = dirty === null || dirty === only ? only : "all";
            cancelAnimationFrame(frame);
            if (live) frame = requestAnimationFrame(print);
        };
        latest.current.reprint = reprint;
        latest.current.printNow = () => {
            dirty = "all";
            print();
        };
        latest.current.inked = (x, y) => {
            if (dirty !== null) {
                cancelAnimationFrame(frame);
                print();
            }
            const bounds = box.getBoundingClientRect();
            if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom)
                return [];
            const mx = Math.floor(((x - bounds.left) * 900) / bounds.width / 4),
                my = Math.floor(((y - bounds.top) * 1080) / bounds.height / 4);
            const hits: HTMLElement[] = [];
            drums.forEach(([, elements], i) => {
                if (!elements.length || Number(elements[0].dataset.plate) === 0) return;
                const { data } = hitMasks[i].getImageData(mx - 2, my - 2, 5, 5);
                let best = 0;
                for (let j = 4; j < data.length; j += 4) if (data[j] > data[best]) best = j;
                if (data[best] <= 64) return;
                const index = Math.round((data[best + 1] / data[best]) * (MEMBERS - 1));
                const hit = elements[Math.min(index, elements.length - 1)];
                if (Number(hit.dataset.coverage) > 0) hits.push(hit);
            });
            return hits.sort((a, b) =>
                a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : -1,
            );
        };
        latest.current.surface = (enabled) => {
            gl.uniform1i(uniform("surface"), enabled ? 1 : 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        const all = () => reprint();
        document.fonts.ready.then(all);
        document.fonts.addEventListener("loadingdone", all);
        const observer = new ResizeObserver(all);
        observer.observe(box);
        return () => {
            live = false;
            cancelAnimationFrame(frame);
            observer.disconnect();
            document.fonts.removeEventListener("loadingdone", all);
            textures.forEach((texture) => gl.deleteTexture(texture));
            gl.getAttachedShaders(program)?.forEach((shader) => gl.deleteShader(shader));
            gl.deleteProgram(program);
        };
    }, []);

    // every render
    useEffect(() => {
        latest.current = { ...latest.current, ink, onPrint, overlapModel, overlaps, seed };
        latest.current.reprint();
    });

    return (
        <div ref={boxRef} className={className}>
            <Printed.Provider value={printed}>{children}</Printed.Provider>
            <canvas
                ref={canvasRef}
                aria-hidden
                className="pointer-events-none absolute inset-0 size-full mix-blend-multiply"
            />
        </div>
    );
}
