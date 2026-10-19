"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { CaretDownIcon } from "@phosphor-icons/react/dist/csr/CaretDown";
import { CheckIcon } from "@phosphor-icons/react/dist/csr/Check";
import clsx from "clsx";
import { PANEL_EASE } from "@/lib/ease";
import { ScrollArea } from "@/components/shared/scroll-area";

// Block slider
const PAD = 12;
const MAX_STEPS = 20;
const SPRING = { type: "spring", stiffness: 500, damping: 30 } as const;
const at = (fraction: number, offset = 0) =>
    `calc(${PAD}px + ${fraction} * (100% - ${2 * PAD}px) + ${offset}px)`;

// Segments
const PILL_EASE = [0.65, 0, 0.35, 1] as const;

export function ControlSection({
    title,
    index,
    actions,
    children,
}: {
    title: string;
    index?: string;
    actions?: ReactNode;
    children: ReactNode;
}) {
    return (
        <section className="border-b border-border py-5.25">
            <div className="mb-3.5 flex items-center justify-between">
                <h2 className="font-medium">{title}</h2>
                {index && (
                    <span className="text-2xs text-muted-foreground tabular-nums">{index}</span>
                )}
                {actions}
            </div>
            {children}
        </section>
    );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
    return (
        <label className="my-3.5 flex flex-col gap-1.5 text-sm">
            {label}
            {children}
        </label>
    );
}

export function TextInput(
    props: React.InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> },
) {
    return (
        <input
            className="h-8.75 w-full min-w-0 rounded-lg border border-border bg-muted px-2 text-xl"
            {...props}
        />
    );
}

export function TextButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <button
            type="button"
            className="inline-flex items-center gap-1.5 py-1 text-xs text-muted-foreground hover:text-accent"
            {...props}
        />
    );
}

export function Advanced({ label, children }: { label: string; children: ReactNode }) {
    return (
        <details className="group/advanced mt-4">
            <summary className="py-0.75 text-xs text-muted-foreground group-open/advanced:text-accent">
                {label}
            </summary>
            {children}
        </details>
    );
}

export function DimensionInput({
    label,
    value,
    onChange,
}: {
    label: string;
    value: number;
    onChange: (value: number) => void;
}) {
    const input = useRef<HTMLInputElement>(null);
    const formatted = String(Math.round(value * 10000) / 10000);
    useEffect(() => {
        if (input.current) input.current.value = formatted;
    }, [formatted]);
    return (
        <Field label={label}>
            <TextInput
                ref={input}
                type="number"
                step="any"
                defaultValue={formatted}
                onBlur={(e) => {
                    const next = e.currentTarget.valueAsNumber;
                    if (Number.isFinite(next) && next > 0 && next !== value) onChange(next);
                    else e.currentTarget.value = formatted;
                }}
                onKeyDown={(e) => {
                    if (e.key === "Escape") e.currentTarget.value = formatted;
                    if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
                }}
            />
        </Field>
    );
}

