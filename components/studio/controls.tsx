"use client";
import {
    Children,
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Button as AriaButton, Group, Input, Label, NumberField } from "react-aria-components";
import { CaretDownIcon } from "@phosphor-icons/react/dist/csr/CaretDown";
import { CaretUpIcon } from "@phosphor-icons/react/dist/csr/CaretUp";
import { CaretRightIcon } from "@phosphor-icons/react/dist/csr/CaretRight";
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

// Advanced reveal
const REVEAL: Variants = {
    shown: { transition: { staggerChildren: 0.025 } },
    exit: { opacity: 0, transition: { duration: 0.12, ease: "easeOut" } },
};
const REVEAL_ITEM: Variants = {
    hidden: { opacity: 0, transform: "translateY(-6px)" },
    shown: {
        opacity: 1,
        transform: "translateY(0px)",
        transition: { duration: 0.24, ease: PANEL_EASE },
    },
};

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
        <>
            <section className="py-5.25">
                <div className="mb-3.5 flex items-center justify-between">
                    <h2 className="font-bold">{title}</h2>
                    {actions}
                </div>
                {children}
            </section>
            <Separator />
        </>
    );
}

export function Separator({ vertical }: { vertical?: boolean }) {
    return (
        <div
            role="separator"
            aria-orientation={vertical ? "vertical" : "horizontal"}
            className={clsx(
                "shrink-0 border-border",
                vertical ? "mx-2 h-4.5 w-0 border-l" : "h-0 w-full border-t",
            )}
        />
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
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm text-foreground hover:bg-foreground/5"
            {...props}
        />
    );
}

export function Advanced({ label, children }: { label: string; children: ReactNode }) {
    const id = useId();
    const [open, setOpen] = useState(false);
    return (
        <div className="mt-4">
            <button
                type="button"
                className="flex items-center gap-1.5 py-1 text-sm"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen(!open)}
            >
                <CaretRightIcon
                    size={12}
                    className={clsx(
                        "transition-transform duration-200 ease-out",
                        open && "rotate-90",
                    )}
                />
                <span className="">{label}</span>
            </button>
            <AnimatePresence>
                {open && (
                    <motion.div
                        id={id}
                        variants={REVEAL}
                        initial="hidden"
                        animate="shown"
                        exit="exit"
                    >
                        {Children.toArray(children).map((child, i) => (
                            <motion.div key={i} variants={REVEAL_ITEM}>
                                {child}
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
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
    // Shift steps by 10
    const [shift, setShift] = useState(false);
    useEffect(() => {
        const track = (event: KeyboardEvent) => setShift(event.shiftKey);
        window.addEventListener("keydown", track);
        window.addEventListener("keyup", track);
        return () => {
            window.removeEventListener("keydown", track);
            window.removeEventListener("keyup", track);
        };
    }, []);
    return (
        <NumberField
            className="my-3.5 flex flex-col gap-1.5 text-sm"
            value={value}
            step={shift ? 10 : undefined}
            commitBehavior="validate"
            validationBehavior="aria"
            formatOptions={{ maximumFractionDigits: 1, useGrouping: false }}
            onChange={(next) => {
                if (Number.isFinite(next) && next > 0 && Math.abs(next - value) >= 0.05)
                    onChange(next);
            }}
        >
            <Label>{label}</Label>
            <Group
                className={({ isFocusWithin }) =>
                    clsx(
                        "flex h-8.75 items-center rounded-lg border border-border bg-muted",
                        isFocusWithin && "outline-2 outline-offset-3 outline-accent",
                    )
                }
            >
                <Input className="h-full w-full min-w-0 bg-transparent px-2 text-xl outline-none" />
                <div className="flex flex-col pr-1">
                    <AriaButton
                        slot="increment"
                        className="grid h-3.5 w-5 place-items-center text-muted-foreground hover:text-foreground active:transform-none"
                    >
                        <CaretUpIcon size={12} />
                    </AriaButton>
                    <AriaButton
                        slot="decrement"
                        className="grid h-3.5 w-5 place-items-center text-muted-foreground hover:text-foreground active:transform-none"
                    >
                        <CaretDownIcon size={12} />
                    </AriaButton>
                </div>
            </Group>
        </NumberField>
    );
}

export function IconButton({
    label,
    title,
    above,
    start,
    children,
    ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    label: string;
    above?: boolean;
    start?: boolean;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            className={clsx(
                "group/tip relative inline-grid size-9 shrink-0 place-items-center rounded-lg hover:z-1 hover:bg-foreground/5 focus-visible:z-1",
                props["aria-pressed"] === true && "bg-accent/15 text-accent",
            )}
            aria-label={label}
            {...props}
        >
            {children}
            <span
                className={clsx(
                    "pointer-events-none invisible absolute z-20 rounded-sm bg-foreground px-2 py-1.25 text-xs whitespace-nowrap text-background opacity-0 transition-opacity duration-120 group-hover/tip:visible group-hover/tip:opacity-100 group-hover/tip:delay-350 group-focus-visible/tip:visible group-focus-visible/tip:opacity-100 group-focus-visible/tip:delay-350 max-phone:hidden",
                    above ? "bottom-[calc(100%+7px)]" : "top-[calc(100%+7px)]",
                    start ? "left-0" : "right-0",
                )}
                role="tooltip"
            >
                {title ?? label}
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
                        "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm whitespace-nowrap active:transform-none",
                        onCanvas && "max-phone:gap-1 max-phone:px-1.25 max-phone:text-xs",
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
                    "flex h-9 items-center justify-between gap-2 rounded-xl bg-muted pr-3 pl-3.5 text-left whitespace-nowrap active:transform-none border border-foreground/10",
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
                        className="origin-(--radix-select-content-transform-origin) rounded-2xl bg-muted p-1 border border-foreground/10"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.2, ease: PANEL_EASE }}
                    >
                        <SelectPrimitive.Viewport>
                            <ScrollArea className="max-h-40">
                                {options.map((option) => (
                                    <SelectPrimitive.Item
                                        key={option.value}
                                        value={option.value}
                                        className={clsx(
                                            "relative flex h-7.5 cursor-pointer items-center rounded-xl pr-8 pl-2.5 whitespace-nowrap outline-none select-none transition-colors duration-150 not-first:mt-0.5",
                                            option.value === value
                                                ? "bg-accent text-accent-foreground backdrop-blur-md"
                                                : "hover:bg-secondary focus:bg-secondary",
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
