"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { makeRecipe, openRecipe, type Recipe } from "@/lib/studio";

const STORAGE = "riso-studio-v2";

export type UpdateRecipe = (change: Recipe | ((r: Recipe) => Recipe), merge?: string) => void;

export function useRecipe() {
    const [history, setHistory] = useState<{
        past: Recipe[];
        present: Recipe;
        future: Recipe[];
    }>(() => {
        let present = makeRecipe();
        try {
            const saved =
                typeof window === "undefined" ? null : window.localStorage.getItem(STORAGE);
            if (saved) present = openRecipe(saved);
        } catch {
            /* stale or unavailable draft */
        }
        return { past: [], present, future: [] };
    });
    useEffect(() => {
        const timer = setTimeout(() => {
            try {
                localStorage.setItem(STORAGE, JSON.stringify(history.present));
                toast.dismiss("save");
            } catch {
                toast.error(
                    "Local storage is full or unavailable. Save a recipe to keep this print.",
                    {
                        id: "save",
                    },
                );
            }
        }, 350);
        return () => clearTimeout(timer);
    }, [history.present]);
    // Updates sharing a merge key make one undo step; a held pointer is one key
    const lastMerge = useRef<string>(undefined);
    const pointer = useRef<string>(undefined);
    useEffect(() => {
        const press = () => (pointer.current = crypto.randomUUID());
        const release = () => setTimeout(() => (pointer.current = undefined));
        window.addEventListener("pointerdown", press, true);
        window.addEventListener("pointerup", release, true);
        window.addEventListener("pointercancel", release, true);
        return () => {
            window.removeEventListener("pointerdown", press, true);
            window.removeEventListener("pointerup", release, true);
            window.removeEventListener("pointercancel", release, true);
        };
    }, []);
    const update: UpdateRecipe = useCallback((change, key) => {
        const merge = key ?? pointer.current;
        const join = merge !== undefined && merge === lastMerge.current;
        lastMerge.current = merge;
        setHistory((h) => ({
            past: join ? h.past : [...h.past.slice(-49), h.present],
            present: typeof change === "function" ? change(h.present) : change,
            future: [],
        }));
    }, []);
    const undo = useCallback(() => {
        lastMerge.current = undefined;
        setHistory((h) =>
            h.past.length
                ? {
                      past: h.past.slice(0, -1),
                      present: h.past[h.past.length - 1],
                      future: [h.present, ...h.future],
                  }
                : h,
        );
    }, []);
    const redo = useCallback(() => {
        lastMerge.current = undefined;
        setHistory((h) =>
            h.future.length
                ? {
                      past: [...h.past, h.present],
                      present: h.future[0],
                      future: h.future.slice(1),
                  }
                : h,
        );
    }, []);
    return {
        recipe: history.present,
        update,
        undo,
        redo,
        canUndo: !!history.past.length,
        canRedo: !!history.future.length,
    };
}
