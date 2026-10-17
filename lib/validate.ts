export const isRecord = (v: unknown): v is Record<string, unknown> =>
    !!v && typeof v === "object" && !Array.isArray(v);
export const isColor = (v: unknown): v is string =>
    typeof v === "string" && /^#[\da-f]{6}$/i.test(v);
export const inRange = (v: unknown, min: number, max: number): v is number =>
    typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
