"use client";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import Wordmark from "./wordmark";

const STEPS = ["Warming up the press", "Setting the type", "Inking the drums", "Ready to print"];

export default function Splash({ step }: { step: number }) {
    const [shown, setShown] = useState(0);
    const [done, setDone] = useState(false);
    const shownAt = useRef(0);
    useEffect(() => {
        shownAt.current = performance.now();
    }, []);
    // one step at a time, each held at least 400ms
    useEffect(() => {
        if (step <= shown) return;
        const timer = setTimeout(
            () => {
                setShown(shown + 1);
                shownAt.current = performance.now();
            },
            Math.max(0, shownAt.current + 400 - performance.now()),
        );
        return () => clearTimeout(timer);
    }, [step, shown]);
    // fill to 100%, then hold before the studio shows
    useEffect(() => {
        if (shown < STEPS.length - 1) return;
        const timer = setTimeout(() => setDone(true), 1900);
        return () => clearTimeout(timer);
    }, [shown]);
    // never stuck
    useEffect(() => {
        const timer = setTimeout(() => setShown(STEPS.length - 1), 8000);
        return () => clearTimeout(timer);
    }, []);
    return (
        <MotionConfig reducedMotion="user">
            <AnimatePresence>
                {!done && (
                    <motion.div
                        className="fixed inset-0 z-50 grid bg-muted max-phone:bg-background max-phone:p-2 max-phone:in-data-embed:bg-muted max-phone:in-data-embed:p-0"
                        role="status"
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                    >
                        {/* Phone: the studio's frame and panel */}
                        <div className="flex flex-col items-center justify-center gap-6 max-phone:rounded-3xl max-phone:bg-muted max-phone:in-data-embed:rounded-none">
                            <div className="text-display">
                                <Wordmark
                                    progress={shown / (STEPS.length - 1)}
                                    className="inset-x-[-0.25em]"
                                />
                            </div>
                            <motion.p
                                className="text-lg text-muted-foreground"
                                animate={{ opacity: [1, 0.4] }}
                                transition={{
                                    duration: 1,
                                    repeat: Infinity,
                                    repeatType: "reverse",
                                    ease: "easeInOut",
                                }}
                            >
                                {STEPS[shown]}
                            </motion.p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </MotionConfig>
    );
}
