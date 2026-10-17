import type { OverlapModel, RGB } from "@/types/riso";

// a colour per subset of plates, by bitmask: 0 is paper, 3 is A+B
export function buildPalette(
    inks: RGB[],
    overlapModel: OverlapModel = "spot",
    overrides: Record<number, RGB> = {},
) {
    return Array.from({ length: 1 << inks.length }, (_, mask) => {
        const members = inks.filter((_, i) => mask & (1 << i));
        if (members.length < 2) return members[0] ?? [255, 255, 255];
        const product = members.reduce(
            (a, b) => a.map((v, c) => (v * b[c]) / 255),
            [255, 255, 255],
        );
        if (overlapModel === "multiply") return product;
        if (overrides[mask]) return overrides[mask];
        // spot: the product's hue, dark overlaps lifted
        const softened = product.map(
            (v, c) =>
                v * 0.8 + (members.reduce((sum, ink) => sum + ink[c], 0) / members.length) * 0.2,
        );
        const lift = Math.max(1, 165 / Math.max(...softened, 1));
        return softened.map((v) => Math.min(255, v * lift));
    });
}
