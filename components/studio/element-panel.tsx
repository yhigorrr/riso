"use client";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { CopyIcon } from "@phosphor-icons/react/dist/csr/Copy";
import { TrashIcon } from "@phosphor-icons/react/dist/csr/Trash";
import clsx from "clsx";
import { element, formNames, type Element, type Form, type Recipe } from "@/lib/studio";
import { loadRecipeFonts, typefaces } from "@/lib/print-assets";
import {
    Advanced,
    ControlSection,
    DimensionInput,
    Field,
    IconButton,
    Select,
    Slider,
    TextButton,
    TextInput,
} from "./controls";
import type { UpdateRecipe } from "@/lib/use-recipe";
import { toast } from "sonner";

export default function ElementPanel({
    recipe,
    update,
    selected,
    select,
}: {
    recipe: Recipe;
    update: UpdateRecipe;
    selected: string | null;
    select: (id: string | null) => void;
}) {
    const [form, setForm] = useState<Form>("text");
    const fontInput = useRef<HTMLInputElement>(null);
    const active = recipe.elements.find((e) => e.id === selected);
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
    const measure = useCallback(() => {
        if (!active) return { width: 0, height: 0 };
        const board = document.querySelector<HTMLElement>(".artboard");
        const node = board?.querySelector<HTMLElement>(`[data-element="${active.id}"]`);
        if (node) {
            const style = getComputedStyle(node);
            const factor = (board?.getBoundingClientRect().width ?? 900) / 900;
            return {
                width: parseFloat(style.width) / factor,
                height: parseFloat(style.height) / factor,
            };
        }
        if (active.form !== "text") return { width: active.size, height: active.size };
        const context = document.createElement("canvas").getContext("2d");
        if (context)
            context.font = `${active.weight} ${active.size}px ${typefaces[active.font]?.family ?? `"${active.font}"`}`;
        return {
            width: context?.measureText(active.text).width ?? active.size,
            height: active.size * 1.05,
        };
    }, [active]);
    useLayoutEffect(() => {
        const sync = () => setDimensions(measure());
        sync();
        document.fonts.addEventListener("loadingdone", sync);
        return () => document.fonts.removeEventListener("loadingdone", sync);
    }, [measure]);
    const inkCount = (ink: number) => recipe.elements.filter((e) => e.ink === ink).length;
    const change = (patch: Partial<Element>, centered = false) => {
        if (active && centered) {
            // Transform centre
            const bounds = measure();
            const cx = bounds.width / 2;
            const cy = bounds.height / 2;
            const ratio = (patch.size ?? active.size) / active.size;
            const matrix = [...(patch.matrix ?? active.matrix)] as Element["matrix"];
            const [a, b, c, d, x, y] = active.matrix;
            matrix[4] = x + a * cx + c * cy - (matrix[0] * cx + matrix[2] * cy) * ratio;
            matrix[5] = y + b * cx + d * cy - (matrix[1] * cx + matrix[3] * cy) * ratio;
            patch = { ...patch, matrix };
        }
        update((r) => ({
            ...r,
            elements: r.elements.map((e) => (e.id === selected ? { ...e, ...patch } : e)),
        }));
    };
    const add = () => {
        const e = element(
            crypto.randomUUID(),
            form,
            "TYPE",
            [0, 1, 2, 3].find((i) => inkCount(i) < 16) ?? 0,
            200,
            200,
            form === "text" ? 130 : 260,
        );
        update((r) => ({ ...r, elements: [...r.elements, e] }));
        select(e.id);
    };
    async function upload(file?: File) {
        if (!file || !active) return;
        try {
            if (file.size > 4_000_000 || recipe.fonts.length >= 8)
                throw new Error("Use a font under 4 MB; up to eight fonts per print.");
            const data = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result));
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
            const font = {
                id: `custom-${crypto.randomUUID()}`,
                name: file.name,
                data,
            };
            const next = {
                ...recipe,
                fonts: [...recipe.fonts, font],
                elements: recipe.elements.map((e) =>
                    e.id === active.id ? { ...e, font: font.id } : e,
                ),
            };
            await loadRecipeFonts(next);
            update(next);
            toast("Font added.");
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not load font.");
        }
    }
    return (
        <>
            <ControlSection title="Layers" index={`${recipe.elements.length} / 48`}>
                <div className="element-list flex flex-col gap-0.75">
                    {recipe.elements.map((e) => (
                        <button
                            key={e.id}
                            className={clsx(
                                "flex min-h-8.75 items-center gap-2.25 rounded-lg px-2.25 text-left",
                                selected === e.id && "bg-accent/10",
                            )}
                            aria-pressed={selected === e.id}
                            onClick={() => select(e.id)}
                        >
                            <i
                                className="size-2.25 shrink-0 rounded-full"
                                style={{ background: recipe.inks[e.ink] }}
                            />
                            <span className="truncate">
                                {e.form === "text" ? e.text : formNames[e.form]}
                            </span>
                            <small className="ml-auto text-xs text-muted-foreground">
                                {"ABCD"[e.ink]}
                            </small>
                        </button>
                    ))}
                </div>
                <div className="mt-3.5 flex gap-3.75">
                    <Select
                        label="New element"
                        value={form}
                        options={(Object.entries(formNames) as [Form, string][]).map(
                            ([value, label]) => ({ value, label }),
                        )}
                        onChange={setForm}
                    />
                    <IconButton
                        label="Add element"
                        onClick={add}
                        disabled={recipe.elements.length >= 48}
                    >
                        <PlusIcon size={20} />
                    </IconButton>
                </div>
            </ControlSection>
            {active && (
                <ControlSection
                    title={formNames[active.form]}
                    actions={
                        <div className="flex">
                            <IconButton
                                label="Duplicate element"
                                disabled={
                                    recipe.elements.length >= 48 || inkCount(active.ink) >= 16
                                }
                                onClick={() => {
                                    const [a, b, c, d, x, y] = active.matrix;
                                    const copy: Element = {
                                        ...active,
                                        id: crypto.randomUUID(),
                                        matrix: [a, b, c, d, x + 20, y + 20],
                                    };
                                    update((r) => ({ ...r, elements: [...r.elements, copy] }));
                                    select(copy.id);
                                }}
                            >
                                <CopyIcon size={18} />
                            </IconButton>
                            <IconButton
                                label="Delete element"
                                disabled={recipe.elements.length === 1}
                                onClick={() => {
                                    update((r) => ({
                                        ...r,
                                        elements: r.elements.filter((e) => e.id !== selected),
                                    }));
                                    select(null);
                                }}
                            >
                                <TrashIcon size={18} />
                            </IconButton>
                        </div>
                    }
                >
                    {active.form === "text" && (
                        <>
                            <Field label="Text">
                                <TextInput
                                    value={active.text}
                                    maxLength={64}
                                    onChange={(e) => {
                                        const text = e.target.value;
                                        update(
                                            (r) => ({
                                                ...r,
                                                elements: r.elements.map((el) =>
                                                    el.id === selected ? { ...el, text } : el,
                                                ),
                                            }),
                                            `text-${selected}`,
                                        );
                                    }}
                                />
                            </Field>
                            <Field label="Typeface">
                                <Select
                                    label="Typeface"
                                    className="w-full"
                                    value={active.font}
                                    options={[
                                        ...Object.entries(typefaces).map(([value, { label }]) => ({
                                            value,
                                            label,
                                        })),
                                        ...recipe.fonts.map((f) => ({
                                            value: f.id,
                                            label: f.name,
                                        })),
                                    ]}
                                    onChange={(font) => change({ font })}
                                />
                            </Field>
                            <input
                                hidden
                                ref={fontInput}
                                type="file"
                                accept=".woff,.woff2,.ttf,.otf"
                                onChange={(e) => {
                                    void upload(e.target.files?.[0]);
                                    e.target.value = "";
                                }}
                            />
                            <Slider
                                label="Weight"
                                value={active.weight}
                                min={100}
                                max={900}
                                step={100}
                                onChange={(weight) => change({ weight })}
                            />
                        </>
                    )}
                    <div className="mt-4.5 flex gap-2.5">
                        {recipe.inks.map((c, i) => (
                            <button
                                key={"ABCD"[i]}
                                aria-label={`Assign ink ${"ABCD"[i]}`}
                                disabled={active.ink !== i && inkCount(i) >= 16}
                                aria-pressed={active.ink === i}
                                className={clsx(
                                    "size-8 rounded-full text-xs text-background text-shadow-chip",
                                    active.ink === i &&
                                        "outline outline-offset-3 outline-foreground",
                                )}
                                style={{ background: c }}
                                onClick={() => change({ ink: i })}
                            >
                                {"ABCD"[i]}
                            </button>
                        ))}
                    </div>
                    <div className="grid grid-cols-2 gap-3" key={active.id}>
                        {(
                            [
                                ["Width (X)", 0, "width"],
                                ["Height (Y)", 2, "height"],
                            ] as const
                        ).map(([label, index, side]) => (
                            <DimensionInput
                                key={label}
                                label={label}
                                value={
                                    dimensions[side] *
                                    Math.hypot(active.matrix[index], active.matrix[index + 1])
                                }
                                onChange={(value) => {
                                    const matrix = [...active.matrix] as Element["matrix"];
                                    const factor =
                                        value /
                                        (measure()[side] *
                                            Math.hypot(matrix[index], matrix[index + 1]));
                                    matrix[index] *= factor;
                                    matrix[index + 1] *= factor;
                                    const determinant =
                                        matrix[0] * matrix[3] - matrix[1] * matrix[2];
                                    if (
                                        matrix.every(Number.isFinite) &&
                                        Number.isFinite(determinant) &&
                                        determinant !== 0
                                    )
                                        change({ matrix }, true);
                                }}
                            />
                        ))}
                    </div>
                    <Slider
                        label="Ink strength"
                        value={active.coverage}
                        onChange={(coverage) => change({ coverage })}
                    />
                    <Slider
                        label="Rotation"
                        value={(Math.atan2(active.matrix[1], active.matrix[0]) * 180) / Math.PI}
                        min={-180}
                        max={180}
                        onChange={(v) => {
                            const old = Math.atan2(active.matrix[1], active.matrix[0]);
                            const angle = (v * Math.PI) / 180 - old;
                            const [a, b, c, d, x, y] = active.matrix;
                            change(
                                {
                                    matrix: [
                                        Math.cos(angle) * a - Math.sin(angle) * b,
                                        Math.sin(angle) * a + Math.cos(angle) * b,
                                        Math.cos(angle) * c - Math.sin(angle) * d,
                                        Math.sin(angle) * c + Math.cos(angle) * d,
                                        x,
                                        y,
                                    ],
                                },
                                true,
                            );
                        }}
                    />
                    <Advanced label="Placement">
                        {(
                            [
                                ["Horizontal", 4],
                                ["Vertical", 5],
                            ] as const
                        ).map(([label, index]) => (
                            <Slider
                                key={label}
                                label={label}
                                value={active.matrix[index]}
                                min={-900}
                                max={1800}
                                onChange={(v) => {
                                    const matrix = [...active.matrix] as Element["matrix"];
                                    matrix[index] = v;
                                    change({ matrix });
                                }}
                            />
                        ))}
                        <div className="mt-3.5">
                            <TextButton onClick={() => change({ matrix: [1, 0, 0, 1, 200, 200] })}>
                                Reset
                            </TextButton>
                        </div>
                    </Advanced>
                </ControlSection>
            )}
        </>
    );
}
