"use client";
import { memo, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import clsx from "clsx";
import Moveable from "react-moveable";
import TransformFrame from "@/components/riso/transform-frame";
import { transformAbles } from "@/lib/riso/transform-badge";
import Overprint, { Plate, type PrintHandle } from "@/components/riso/overprint";
import {
    BLOCK,
    RING,
    SAWBLADE,
    TRIANGLE,
    CIRCLE,
    FLOWER,
    LEAF,
    SET_SQUARE,
    PEBBLE,
    LOOP,
} from "@/lib/riso/shapes";
import { backgroundUrl, typefaces } from "@/lib/print-assets";
import type { Element, Matrix, Recipe } from "@/lib/studio";

const forms = {
    block: BLOCK,
    ring: RING,
    saw: SAWBLADE,
    triangle: TRIANGLE,
    circle: CIRCLE,
    flower: FLOWER,
    leaf: LEAF,
    pebble: PEBBLE,
    loop: LOOP,
    square: SET_SQUARE,
};
const NUDGE: Partial<Record<string, [number, number]>> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};

function Stage({
    recipe,
    canvasWidth,
    selected,
    onSelect,
    onTransform,
    onText,
    clean,
    grid,
    view,
    printRef,
    onPrint,
}: {
    recipe: Recipe;
    canvasWidth: number;
    selected: string | null;
    onSelect: (id: string | null) => void;
    onTransform: (id: string, matrix: Matrix) => void;
    onText: (id: string, text: string) => void;
    clean: boolean;
    grid: boolean;
    view: number | null;
    printRef: React.RefObject<PrintHandle | null>;
    onPrint: () => void;
}) {
    const host = useRef<HTMLDivElement>(null);
    const [target, setTarget] = useState<HTMLElement | null>(null);
    // Text editing
    const [editing, setEditing] = useState<Element | null>(null);
    const textInput = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (editing) {
            textInput.current?.focus();
            textInput.current?.select();
        }
    }, [editing]);
    const moveable = useRef<Moveable>(null);
    const filter = `riso-transform-${useId().replace(/[^\w-]/g, "")}`;
    const [held, setHeld] = useState<string | null>(null);
    const press = useRef<HTMLElement[] | null>(null);
    const scaling = useRef<{
        last: number[] | null;
        ratio: number | null;
        intrinsic: number;
    }>({ last: null, ratio: null, intrinsic: 1 });
    useEffect(() => {
        const release = () => setHeld(null);
        const events = ["pointerup", "pointercancel", "blur"];
        for (const type of events) window.addEventListener(type, release);
        return () => {
            for (const type of events) window.removeEventListener(type, release);
        };
    }, []);
    useEffect(() => {
        const escape = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !(event.target instanceof HTMLInputElement))
                onSelect(null);
        };
        window.addEventListener("keydown", escape);
        return () => window.removeEventListener("keydown", escape);
    }, [onSelect]);
    const factor = canvasWidth / 900;
    const registration = (ink: number) => {
        const r = recipe.registration[ink];
        return new DOMMatrix()
            .translate(450 + r.x, 540 + r.y)
            .rotate(r.rotation)
            .translate(-450, -540);
    };
    useLayoutEffect(() => {
        setTarget(
            selected
                ? (host.current?.querySelector<HTMLElement>(`[data-element="${selected}"]`) ?? null)
                : null,
        );
        moveable.current?.updateRect();
    }, [selected, recipe, canvasWidth, view, editing]);
    const commit = (el: HTMLElement) => {
        const m = new DOMMatrix(el.style.transform);
        const determinant = m.a * m.d - m.b * m.c;
        if (!Number.isFinite(determinant) || determinant === 0) {
            printRef.current?.reprint();
            return;
        }
        const element = recipe.elements.find((e) => e.id === el.dataset.element)!;
        const raw = registration(element.ink)
            .inverse()
            .multiply(new DOMMatrix([m.a, m.b, m.c, m.d, m.e / factor, m.f / factor]));
        onTransform(element.id, [raw.a, raw.b, raw.c, raw.d, raw.e, raw.f]);
    };
    const place = (element: Element): React.CSSProperties => {
        const m = registration(element.ink).multiply(new DOMMatrix(element.matrix));
        return {
            position: "absolute",
            left: 0,
            top: 0,
            display: "block",
            lineHeight: 1.05,
            fontWeight: element.weight,
            fontFamily: typefaces[element.font]?.family ?? `"${element.font}"`,
            fontSize: element.size * factor,
            width: element.form === "text" ? "max-content" : element.size * factor,
            height: element.form === "text" ? undefined : element.size * factor,
            transformOrigin: "0 0",
            transform: `matrix(${m.a},${m.b},${m.c},${m.d},${m.e * factor},${m.f * factor})`,
            touchAction: "none",
        };
    };
    const start = (event: React.MouseEvent | React.TouchEvent) => {
        const hit = event.target as HTMLElement;
        if ("touches" in event && event.touches.length > 1) {
            // second finger pinches the canvas
            moveable.current?.stopDrag();
            setHeld(null);
            press.current = null;
            const element = recipe.elements.find((e) => e.id === selected);
            const node = host.current?.querySelector<HTMLElement>(`[data-element="${selected}"]`);
            if (node && element) node.style.transform = place(element).transform!;
            moveable.current?.updateRect();
            printRef.current?.reprint();
            return;
        }
        if (hit.closest(".moveable-control-box, .canvas-text-input")) return;
        textInput.current?.blur();
        const point = "touches" in event ? event.touches[0] : event;
        if (!point) return;
        const hits = printRef.current?.inked(point.clientX, point.clientY) ?? [];
        const current = hits.find((el) => el.dataset.element === selected);
        const fallback = !host.current?.querySelector("canvas[data-ready]")
            ? hit.closest<HTMLElement>("[data-element]")
            : null;
        const element = current ?? hits[0] ?? fallback;
        press.current = current ? hits : null;
        const editor = moveable.current;
        if (element && element !== target && editor) {
            // retarget, then forward the press
            const ready = editor.waitToChangeTarget();
            setTarget(element);
            void ready.then(() => editor.dragStart(event.nativeEvent, element));
        } else if (element && !element.contains(hit)) {
            editor?.dragStart(event.nativeEvent, element);
        }
        onSelect(element?.dataset.element ?? null);
    };
    return (
        <div
            className={clsx(
                "artboard relative isolate aspect-5/6 shrink-0 shadow-artboard",
                grid && "after:pointer-events-none after:absolute after:inset-0 after:print-grid",
            )}
            ref={host}
            style={{ backgroundColor: recipe.paper, width: canvasWidth }}
            aria-label="Print canvas"
            role="application"
            tabIndex={0}
            onKeyDown={(event) => {
                if (event.target instanceof HTMLInputElement) return;
                if (event.key === "Escape") {
                    onSelect(null);
                    return;
                }
                const element = recipe.elements.find((e) => e.id === selected);
                const nudge = NUDGE[event.key];
                if (!element || !nudge) return;
                event.preventDefault();
                const step = event.shiftKey ? 10 : 1;
                const matrix = [...element.matrix] as Matrix;
                matrix[4] += nudge[0] * step;
                matrix[5] += nudge[1] * step;
                onTransform(element.id, matrix);
            }}
            onMouseDown={start}
            onTouchStart={start}
            onDoubleClick={(event) => {
                if (
                    (event.target as HTMLElement).closest(
                        ".moveable-control-box, .canvas-text-input",
                    )
                )
                    return;
                const hits = printRef.current?.inked(event.clientX, event.clientY) ?? [];
                const hit =
                    hits.find((el) => el.dataset.element === selected) ??
                    hits[0] ??
                    (event.target as HTMLElement).closest<HTMLElement>("[data-element]");
                const element = recipe.elements.find((e) => e.id === hit?.dataset.element);
                if (element?.form === "text") {
                    onSelect(element.id);
                    press.current = null;
                    setEditing(element);
                }
            }}
            onPointerMove={(event) => {
                if ((event.target as HTMLElement).closest(".canvas-text-input")) return;
                if (event.buttons) return;
                const inked = printRef.current?.inked(event.clientX, event.clientY).length;
                event.currentTarget.style.cursor = inked ? "grab" : "";
            }}
        >
            <Image
                unoptimized
                src={backgroundUrl(recipe)}
                width={900}
                height={1080}
                alt=""
                className="pointer-events-none absolute inset-0 size-full"
            />
            <Overprint
                ref={printRef}
                onPrint={onPrint}
                className="print-engine absolute inset-0 overflow-hidden"
                ink={
                    clean
                        ? {
                              ...recipe.texture,
                              mode: "soft",
                              grain: 0,
                              chips: 0,
                              edgeSize: 0,
                              bleed: 0,
                              mottle: 0,
                              overprint: 100,
                          }
                        : recipe.texture
                }
                overlapModel={recipe.model}
                overlaps={recipe.overlaps}
                seed={recipe.seed}
            >
                {recipe.elements
                    .filter((e) => view === null || e.ink === view)
                    .map((element) => (
                        <Plate
                            key={element.id}
                            id={element.id}
                            inkIndex={element.ink}
                            coverage={element.id === editing?.id ? 0 : element.coverage}
                            color={recipe.inks[element.ink]}
                            density={clean ? 100 : recipe.densities[element.ink]}
                            shape={element.form === "text" ? undefined : forms[element.form]}
                            style={place(element)}
                        >
                            {element.text}
                        </Plate>
                    ))}
            </Overprint>
            {editing && recipe.elements.some((e) => e.id === editing.id) && (
                <input
                    key={editing.id}
                    ref={textInput}
                    className="canvas-text-input z-1 m-0 min-w-[1ch] cursor-text rounded-none border-0 p-0 outline outline-offset-2 outline-accent field-sizing-content"
                    aria-label="Edit canvas text"
                    defaultValue={editing.text}
                    maxLength={64}
                    style={{
                        ...place(editing),
                        width: "auto",
                        color: recipe.inks[editing.ink],
                        background: "transparent",
                    }}
                    onBlur={(event) => {
                        const text = event.currentTarget.value;
                        setEditing(null);
                        if (text !== editing.text) onText(editing.id, text);
                    }}
                    onKeyDown={(event) => {
                        event.stopPropagation();
                        if (event.nativeEvent.isComposing) return;
                        if (event.key === "Enter") {
                            event.preventDefault();
                            event.currentTarget.blur();
                            host.current?.focus();
                        } else if (event.key === "Escape") {
                            event.preventDefault();
                            event.currentTarget.value = editing.text;
                            event.currentTarget.blur();
                            host.current?.focus();
                        }
                    }}
                />
            )}
            <TransformFrame id={filter} held={held} />
            <Moveable
                ref={moveable}
                target={editing ? null : target}
                flushSync={flushSync}
                className="riso-box"
                ables={transformAbles}
                props={{
                    badge: target ? "ABCD"[Number(target.dataset.ink)] : "",
                    filter,
                }}
                draggable
                scalable
                rotatable
                origin={false}
                rotationPosition="none"
                rotateAroundControls
                renderDirections={["nw", "ne", "sw", "se"]}
                throttleDrag={0}
                throttleScale={0}
                throttleRotate={0}
                useResizeObserver
                onDragStart={() => setHeld("grabbing")}
                onScaleStart={(event) => {
                    const m = new DOMMatrix(event.target.style.transform);
                    scaling.current = {
                        // Moveable's scale is relative
                        last: [1, 1],
                        ratio: null,
                        intrinsic: Math.hypot(m.c, m.d) / Math.hypot(m.a, m.b),
                    };
                    setHeld(getComputedStyle(event.inputEvent.target).cursor);
                }}
                onBeforeScale={({ inputEvent, scale, setScale }) => {
                    const gesture = scaling.current;
                    gesture.last ??= scale;
                    if (!inputEvent?.shiftKey) gesture.ratio = null;
                    const ratio = inputEvent?.ctrlKey
                        ? gesture.intrinsic
                        : inputEvent?.shiftKey
                          ? (gesture.ratio ??= gesture.last[0] / gesture.last[1])
                          : null;
                    if (ratio) {
                        const x = Math.max(scale[0], scale[1] * ratio);
                        setScale([x, x / ratio]);
                        gesture.last = [x, x / ratio];
                    } else gesture.last = scale;
                }}
                onRotateStart={(event) => {
                    event.setFixedDirection([0, 0]);
                    setHeld(getComputedStyle(event.inputEvent.target).cursor);
                }}
                onDragEnd={({ isDrag }) => {
                    setHeld(null);
                    const hits = press.current;
                    press.current = null;
                    if (!isDrag && hits && hits.length > 1) {
                        const next = hits[(hits.indexOf(target!) + 1) % hits.length];
                        onSelect(next.dataset.element!);
                    }
                }}
                onScaleEnd={() => setHeld(null)}
                onRotateEnd={() => setHeld(null)}
                onDrag={(e) => {
                    e.target.style.transform = e.transform;
                    printRef.current?.reprint();
                }}
                onScale={(e) => {
                    if (Math.abs(e.scale[0]) < 0.1 || Math.abs(e.scale[1]) < 0.1) return;
                    // keeps the opposite corner fixed
                    e.target.style.transform = e.afterTransform;
                    printRef.current?.reprint();
                }}
                onRotate={(e) => {
                    e.target.style.transform = e.afterTransform;
                    printRef.current?.reprint();
                }}
                onRenderEnd={(e) => {
                    if (e.isDrag) commit(e.target as HTMLElement);
                }}
            />
        </div>
    );
}

export default memo(Stage);
