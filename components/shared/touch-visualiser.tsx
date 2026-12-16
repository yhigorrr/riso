"use client";

import { useEffect } from "react";

const KEY = "touches";

const COLOUR = "#a0a0a0";
const STRENGTH = 0.25;
const SIZE = 56;
const HOLE = 6;
const SOLID_FROM = 32;
const SOLID_TO = 45;

const PRESSED = 0.7;
const RIPPLE = 1.2;
const PRESS_MS = 150;
const RELEASE_MS = 150;
const INTO = "cubic-bezier(0.5, 0, 0.75, 0)";
const OUT_OF = "cubic-bezier(0.25, 1, 0.5, 1)";

const INK = `color-mix(in srgb, ${COLOUR} ${STRENGTH * 100}%, transparent)`;
const at = (width: number) => `${(width / SIZE) * 100}%`;

const DOT = {
    position: "absolute",
    left: "0",
    top: "0",
    width: `${SIZE}px`,
    height: `${SIZE}px`,
    borderRadius: "50%",
    background: `radial-gradient(closest-side, transparent ${at(HOLE)}, ${INK} ${at(SOLID_FROM)}, ${INK} ${at(SOLID_TO)}, transparent)`,
    scale: String(PRESSED),
    willChange: "translate, scale, opacity",
};

// Safari tints its bars from fixed elements: https://bugs.webkit.org/show_bug.cgi?id=301756
const LAYER = {
    position: "absolute",
    inset: "0 auto auto 0",
    width: "0",
    height: "0",
    margin: "0",
    padding: "0",
    border: "0",
    background: "transparent",
    overflow: "visible",
    pointerEvents: "none",
    zIndex: "2147483647",
};

export function TouchVisualiser() {
    useEffect(() => {
        const url = new URL(location.href);
        const asked = url.searchParams.get(KEY);
        let on: boolean;
        try {
            if (asked === "off") localStorage.removeItem(KEY);
            else if (asked !== null) localStorage.setItem(KEY, "on");
            on = localStorage.getItem(KEY) === "on";
        } catch {
            on = asked !== null && asked !== "off";
        }
        if (asked !== null) {
            url.searchParams.delete(KEY);
            history.replaceState(history.state, "", url);
        }
        if (!on) return;

        const layer = document.createElement("div");
        layer.setAttribute("aria-hidden", "true");
        Object.assign(layer.style, LAYER);
        document.body.append(layer);
        const top = "popover" in layer;
        const raise = () => {
            if (!top) return;
            const open = [...document.querySelectorAll("dialog[open], :popover-open")].some(
                (el) => el !== layer,
            );
            if (layer.matches(":popover-open")) layer.hidePopover();
            if (open) {
                layer.popover = "manual";
                layer.showPopover();
            } else layer.removeAttribute("popover");
        };

        const dots = new Map<string, HTMLDivElement>();
        const place = (el: HTMLElement, x: number, y: number) => {
            const origin = layer.getBoundingClientRect();
            el.style.translate = `${x - origin.left - SIZE / 2}px ${y - origin.top - SIZE / 2}px`;
        };
        const press = (id: string, x: number, y: number) => {
            const el = document.createElement("div");
            Object.assign(el.style, DOT);
            place(el, x, y);
            layer.append(el);
            dots.set(id, el);
            el.animate(
                [
                    { scale: 1.15, easing: INTO },
                    { scale: PRESSED, offset: PRESS_MS / (PRESS_MS + RELEASE_MS), easing: OUT_OF },
                    { scale: RIPPLE },
                ],
                { duration: PRESS_MS + RELEASE_MS, fill: "forwards" },
            );
            el.animate({ opacity: [0, 1] }, { duration: 60, easing: "linear" });
            el.animate(
                { opacity: [1, 0] },
                { duration: RELEASE_MS, delay: PRESS_MS, easing: "linear", fill: "forwards" },
            ).onfinish = () => el.remove();
        };
        const move = (id: string, x: number, y: number) => {
            const el = dots.get(id);
            if (el) place(el, x, y);
        };
        const lift = (id: string) => dots.delete(id);

        // Touch events, which keep coming while the page scrolls: https://developer.mozilla.org/en-US/docs/Web/API/Element/pointercancel_event
        const onTouch = (event: TouchEvent) => {
            if (event.type === "touchstart") raise();
            for (const t of Array.from(event.changedTouches)) {
                const id = `t${t.identifier}`;
                if (event.type === "touchstart") press(id, t.clientX, t.clientY);
                else if (event.type === "touchmove") move(id, t.clientX, t.clientY);
                else lift(id);
            }
        };
        const onPointer = (event: PointerEvent) => {
            if (event.pointerType === "touch") return;
            const id = `p${event.pointerId}`;
            if (event.type === "pointerdown") {
                raise();
                press(id, event.clientX, event.clientY);
            } else if (event.type === "pointermove") move(id, event.clientX, event.clientY);
            else lift(id);
        };
        const onHide = () => {
            if (document.hidden) for (const id of [...dots.keys()]) lift(id);
        };

        const opts = { capture: true, passive: true };
        const touch = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
        const pointer = ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const;
        for (const type of touch) window.addEventListener(type, onTouch, opts);
        for (const type of pointer) window.addEventListener(type, onPointer, opts);
        document.addEventListener("visibilitychange", onHide);
        return () => {
            for (const type of touch) window.removeEventListener(type, onTouch, opts);
            for (const type of pointer) window.removeEventListener(type, onPointer, opts);
            document.removeEventListener("visibilitychange", onHide);
            layer.remove();
        };
    }, []);

    return null;
}
