"use client";
import {
    startTransition,
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
} from "react";
import {
    AnimatePresence,
    MotionConfig,
    animate,
    motion,
    useMotionValue,
    useMotionValueEvent,
    useReducedMotion,
} from "motion/react";
import Link from "next/link";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react/dist/csr/ArrowCounterClockwise";
import { ArrowClockwiseIcon } from "@phosphor-icons/react/dist/csr/ArrowClockwise";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";
import { UploadSimpleIcon } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { GridFourIcon } from "@phosphor-icons/react/dist/csr/GridFour";
import { EyeIcon } from "@phosphor-icons/react/dist/csr/Eye";
import { CopyIcon } from "@phosphor-icons/react/dist/csr/Copy";
import { MinusIcon } from "@phosphor-icons/react/dist/csr/Minus";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import type { PrintHandle } from "@/components/riso/overprint";
import Stage from "./stage";
import CompositionPanel from "./composition-panel";
import InkPanel from "./ink-panel";
import PrintPanel from "./print-panel";
import ElementPanel from "./element-panel";
import { IconButton, Segments, Select, TextButton } from "./controls";
import { useRecipe } from "@/lib/use-recipe";
import { makeRecipe, openRecipe, type Matrix } from "@/lib/studio";
import { PANEL_EASE } from "@/lib/ease";
import { backgroundUrl, loadRecipeFonts } from "@/lib/print-assets";
import { asDataURL, download } from "@/lib/download";

const MOBILE = "(width < 680px)";
const TAB_SWAP = {
    enter: (direction: number) => ({ opacity: 0, x: direction * 16 }),
    center: { opacity: 1, x: 0 },
    exit: (direction: number) => ({ opacity: 0, x: direction * -16 }),
};

