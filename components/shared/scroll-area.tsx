"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";

const MIN_THUMB = 16;

export function ScrollArea({
    className,
    trackPaddingTop = 8,
    trackPaddingBottom = 8,
    children,
}: {
    className?: string;
    trackPaddingTop?: number;
    trackPaddingBottom?: number;
    children: ReactNode;
}) {
    const viewport = useRef<HTMLDivElement>(null);
    const drag = useRef<{ y: number; scrollTop: number } | null>(null);
    const [thumb, setThumb] = useState({ top: 0, height: 0 });
    useLayoutEffect(() => {
        const el = viewport.current!;
        const measure = () => {
            const { scrollTop, scrollHeight, clientHeight } = el;
            if (scrollHeight <= clientHeight) return setThumb({ top: 0, height: 0 });
            const track = clientHeight - trackPaddingTop - trackPaddingBottom;
            const height = Math.max(MIN_THUMB, (track * clientHeight) / scrollHeight);
            const top = (scrollTop / (scrollHeight - clientHeight)) * (track - height);
            setThumb({ top, height });
        };
        measure();
        el.addEventListener("scroll", measure, { passive: true });
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        observer.observe(el.firstElementChild!);
        return () => {
            el.removeEventListener("scroll", measure);
            observer.disconnect();
        };
    }, [trackPaddingTop, trackPaddingBottom]);
    return (
        <div className={clsx("relative flex flex-col overflow-hidden", className)}>
            <div
                ref={viewport}
                className={clsx("min-h-0 flex-1 overflow-y-auto", thumb.height > 0 && "pr-2")}
            >
                <div>{children}</div>
            </div>
            {thumb.height > 0 && (
                <div
                    className="absolute right-0 w-1"
                    style={{ top: trackPaddingTop, bottom: trackPaddingBottom }}
                >
                    <div
                        className="w-full touch-none rounded-full bg-foreground/15 transition-colors duration-150 hover:bg-foreground/30 active:bg-foreground/30"
                        style={{ height: thumb.height, transform: `translateY(${thumb.top}px)` }}
                        onPointerDown={(e) => {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            drag.current = { y: e.clientY, scrollTop: viewport.current!.scrollTop };
                        }}
                        onPointerMove={(e) => {
                            const el = viewport.current!;
                            if (!drag.current) return;
                            const ratio =
                                (el.scrollHeight - el.clientHeight) /
                                (el.clientHeight -
                                    trackPaddingTop -
                                    trackPaddingBottom -
                                    thumb.height);
                            el.scrollTop =
                                drag.current.scrollTop + (e.clientY - drag.current.y) * ratio;
                        }}
                        onPointerUp={() => (drag.current = null)}
                        onPointerCancel={() => (drag.current = null)}
                    />
                </div>
            )}
        </div>
    );
}
