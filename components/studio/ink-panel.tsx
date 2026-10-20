"use client";
import clsx from "clsx";
import { palettes, type Recipe } from "@/lib/studio";
import { ColorPicker } from "./color-picker";
import { ControlSection } from "./controls";
import type { UpdateRecipe } from "@/lib/use-recipe";
export default function InkPanel({ recipe, update }: { recipe: Recipe; update: UpdateRecipe }) {
    return (
        <ControlSection title="Inks" index="02">
            <div className="mb-3.5 grid grid-cols-4 gap-2.5">
                {palettes.map((p) => {
                    const chosen = p.colors.every((c, i) => recipe.inks[i] === c);
                    return (
                        <button
                            key={p.name}
                            className="text-left"
                            aria-label={`${p.name} palette`}
                            aria-pressed={chosen}
                            onClick={() =>
                                update((r) => ({ ...r, inks: [...p.colors], overlaps: {} }))
                            }
                        >
                            <span className="flex rounded-lg overflow-hidden ring-2 ring-foreground/10">
                                {p.colors.map((c) => (
                                    <i
                                        key={c}
                                        className="size-6 max-phone:size-5.5"
                                        style={{ background: c }}
                                    />
                                ))}
                            </span>
                            <small
                                className={clsx(
                                    "text-xs",
                                    chosen ? "text-accent" : "text-muted-foreground",
                                )}
                            >
                                {p.name}
                            </small>
                        </button>
                    );
                })}
            </div>
            <div className="grid grid-cols-2 gap-x-3.5 gap-y-2">
                {recipe.inks.map((ink, i) => (
                    <div key={"ABCD"[i]} className="flex items-center gap-3 text-sm leading-none">
                        <ColorPicker
                            label={`Ink ${"ABCD"[i]} colour`}
                            value={ink}
                            onChange={(hex) =>
                                update((r) => ({
                                    ...r,
                                    inks: r.inks.map((c, j) => (i === j ? hex : c)),
                                }))
                            }
                        />
                        <span>{"ABCD"[i]}</span>
                        <span className="text-sm text-muted-foreground tabular-nums font-light">
                            {ink}
                        </span>
                    </div>
                ))}
            </div>
        </ControlSection>
    );
}
