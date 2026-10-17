import { SEED, bleedScale, edgeContrast, edgeFrequency } from "@/lib/riso/ink";

const BOX_INK = { grain: 5, chips: 0, edgeSize: 32, bleed: 20 };
const rotateCursor = (turn: number) =>
    `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24'><g transform='rotate(${turn} 12 12)' fill='none' stroke-linecap='round' stroke-linejoin='round'><path d='M6 7A11 11 0 0 1 17 18M9 4L6 7L9 10M14 15L17 18L20 15' stroke='#fff' stroke-width='4'/><path d='M6 7A11 11 0 0 1 17 18M9 4L6 7L9 10M14 15L17 18L20 15' stroke='#000' stroke-width='1.5'/></g></svg>`)}") 12 12, alias`;

export default function TransformFrame({ id, held }: { id: string; held: string | null }) {
    const edge = edgeFrequency(BOX_INK);
    const contrast = edgeContrast(BOX_INK);
    return (
        <>
            <svg aria-hidden className="pointer-events-none absolute size-0">
                <filter
                    id={id}
                    x="-10%"
                    y="-25%"
                    width="120%"
                    height="150%"
                    colorInterpolationFilters="sRGB"
                >
                    <feTurbulence
                        type="fractalNoise"
                        baseFrequency={`${edge} ${(edge * 4) / 3}`}
                        numOctaves="2"
                        seed={SEED}
                        result="edge-noise"
                    />
                    <feDisplacementMap
                        in="SourceGraphic"
                        in2="edge-noise"
                        scale={bleedScale(BOX_INK)}
                        xChannelSelector="R"
                        yChannelSelector="G"
                        result="rough-edge"
                    />
                    <feComponentTransfer in="rough-edge">
                        <feFuncA type="linear" slope={contrast} intercept={(1 - contrast) / 2} />
                    </feComponentTransfer>
                </filter>
            </svg>
            <style>{`
      .riso-box.riso-box .moveable-line.moveable-direction,
      .riso-box.riso-box .moveable-control.moveable-direction { filter:url(#${id}); }
      ${["ne", "se", "sw", "nw"].map((corner, i) => `.riso-box.riso-box .moveable-around-control[data-direction="${corner}"] { cursor:${rotateCursor(i * 90)}; }`).join("\n")}
    `}</style>
            {held && <style>{`html * { cursor:${held} !important; }`}</style>}
        </>
    );
}
