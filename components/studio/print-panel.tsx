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
            <div className="mb-3.5 flex items-center justify-between text-sm">
                Paper
                <ColorPicker
                    label="Paper colour"
                    value={recipe.paper}
                    onChange={(paper) => update((r) => ({ ...r, paper }))}
                />
            </div>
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
                <Field label="Background">
                    <Select
                        label="Background"
                        className="w-full"
                        value={recipe.background}
                        options={[
                            { value: "plain", label: "Paper" },
                            { value: "grid", label: "Grid" },
                            { value: "editorial", label: "Editorial" },
                        ]}
                        onChange={(background) => update((r) => ({ ...r, background }))}
                    />
                </Field>
            </Advanced>
            <button
                className="mt-4.5 flex h-9.25 w-full items-center justify-center gap-2.5 rounded-lg bg-muted text-sm text-secondary-foreground"
                onClick={() => update((r) => ({ ...r, seed: (r.seed % 99999) + 1 }))}
            >
                <ShuffleIcon size={18} />
                Pull another print
            </button>
        </ControlSection>
    );
}
