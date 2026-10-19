"use client";
import Image from "next/image";
import clsx from "clsx";
import { compositionNames, type Composition } from "@/lib/studio";
import { ControlSection } from "./controls";

export default function CompositionPanel({
    title,
    onChange,
}: {
    title: string;
    onChange: (name: Composition) => void;
}) {
    return (
        <ControlSection title="Starting points" index="01">
            <div className="print-presets grid grid-cols-4 gap-x-2 gap-y-3">
                {compositionNames.map((name, i) => (
                    <button
                        key={name}
                        className="min-w-0 text-left text-2xs"
                        aria-pressed={title === name}
                        onClick={() => onChange(name)}
                    >
                        <Image
                            src={`/previews/${i}.webp`}
                            width={120}
                            height={144}
                            alt=""
                            loading="eager"
                            unoptimized
                            className={clsx(
                                "mb-1.25 aspect-5/6 h-auto w-full rounded-lg border border-border bg-muted object-cover",
                                title === name && "outline-2 outline-offset-1 outline-accent",
                            )}
                        />
                        <span className="block min-h-7">{name}</span>
                    </button>
                ))}
            </div>
        </ControlSection>
    );
}
