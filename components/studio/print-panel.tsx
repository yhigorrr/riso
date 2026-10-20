"use client";
import { ShuffleIcon } from "@phosphor-icons/react/dist/csr/Shuffle";
import { textures, type Recipe } from "@/lib/studio";
import { Advanced, ControlSection, Field, Segments, Select, Slider } from "./controls";
import { ColorPicker } from "./color-picker";
import type { UpdateRecipe } from "@/lib/use-recipe";

export default function PrintPanel({ recipe, update }: { recipe: Recipe; update: UpdateRecipe }) {
    const change = (key: keyof Recipe["texture"], value: number | string) =>
        update((r) => ({ ...r, texture: { ...r.texture, [key]: value } }));
    const texture = JSON.stringify(recipe.texture);
    const finish =
        Object.entries(textures).find(([, preset]) => JSON.stringify(preset) === texture)?.[0] ??
        null;
    return (
        <ControlSection title="Impression" index="03">
            <p className="mb-2.5 text-sm">Paper</p>
            <div className="mb-5 flex items-center gap-2">
                <Select
                    label="Background"
                    value={recipe.background}
                    options={[
                        { value: "plain", label: "Plain" },
                        { value: "grid", label: "Grid" },
                    ]}
                    onChange={(background) => update((r) => ({ ...r, background }))}
                />
                <div className="grid size-9 place-items-center rounded-xl ">
                    <ColorPicker
                        label="Paper colour"
                        value={recipe.paper}
                        onChange={(paper) => update((r) => ({ ...r, paper }))}
                        size="md"
                    />
                </div>
                {recipe.background === "grid" && (
                    <div className="grid size-9 place-items-center rounded-xl ">
                        <ColorPicker
                            label="Grid colour"
                            value={recipe.gridColor}
                            onChange={(gridColor) => update((r) => ({ ...r, gridColor }))}
                            size="md"
                        />
                    </div>
                )}
            </div>
            <label htmlFor="print-finish" className="text-sm mb-2.5 block">
                Print finish
            </label>
            <Segments
                label="Print finish"
                value={finish}
                options={Object.keys(textures)}
                onChange={(name) => {
                    if (name)
                        update((r) => ({
                            ...r,
                            texture: { ...textures[name as keyof typeof textures] },
                        }));
                }}
            />
            <Slider
                label="Grain"
                value={recipe.texture.grain}
                onChange={(v) => change("grain", v)}
            />
            <Slider
                label="Ink variation"
                value={recipe.texture.mottle}
                onChange={(v) => change("mottle", v)}
            />
            {recipe.texture.mode === "screen" && (
                <Slider
                    label="Screen spacing"
                    value={recipe.texture.spacing}
                    min={1}
                    max={12}
                    step={0.25}
                    onChange={(v) => change("spacing", v)}
                />
            )}
            <Advanced label="Fine tune">
                <Field label="Texture">
                    <Select
                        label="Texture"
                        className="w-full"
                        value={recipe.texture.mode}
                        options={[
                            { value: "soft", label: "Soft grain" },
                            { value: "fine", label: "Fine grain" },
                            { value: "screen", label: "Halftone" },
                        ]}
                        onChange={(mode) => change("mode", mode)}
                    />
                </Field>
                <Slider
                    label="Texture scale"
                    value={recipe.texture.scale}
                    min={0.25}
                    max={4}
                    step={0.05}
                    onChange={(v) => change("scale", v)}
                />
                {(
                    [
                        ["chips", "Chips"],
                        ["bleed", "Edge bleed"],
                        ["edgeSize", "Edge size"],
                        ["overprint", "Overprint"],
                    ] as const
                ).map(([key, label]) => (
                    <Slider
                        key={key}
                        label={label}
                        value={recipe.texture[key]}
                        onChange={(v) => change(key, v)}
                    />
                ))}
                <div className="grid grid-cols-2 gap-3">
                    <div className="my-3.5 flex flex-col gap-1.5 text-sm">
                        Print
                        <button
                            type="button"
                            className="flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-muted text-secondary-foreground border border-foreground/10"
                            onClick={() => update((r) => ({ ...r, seed: (r.seed % 99999) + 1 }))}
                        >
                            <ShuffleIcon size={16} />
                            Shuffle
                        </button>
                    </div>
                </div>
            </Advanced>
        </ControlSection>
    );
}
