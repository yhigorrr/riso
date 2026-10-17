"use client";
import dynamic from "next/dynamic";
const Studio = dynamic(() => import("./studio"), {
    ssr: false,
    loading: () => (
        <div
            className="flex min-h-dvh flex-col items-center justify-center gap-3.75 text-display"
            role="status"
        >
            riso<span className="text-sm text-muted">Preparing the press</span>
        </div>
    ),
});
export default Studio;
