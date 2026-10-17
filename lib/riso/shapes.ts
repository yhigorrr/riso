/* cut-paper forms: SVG paths in a 100 x 100 box, even-odd */

const f = (n: number) => +n.toFixed(2);
// a point `r` out from the centre at angle `a`, pushed `side` square to that ray
const at = (r: number, a: number, side = 0) =>
    `${f(50 + r * Math.cos(a) - side * Math.sin(a))} ${f(50 + r * Math.sin(a) + side * Math.cos(a))}`;
const circle = (r: number, cx = 50, cy = 50) =>
    `M${f(cx - r)} ${f(cy)}a${r} ${r} 0 1 0 ${f(2 * r)} 0a${r} ${r} 0 1 0 ${f(-2 * r)} 0Z`;

// Sawblade
const TEETH = 18;
const step = (2 * Math.PI) / TEETH;
const SAW = { root: 38, tip: 49.5, lean: 0.12 };
export const SAWBLADE =
    `M${at(SAW.root, 0)}${Array.from({ length: TEETH }, (_, i) => {
        const a = i * step;
        // hooked face, then the back sweeping down to the next gullet
        return (
            `Q${at(46, a + 0.12 * step)} ${at(SAW.tip, a - SAW.lean * step)}` +
            `Q${at(50, a + 0.5 * step)} ${at(SAW.root, a + step)}`
        );
    }).join("")}Z` + circle(7);

export const RING = circle(50) + circle(85 / 3.1);
export const SET_SQUARE = "M1 1V99H99ZM14 33V86H67Z";
export const BLOCK = "M0 0H100V100H0Z";
export const CIRCLE = circle(50);
export const TRIANGLE = "M50 1L99 99H1Z";
export const LEAF = "M1 99C-3 31 31-3 99 1C103 69 69 103 1 99Z";
export const FLOWER =
    Array.from({ length: 240 }, (_, i) => {
        const a = (i / 240) * Math.PI * 2;
        const r = (185 + Math.cos(a * 6) * 51) / 4.72;
        return `${i ? "L" : "M"}${at(r, a)}`;
    }).join("") + "Z";
