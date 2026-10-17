/* a print's riso ink, all 0-100 */
export type Ink = {
    grain: number;
    chips: number;
    edgeSize: number;
    bleed: number;
};

/* overlaps: spot is art-directed, lifted and overridable; multiply is the plain RGB product */
export type OverlapModel = "spot" | "multiply";

/* 0-255 channels */
export type RGB = number[];