export default function Studio() {
    const { recipe, update, undo, redo, canUndo, canRedo, saveError } = useRecipe();
    const [selected, setSelected] = useState<string | null>(null);
    const [clean, setClean] = useState(false);
    const [grid, setGrid] = useState(false);
    const [view, setView] = useState<number | null>(null);
    const [tab, setTab] = useState<"Print" | "Layers">("Print");
    const [status, setStatus] = useState("");
    const [format, setFormat] = useState("PNG");
    const [exporting, setExporting] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const mobile = useSyncExternalStore(
        onMobileChange,
        () => matchMedia(MOBILE).matches,
        () => false,
    );
    // Canvas view
    const [zoom, setZoom] = useState(1);
    const [committedZoom, setCommittedZoom] = useState(1);
    const [fitWidth, setFitWidth] = useState(300);
    const zoomValue = useMotionValue(1);
    const reduceMotion = useReducedMotion();
    const well = useRef<HTMLDivElement>(null);
    const zoomFrame = useRef<HTMLDivElement>(null);
    const sizes = useRef({ fit: 300, committed: 1 });
    const zoomTarget = useRef(1);
    const zoomAnimation = useRef<ReturnType<typeof animate> | null>(null);
    const zoomAnchor = useRef<{
        x: number;
        y: number;
        paperX: number;
        paperY: number;
    } | null>(null);
    const applyZoom = useCallback(
        (scroll = true) => {
            const el = well.current;
            const frame = zoomFrame.current;
            if (!el || !frame) return;
            const shown = zoomValue.get();
            const { fit, committed } = sizes.current;
            frame.style.width = `${fit * shown}px`;
            frame.style.height = `${fit * shown * 1.2}px`;
            (frame.firstElementChild as HTMLElement).style.transform =
                `scale(${shown / committed})`;
            if (!scroll) return;
            const anchor = zoomAnchor.current;
            if (anchor) {
                const paper = frame.getBoundingClientRect();
                el.scrollLeft += paper.left + anchor.paperX * paper.width - anchor.x;
                el.scrollTop += paper.top + anchor.paperY * paper.height - anchor.y;
            } else {
                el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
                el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
            }
        },
        [zoomValue],
    );
    useMotionValueEvent(zoomValue, "change", () => applyZoom());
    useLayoutEffect(() => {
        sizes.current.fit = fitWidth;
        applyZoom();
    }, [fitWidth, applyZoom]);
    useLayoutEffect(() => {
        sizes.current.committed = committedZoom;
        zoomFrame.current!.dataset.zoom = String(committedZoom);
        applyZoom(false);
    }, [committedZoom, applyZoom]);
    const zoomTo = useCallback(
        (next: number) => {
            zoomTarget.current = next;
            zoomFrame.current!.dataset.target = String(next);
            startTransition(() => setZoom(next));
            zoomAnimation.current?.stop();
            zoomAnimation.current = animate(zoomValue, next, {
                duration: reduceMotion ? 0 : 0.25,
                ease: PANEL_EASE,
                onComplete: () => {
                    zoomAnchor.current = null;
                    setCommittedZoom(next);
                },
            });
        },
        [zoomValue, reduceMotion],
    );
    useEffect(() => () => zoomAnimation.current?.stop(), []);
    const changeZoom = useCallback(
        (next: number, point?: { x: number; y: number }) => {
            next = Math.max(0.25, Math.min(3, next));
            if (next === zoomTarget.current) return;
            const el = well.current!;
            const viewport = el.getBoundingClientRect();
            const paper = zoomFrame.current!.getBoundingClientRect();
            const x = point?.x ?? viewport.left + el.clientWidth / 2;
            const y = point?.y ?? viewport.top + el.clientHeight / 2;
            zoomAnchor.current = {
                x,
                y,
                paperX: (x - paper.left) / paper.width,
                paperY: (y - paper.top) / paper.height,
            };
            zoomTo(next);
        },
        [zoomTo],
    );
    useEffect(() => {
        const el = well.current!;
        const observer = new ResizeObserver(() => {
            const style = getComputedStyle(el);
            setFitWidth(
                Math.min(
                    540,
                    el.offsetWidth -
                        parseFloat(style.paddingLeft) -
                        parseFloat(style.paddingRight) -
                        32,
                    ((el.offsetHeight -
                        parseFloat(style.paddingTop) -
                        parseFloat(style.paddingBottom) -
                        16) *
                        5) /
                        6,
                ),
            );
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    useEffect(() => {
        const el = well.current!;
        const wheel = (event: WheelEvent) => {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            const unit = [1, 16, el.clientHeight][event.deltaMode] ?? 1;
            const delta = event.deltaY * unit;
            changeZoom(zoomTarget.current * Math.exp(-delta * 0.002), {
                x: event.clientX,
                y: event.clientY,
            });
        };
        el.addEventListener("wheel", wheel, { passive: false });
        return () => el.removeEventListener("wheel", wheel);
    }, [changeZoom]);
    // History shortcuts
    useEffect(() => {
        const keydown = (event: KeyboardEvent) => {
            const target = event.target;
            if (
                !(event.ctrlKey || event.metaKey) ||
                event.altKey ||
                (target instanceof HTMLElement &&
                    (target.isContentEditable || target.closest("input, textarea, select")))
            )
                return;
            const key = event.key.toLowerCase();
            if (key === "z" || key === "y") {
                event.preventDefault();
                if (key === "y" || event.shiftKey) redo();
                else undo();
            }
        };
        window.addEventListener("keydown", keydown);
        return () => window.removeEventListener("keydown", keydown);
    }, [undo, redo]);
    const print = useRef<PrintHandle>(null);
    const input = useRef<HTMLInputElement>(null);
    useEffect(() => {
        let cancelled = false;
        void loadRecipeFonts(recipe)
            .then(() => {
                if (!cancelled) print.current?.reprint();
            })
            .catch(() => {
                if (!cancelled) setStatus("A saved font could not be loaded.");
            });
        return () => {
            cancelled = true;
        };
    }, [recipe]);
    const select = useCallback((id: string | null) => {
        setSelected(id);
        if (id) setTab("Layers");
    }, []);
    const transform = useCallback(
        (id: string, matrix: Matrix) =>
            update((r) => ({
                ...r,
                elements: r.elements.map((e) => (e.id === id ? { ...e, matrix } : e)),
            })),
        [update],
    );
    const editText = useCallback(
        (id: string, text: string) =>
            update((r) => ({
                ...r,
                elements: r.elements.map((e) => (e.id === id ? { ...e, text } : e)),
            })),
        [update],
    );
    function resetView() {
        setSelected(null);
        setView(null);
        setClean(false);
    }
    function saveRecipe() {
        download(
            new Blob([JSON.stringify(recipe, null, 2)], { type: "application/json" }),
            `riso-${recipe.seed}.json`,
        );
    }
    async function load(file?: File) {
        if (!file) return;
        try {
            if (file.size > 25_000_000) throw new Error("Recipe exceeds 25 MB.");
            const next = openRecipe(await file.text());
            await loadRecipeFonts(next);
            update(next);
            resetView();
            setStatus("Recipe loaded.");
        } catch (e) {
            setStatus(e instanceof Error ? e.message : "Could not open recipe.");
        }
    }
    async function exportPrint() {
        setExporting(true);
        try {
            const blob =
                format === "Texture"
                    ? await print.current?.exportTexture()
                    : await print.current?.exportPng(recipe.paper, backgroundUrl(recipe));
            if (!blob) throw new Error("Print is still loading.");
            if (format === "SVG") {
                const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                svg.setAttribute("width", "900");
                svg.setAttribute("height", "1080");
                svg.setAttribute("viewBox", "0 0 900 1080");
                const metadata = document.createElementNS(svg.namespaceURI, "metadata");
                metadata.textContent = JSON.stringify(recipe);
                svg.append(metadata);
                const image = document.createElementNS(svg.namespaceURI, "image");
                image.setAttribute("width", "900");
                image.setAttribute("height", "1080");
                image.setAttribute("href", await asDataURL(blob));
                svg.append(image);
                download(
                    new Blob([new XMLSerializer().serializeToString(svg)], {
                        type: "image/svg+xml",
                    }),
                    `riso-${recipe.seed}.svg`,
                );
            } else {
                download(blob, `riso-${recipe.seed}${format === "Texture" ? "-texture" : ""}.png`);
            }
            setStatus("Print downloaded.");
        } catch (e) {
            setStatus(e instanceof Error ? e.message : "Could not export print.");
        } finally {
            setExporting(false);
        }
    }
    const direction = tab === "Layers" ? 1 : -1;
    const controls = (
        <>
            <div className="sticky top-0 z-2 -mx-(--inspector-pad) bg-white px-(--inspector-pad) pt-5.5 pb-2">
                <Segments
                    label="Editor panel"
                    value={tab}
                    options={["Print", "Layers"]}
                    onChange={setTab}
                />
            </div>
            <AnimatePresence mode="wait" initial={false} custom={direction}>
                <motion.div
                    key={tab}
                    className="flex shrink-0 grow flex-col"
                    custom={direction}
                    variants={TAB_SWAP}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.18, ease: PANEL_EASE }}
                >
                    {tab === "Print" ? (
                        <>
                            <CompositionPanel
                                title={recipe.title}
                                onChange={(name) => {
                                    update((r) => ({ ...makeRecipe(name), paper: r.paper }));
                                    resetView();
                                }}
                            />
                            <InkPanel recipe={recipe} update={update} />
                            <PrintPanel recipe={recipe} update={update} />
                            <div className="mt-4.25 flex gap-3.75 max-phone:justify-between">
                                <IconButton
                                    label="Copy recipe"
                                    onClick={async () => {
                                        try {
                                            await navigator.clipboard.writeText(
                                                JSON.stringify(recipe, null, 2),
                                            );
                                            setStatus("Recipe copied.");
                                        } catch {
                                            saveRecipe();
                                            setStatus("Clipboard unavailable. Recipe downloaded.");
                                        }
                                    }}
                                >
                                    <CopyIcon size={15} />
                                </IconButton>
                                <TextButton onClick={() => input.current?.click()}>
                                    <UploadSimpleIcon size={15} />
                                    Open recipe
                                </TextButton>
                                <TextButton onClick={saveRecipe}>
                                    <DownloadSimpleIcon size={15} />
                                    Save recipe
                                </TextButton>
                            </div>
                        </>
                    ) : (
                        <ElementPanel
                            recipe={recipe}
                            update={update}
                            selected={selected}
                            select={select}
                            status={setStatus}
                        />
                    )}
                    <p className="mt-2 min-h-4.25 text-xs text-muted wrap-anywhere" role="status">
                        {saveError || status}
                    </p>
                    <div className="mt-auto flex gap-2 border-t border-line pt-3.5 pb-4.5 max-phone:pb-16">
                        <Select
                            label="Export format"
                            value={format}
                            options={["PNG", "SVG", "Texture"].map((f) => ({ value: f, label: f }))}
                            onChange={setFormat}
                        />
                        <button
                            className="inline-flex min-h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-orange px-3.5 text-white hover:brightness-95"
                            aria-label={`Export ${format}`}
                            disabled={exporting}
                            onClick={() => void exportPrint()}
                        >
                            <DownloadSimpleIcon size={17} />
                            <span>{exporting ? "Printing" : "Export"}</span>
                        </button>
                    </div>
                </motion.div>
            </AnimatePresence>
        </>
    );
    return (
        <MotionConfig reducedMotion="user">
            <div>
                <main className="grid h-dvh grid-cols-[minmax(0,1fr)_var(--inspector-w)] [--inspector-w:320px] wide:[--inspector-w:350px] max-tablet:[--inspector-w:285px] max-phone:block max-phone:p-2 max-phone:[--inspector-w:0px]">
                    <section
                        data-stage
                        className="relative my-2 ml-2 flex min-h-0 min-w-0 flex-col rounded-3xl bg-canvas in-data-[layout=tile]:m-0 in-data-[layout=tile]:rounded-none in-data-[layout=dialog]:right-(--inspector-w)! duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] in-data-embed:transition-[right,margin,border-radius] max-phone:m-0 max-phone:h-[calc(100dvh-16px)]"
                        aria-label="Artwork"
                    >
                        <header
                            data-chrome
                            className="pointer-events-none absolute top-5.5 left-7 z-1 flex items-baseline gap-3.5 *:pointer-events-auto max-tablet:left-4.5 max-phone:top-4 max-phone:left-3.5"
                        >
                            <Link
                                className="inline-flex items-baseline text-wordmark leading-none font-wordmark max-phone:text-[2.0625rem]"
                                href="/"
                                aria-label="Riso home"
                            >
                                riso
                                <span className="ml-0.75 size-2 rounded-full bg-orange" />
                            </Link>
                            <span className="text-muted">{recipe.title}</span>
                        </header>
                        <div
                            data-chrome
                            className="absolute top-6 right-6 z-1 flex items-center gap-0.75 max-tablet:right-3.5 max-phone:top-4.5 max-phone:right-2.5"
                        >
                            <IconButton
                                label="Undo"
                                title="Undo (Ctrl+Z)"
                                aria-keyshortcuts="Control+z Meta+z"
                                onClick={undo}
                                disabled={!canUndo}
                            >
                                <ArrowCounterClockwiseIcon size={18} />
                            </IconButton>
                            <IconButton
                                label="Redo"
                                title="Redo (Ctrl+Y)"
                                aria-keyshortcuts="Control+y Meta+y Control+Shift+z Meta+Shift+z"
                                onClick={redo}
                                disabled={!canRedo}
                            >
                                <ArrowClockwiseIcon size={18} />
                            </IconButton>
                            <span className="mx-2 h-4.5 w-px bg-line" />
                            <IconButton
                                label="Show grid"
                                aria-pressed={grid}
                                onClick={() => setGrid(!grid)}
                            >
                                <GridFourIcon size={18} />
                            </IconButton>
                            <IconButton
                                label="Compare clean"
                                aria-pressed={clean}
                                onClick={() => setClean(!clean)}
                            >
                                <EyeIcon size={18} />
                            </IconButton>
                        </div>
                        <div
                            className="canvas-well block min-h-0 flex-1 overflow-auto overscroll-contain px-6 py-19 [overflow-anchor:none] max-tablet:px-4.5 max-tablet:py-18 max-phone:px-5 max-phone:py-16"
                            ref={well}
                        >
                            <div className="grid min-h-full w-max min-w-full place-items-center">
                                <div className="zoom-frame" ref={zoomFrame}>
                                    <div className="w-max origin-top-left">
                                        <Stage
                                            canvasWidth={fitWidth * committedZoom}
                                            recipe={recipe}
                                            selected={selected}
                                            onSelect={select}
                                            onTransform={transform}
                                            onText={editText}
                                            clean={clean}
                                            grid={grid}
                                            view={view}
                                            printRef={print}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <footer
                            data-chrome
                            className="pointer-events-none absolute inset-x-6 bottom-4.5 z-1 flex items-center justify-between gap-3 *:pointer-events-auto max-tablet:inset-x-3.5 max-phone:bottom-3.5 max-phone:z-3 max-phone:gap-1.5"
                        >
                            <Segments
                                label="Ink preview"
                                onCanvas
                                value={view}
                                options={[
                                    null,
                                    ...[...new Set(recipe.elements.map((e) => e.ink))].sort(),
                                ]}
                                onChange={setView}
                                render={(i) =>
                                    i === null ? (
                                        "All inks"
                                    ) : (
                                        <>
                                            <i
                                                className="size-2 rounded-full"
                                                style={{ background: recipe.inks[i] }}
                                            />
                                            {"ABCD"[i]}
                                        </>
                                    )
                                }
                                optionLabel={(i) =>
                                    i === null ? undefined : `Preview ink ${"ABCD"[i]}`
                                }
                            />
                            <div
                                className="flex items-center rounded-lg bg-canvas"
                                role="group"
                                aria-label="Canvas zoom"
                            >
                                <IconButton
                                    label="Zoom out"
                                    above
                                    disabled={zoom <= 0.25}
                                    onClick={() => changeZoom(zoomTarget.current - 0.25)}
                                >
                                    <MinusIcon size={16} />
                                </IconButton>
                                <button
                                    className="h-8 min-w-12 px-1 text-2xs tabular-nums"
                                    title="Fit canvas (Ctrl+scroll to zoom)"
                                    aria-label="Fit canvas"
                                    onClick={() => {
                                        zoomAnchor.current = null;
                                        zoomTo(1);
                                    }}
                                >
                                    {Math.round(zoom * 100)}%
                                </button>
                                <IconButton
                                    label="Zoom in"
                                    above
                                    disabled={zoom >= 3}
                                    onClick={() => changeZoom(zoomTarget.current + 0.25)}
                                >
                                    <PlusIcon size={16} />
                                </IconButton>
                            </div>
                            {mobile && (
                                <IconButton
                                    label={drawerOpen ? "Close controls" : "Open controls"}
                                    aria-expanded={drawerOpen}
                                    aria-controls="controls-drawer"
                                    onClick={() => setDrawerOpen(!drawerOpen)}
                                >
                                    <motion.span
                                        className="grid"
                                        animate={{ rotate: drawerOpen ? 45 : 0 }}
                                        transition={{ duration: 0.3, ease: PANEL_EASE }}
                                    >
                                        <PlusIcon size={22} />
                                    </motion.span>
                                </IconButton>
                            )}
                        </footer>
                    </section>
                    {mobile ? (
                        <AnimatePresence>
                            {drawerOpen && (
                                <motion.aside
                                    id="controls-drawer"
                                    className="fixed inset-x-0 bottom-0 z-2 flex max-h-[50dvh] flex-col overflow-x-hidden overflow-y-auto rounded-t-3xl bg-white px-(--inspector-pad) shadow-drawer [--inspector-pad:16px]"
                                    aria-label="Print controls"
                                    initial={{ y: "100%" }}
                                    animate={{ y: 0 }}
                                    exit={{ y: "100%" }}
                                    transition={{ duration: 0.4, ease: PANEL_EASE }}
                                >
                                    {controls}
                                </motion.aside>
                            )}
                        </AnimatePresence>
                    ) : (
                        <aside
                            className="col-start-2 flex flex-col overflow-x-hidden overflow-y-auto px-(--inspector-pad) [--inspector-pad:22px] wide:[--inspector-pad:27px] max-tablet:[--inspector-pad:17px]"
                            aria-label="Print controls"
                        >
                            {controls}
                        </aside>
                    )}
                </main>
                <input
                    hidden
                    type="file"
                    accept=".json"
                    ref={input}
                    onChange={(e) => {
                        void load(e.target.files?.[0]);
                        e.target.value = "";
                    }}
                />
            </div>
        </MotionConfig>
    );
}

function onMobileChange(onChange: () => void) {
    const query = matchMedia(MOBILE);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
}
