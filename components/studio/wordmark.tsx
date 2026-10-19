import clsx from "clsx";
import { motion } from "motion/react";

export default function Wordmark({
    progress = 1,
    className = "inset-x-0",
}: {
    progress?: number;
    className?: string;
}) {
    return (
        <span className="relative block leading-none font-wordmark">
            riso
            {/* Strip */}
            <span className={clsx("absolute top-[0.46em] h-[0.23em]", className)}>
                <motion.span
                    className="absolute inset-0 origin-left bg-primary mix-blend-multiply"
                    initial={false}
                    animate={{ scaleX: progress }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                />
            </span>
        </span>
    );
}
