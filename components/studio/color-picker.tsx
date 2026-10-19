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
        "size-5 rounded-full border-2 border-background shadow-pill ring-1 ring-foreground/20 transition-[width,height] duration-150",
        (isFocusVisible || isDragging) && "size-6",
    );

export function ColorPicker({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (hex: string) => void;
}) {
    return (
        <AriaColorPicker value={value} onChange={(c) => onChange(c.toString("hex").toLowerCase())}>
            <DialogTrigger>
                <Button aria-label={label} className="shrink-0 rounded-full">
                    <ColorSwatch className="size-5.5 rounded-full border border-foreground/15" />
                </Button>
                <Popover placement="bottom" offset={8} className="z-50">
                    <Dialog
                        aria-label={label}
                        className="flex w-56 flex-col gap-3 rounded-2xl bg-background p-3 shadow-pop outline-none"
                    >
                        <ColorArea
                            colorSpace="hsb"
                            xChannel="saturation"
                            yChannel="brightness"
                            className="aspect-4/3 w-full rounded-xl"
                        >
                            <ColorThumb className={thumb} />
                        </ColorArea>
                        <ColorSlider colorSpace="hsb" channel="hue">
                            <SliderTrack className="h-6 w-full rounded-full">
                                <ColorThumb className={(state) => clsx(thumb(state), "top-1/2")} />
                            </SliderTrack>
                        </ColorSlider>
                        <ColorField aria-label="Hex">
                            <Input className="h-8 w-full rounded-lg border border-border bg-muted px-2 text-sm lowercase tabular-nums" />
                        </ColorField>
                    </Dialog>
                </Popover>
            </DialogTrigger>
        </AriaColorPicker>
    );
}
