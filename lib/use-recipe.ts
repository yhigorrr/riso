"use client";
import { useCallback, useEffect, useState } from "react";
import { makeRecipe, openRecipe, type Recipe } from "@/lib/studio";

const STORAGE = "riso-studio-v2";

export type UpdateRecipe = (change: Recipe | ((r: Recipe) => Recipe)) => void;

export function useRecipe() {
    const [saveError, setSaveError] = useState("");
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
                setSaveError("");
            } catch {
                setSaveError(
                    "Local storage is full or unavailable. Save a recipe to keep this print.",
                );
            }
        }, 350);
        return () => clearTimeout(timer);
    }, [history.present]);
    const update: UpdateRecipe = useCallback(
        (change) =>
            setHistory((h) => ({
                past: [...h.past.slice(-49), h.present],
                present: typeof change === "function" ? change(h.present) : change,
                future: [],
            })),
        [],
    );
    const undo = useCallback(
        () =>
            setHistory((h) =>
                h.past.length
                    ? {
                          past: h.past.slice(0, -1),
                          present: h.past[h.past.length - 1],
                          future: [h.present, ...h.future],
                      }
                    : h,
            ),
        [],
    );
    const redo = useCallback(
        () =>
            setHistory((h) =>
                h.future.length
                    ? {
                          past: [...h.past, h.present],
                          present: h.future[0],
                          future: h.future.slice(1),
                      }
                    : h,
            ),
        [],
    );
    return {
        recipe: history.present,
        saveError,
        update,
        undo,
        redo,
        canUndo: !!history.past.length,
        canRedo: !!history.future.length,
    };
}
