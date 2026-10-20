"use client";
import { Toaster as Sonner } from "sonner";

export function Toaster() {
    return (
        <Sonner
            position="bottom-center"
            offset={{ bottom: 24 }}
            mobileOffset={{ bottom: 64 }}
            toastOptions={{
                unstyled: true,
                classNames: {
                    toast: "inset-x-0 mx-auto flex w-fit max-w-full items-center gap-2 rounded-2xl border border-foreground/10 bg-background/80 px-4 py-3 font-sans text-sm text-foreground shadow-pop backdrop-blur-md",
                },
            }}
        />
    );
}