export function IconButton({
    label,
    above,
    children,
    ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    label: string;
    above?: boolean;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            className={clsx(
                "group/tip relative inline-grid size-8 shrink-0 place-items-center rounded-lg hover:bg-foreground/5",
                props["aria-pressed"] === true && "bg-accent/15 text-accent",
            )}
            aria-label={label}
            title={label}
            {...props}
        >
            {children}
            <span
                className={clsx(
                    "pointer-events-none invisible absolute right-0 z-20 rounded-sm bg-foreground px-2 py-1.25 text-xs whitespace-nowrap text-background opacity-0 transition-opacity duration-120 group-hover/tip:visible group-hover/tip:opacity-100 group-hover/tip:delay-350 group-focus-visible/tip:visible group-focus-visible/tip:opacity-100 group-focus-visible/tip:delay-350 max-phone:hidden",
                    above ? "bottom-[calc(100%+7px)]" : "top-[calc(100%+7px)]",
                )}
                role="tooltip"
            >
                {label}
            </span>
        </button>
    );
}
export function Slider({
    label,
    value,
    onChange,
    min = 0,
    max = 100,
    step = 1,
    unit = "",
    interval,
}: {
    label: string;
    value: number;
    onChange: (n: number) => void;
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
    interval?: number;
}) {
    const id = useId();
    const [hovered, setHovered] = useState<number | null>(null);
    const steps = Math.round((max - min) / step);
    const count = Math.min(steps, MAX_STEPS);
    const every = interval ?? (count > 10 ? 2 : 1);
    const slot = count - (count % every || every);
    const half = every / count / 2;
    const fraction = Math.min(1, Math.max(0, (value - min) / (max - min)));
    const ticks = Array.from({ length: count + 1 }, (_, i) => i).filter(
        (i) => (i % every === 0 || i === count) && i !== slot,
    );
    const tickWidth = Math.round(2 * devicePixelRatio) / devicePixelRatio;
    const handleWidth = Math.round(3 * devicePixelRatio) / devicePixelRatio;
    return (
        <div className="mt-4.25 grid gap-2 text-sm">
            <label htmlFor={id}>{label}</label>
            <div className="group/slider relative h-10 overflow-hidden rounded-2xl bg-muted has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
                <motion.span
                    className="absolute top-0 left-0 h-full rounded-r-2xl bg-foreground/10 transition-colors duration-150 group-hover/slider:bg-accent"
                    initial={false}
                    animate={{ width: at(fraction, PAD) }}
                    transition={SPRING}
                />
                {ticks.map((i) => {
                    const current = Math.abs(i / count - fraction) < 0.25 / count;
                    return (
                        <span
                            key={i}
                            className={clsx(
                                "pointer-events-none absolute top-1/2 rounded-full transition-[height,margin,background-color] duration-150 ease-out",
                                current ? "bg-transparent" : "bg-foreground/20",
                                !current &&
                                    i / count < fraction &&
                                    "group-hover/slider:bg-background/50",
                                i === hovered ? "-mt-1.75 h-3.5" : "-mt-0.75 h-1.5",
                            )}
                            style={{ left: at(i / count, -tickWidth / 2), width: tickWidth }}
                        />
                    );
                })}
                <output
                    htmlFor={id}
                    className="pointer-events-none absolute inset-y-0 z-1 flex w-0 items-center justify-center"
                    style={{ left: at(slot / count) }}
                >
                    <span
                        className={clsx(
                            "text-lg font-semibold whitespace-nowrap tabular-nums transition-colors duration-150",
                            fraction >= slot / count - half
                                ? "text-foreground/40 group-hover/slider:text-background/80"
                                : "text-foreground/80",
                        )}
                    >
                        {Math.round(value * 10) / 10}
                        {unit}
                    </span>
                </output>
                <motion.span
                    className={clsx(
                        "pointer-events-none absolute top-1/2 -mt-2.5 h-5 rounded-full bg-foreground/80 transition-[background-color,opacity] duration-150 group-hover/slider:bg-background/80",
                        Math.abs(fraction - slot / count) < half && "opacity-0",
                    )}
                    initial={false}
                    animate={{ left: at(fraction, -handleWidth / 2) }}
                    style={{ width: handleWidth }}
                    transition={SPRING}
                />
                <input
                    id={id}
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    className="absolute inset-0 m-0 size-full cursor-grab touch-pan-y appearance-none opacity-0 thumb:h-10 thumb:w-6 thumb:appearance-none thumb:border-0"
                    onChange={(e) => onChange(Number(e.target.value))}
                    onPointerMove={(e) => {
                        if (e.pointerType !== "mouse") return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        const f = (e.clientX - rect.left - PAD) / (rect.width - 2 * PAD);
                        const tick =
                            Math.round((Math.min(1, Math.max(0, f)) * count) / every) * every;
                        setHovered(Math.min(tick, count));
                    }}
                    onPointerLeave={() => setHovered(null)}
                />
            </div>
        </div>
    );
}
export function Segments<T extends string | number | null>({
    label,
    value,
    options,
    onChange,
    render = (option) => option,
    optionLabel,
    onCanvas,
}: {
    label: string;
    value: T;
    options: readonly T[];
    onChange: (v: T) => void;
    render?: (option: T) => ReactNode;
    optionLabel?: (option: T) => string | undefined;
    onCanvas?: boolean;
}) {
    const list = useRef<HTMLDivElement>(null);
    const [pill, setPill] = useState({ x: 0, width: 0 });
    const index = options.indexOf(value);
    useLayoutEffect(() => {
        const el = list.current!;
        const measure = () => {
            const tab = el.querySelectorAll("button")[index];
            if (tab) setPill({ x: tab.offsetLeft, width: tab.offsetWidth });
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, [index, options.length]);
    return (
        <div
            ref={list}
            className={clsx(
                "relative isolate grid grid-flow-col gap-1 rounded-2xl p-1",
                onCanvas
                    ? "auto-cols-auto bg-foreground/5 max-phone:w-full max-phone:auto-cols-fr max-phone:gap-0.5"
                    : "auto-cols-fr bg-muted",
            )}
            role="group"
            aria-label={label}
        >
            {options.map((option) => (
                <button
                    key={String(option)}
                    type="button"
                    aria-label={optionLabel?.(option)}
                    aria-pressed={value === option}
                    className={clsx(
                        "inline-flex min-h-7.5 items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm whitespace-nowrap active:transform-none",
                        onCanvas && "max-phone:gap-1 max-phone:px-1.25 max-phone:text-2xs",
                    )}
                    onClick={() => onChange(option)}
                >
                    {render(option)}
                </button>
            ))}
            <motion.span
                className="absolute top-1 bottom-1 left-0 -z-1 rounded-xl bg-background shadow-pill"
                initial={false}
                animate={{ x: pill.x, width: pill.width, opacity: index < 0 ? 0 : 1 }}
                transition={{ duration: 0.3, ease: PILL_EASE }}
            />
        </div>
    );
}
export function Select<T extends string>({
    label,
    value,
    options,
    onChange,
    className,
}: {
    label: string;
    value: T;
    options: readonly { value: T; label: string }[];
    onChange: (v: T) => void;
    className?: string;
}) {
    return (
        <SelectPrimitive.Root value={value} onValueChange={(v) => onChange(v as T)}>
            <SelectPrimitive.Trigger
                className={clsx(
                    "flex h-9 items-center justify-between gap-2 rounded-2xl bg-muted pr-3 pl-3.5 text-left whitespace-nowrap",
                    className,
                )}
                aria-label={label}
                data-value={value}
            >
                {/* stacked labels size the trigger */}
                <span className="grid">
                    {options.map((option) => (
                        <span
                            key={option.value}
                            className={clsx(
                                "col-start-1 row-start-1",
                                option.value !== value && "invisible",
                            )}
                        >
                            {option.label}
                        </span>
                    ))}
                </span>
                <SelectPrimitive.Icon className="flex opacity-40">
                    <CaretDownIcon size={14} />
                </SelectPrimitive.Icon>
            </SelectPrimitive.Trigger>
            <SelectPrimitive.Portal>
                <SelectPrimitive.Content
                    className="z-50 w-(--radix-select-trigger-width)"
                    position="popper"
                    side="bottom"
                    sideOffset={4}
                >
                    <motion.div
                        className="origin-(--radix-select-content-transform-origin) rounded-2xl bg-muted/90 p-1 backdrop-blur-md"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.2, ease: PANEL_EASE }}
                    >
                        <SelectPrimitive.Viewport>
                            <ScrollArea className="max-h-[min(16rem,calc(var(--radix-select-content-available-height)-0.5rem))]">
                                {options.map((option) => (
                                    <SelectPrimitive.Item
                                        key={option.value}
                                        value={option.value}
                                        className={clsx(
                                            "relative flex h-7.5 cursor-pointer items-center rounded-xl pr-8 pl-2.5 whitespace-nowrap outline-none select-none transition-colors duration-150 not-first:mt-0.5",
                                            option.value === value
                                                ? "bg-foreground/80 text-background"
                                                : "hover:bg-foreground/8 focus:bg-foreground/8",
                                        )}
                                    >
                                        <SelectPrimitive.ItemText>
                                            {option.label}
                                        </SelectPrimitive.ItemText>
                                        <SelectPrimitive.ItemIndicator className="absolute right-2.5 flex">
                                            <CheckIcon size={14} />
                                        </SelectPrimitive.ItemIndicator>
                                    </SelectPrimitive.Item>
                                ))}
                            </ScrollArea>
                        </SelectPrimitive.Viewport>
                    </motion.div>
                </SelectPrimitive.Content>
            </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
    );
}
