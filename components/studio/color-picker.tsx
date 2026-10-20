"use client";
import clsx from "clsx";
import {
    Button,
    ColorArea,
    ColorField,
    ColorPicker as AriaColorPicker,
    ColorSlider,
    ColorSwatch,
    ColorThumb,
    Dialog,
    DialogTrigger,
    Input,
    Popover,
    SliderTrack,
} from "react-aria-components";

const thumb = ({ isFocusVisible, isDragging }: { isFocusVisible: boolean; isDragging: boolean }) =>
    clsx(
        "size-5 rounded-lg shadow-pill ring-2 ring-foreground/20 transition-[width,height] duration-150 cursor-grab",
        (isFocusVisible || isDragging) && "size-6",
    );

export function ColorPicker({
    label,
    value,
    onChange,
    size = "sm",
}: {
    label: string;
    value: string;
    onChange: (hex: string) => void;
    size?: "sm" | "md";
}) {
    const sizeClass = size === "sm" ? "size-6" : "size-9 rounded-xl";
    return (
        <AriaColorPicker value={value} onChange={(c) => onChange(c.toString("hex").toLowerCase())}>
            <DialogTrigger>
                <Button aria-label={label} className="shrink-0 rounded-full">
                    <ColorSwatch
                        className={clsx("rounded-lg border border-foreground/20", sizeClass)}
                    />
                </Button>
                <Popover placement="bottom" offset={8} className="z-50">
                    <Dialog
                        aria-label={label}
                        className="flex w-56 flex-col gap-3 rounded-2xl bg-background/10 p-2 shadow-pop outline-none backdrop-blur-md"
                    >
                        <ColorArea
                            colorSpace="hsb"
                            xChannel="saturation"
                            yChannel="brightness"
                            className="aspect-4/3 w-full rounded-xl cursor-pointer"
                        >
                            <ColorThumb className={thumb} />
                        </ColorArea>
                        <ColorSlider colorSpace="hsb" channel="hue">
                            <SliderTrack className="h-6 w-full rounded-full cursor-pointer">
                                <ColorThumb className={(state) => clsx(thumb(state), "top-1/2")} />
                            </SliderTrack>
                        </ColorSlider>
                        <ColorField aria-label="Hex">
                            <Input className="h-8 w-full rounded-lg border border-border bg-background px-2 text-sm lowercase tabular-nums" />
                        </ColorField>
                    </Dialog>
                </Popover>
            </DialogTrigger>
        </AriaColorPicker>
    );
}
