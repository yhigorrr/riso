import type { Ink } from "@/types/riso";

export const SEED = 31;

// edge noise in cycles per px: 0 is 1, 100 is 0.1 (~10px)
export const edgeFrequency = (ink: Ink) => 10 ** (-ink.edgeSize / 100);
export const bleedScale = (ink: Ink) => ink.bleed * 0.085;
export const edgeContrast = (ink: Ink) => 1 + ink.bleed * 0.035;
