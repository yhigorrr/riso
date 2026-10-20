import type { Recipe } from "./studio";
export const typefaces: Record<string, { label: string; family: string }> = {
    outfit: { label: "Outfit", family: "Outfit, sans-serif" },
    serif: { label: "Georgia", family: "Georgia, serif" },
    cooper: { label: "Cooper Black", family: "'Cooper Black', serif" },
    mazius: { label: "Mazius Display", family: "'Mazius Display', serif" },
    gotico: { label: "Gotico Antiqua", family: "'Gotico Antiqua', serif" },
    picnic: { label: "PicNic", family: "PicNic, sans-serif" },
    noto: { label: "Noto Sans HK", family: "'Noto Sans HK', sans-serif" },
    "serif-tc": { label: "Noto Serif TC", family: "'Noto Serif TC', 'Noto Sans HK', serif" },
    shijuef: { label: "Shijuef", family: "Shijuef, 'Noto Sans HK', sans-serif" },
};
export function backgroundUrl(recipe: Pick<Recipe, "paper" | "background" | "gridColor">) {
    const grid =
        recipe.background === "grid"
            ? `<path d="M0 0H900V1080" fill="none" stroke="${recipe.gridColor}" stroke-width=".5"/><rect width="900" height="1080" fill="url(#grid)"/>`
            : "";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1080" viewBox="0 0 900 1080"><defs><pattern id="grid" width="45" height="45" patternUnits="userSpaceOnUse"><path d="M45 0H0V45" fill="none" stroke="${recipe.gridColor}" stroke-opacity=".22" stroke-width="1"/></pattern><filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="83"/><feColorMatrix type="saturate" values="0"/></filter></defs><rect width="900" height="1080" fill="${recipe.paper}"/><rect width="900" height="1080" filter="url(#paper)" opacity=".025"/>${grid}</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
export async function loadRecipeFonts(recipe: Recipe) {
    await Promise.all(
        recipe.fonts.map(async (f) => {
            if (
                [...document.fonts].some((face) => face.family === f.id && face.status === "loaded")
            )
                return;
            const face = await new FontFace(f.id, `url(${f.data})`, {
                weight: "100 900",
            }).load();
            document.fonts.add(face);
        }),
    );
}
