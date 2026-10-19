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
export function backgroundUrl(recipe: Pick<Recipe, "paper" | "background">) {
    const grid =
        recipe.background === "grid"
            ? '<path d="M0 0H900V1080" fill="none" stroke="#839081" stroke-width=".5"/><rect width="900" height="1080" fill="url(#grid)"/>'
            : "";
    const editorial =
        recipe.background === "editorial"
            ? `<g fill="#60665c" font-family="Arial,sans-serif"><text x="64" y="77" font-size="15" font-weight="bold">FIELD NOTES</text><text x="615" y="77" font-size="11">ON FORM &amp; FEELING / 001</text><text x="64" y="179" font-size="47" font-weight="bold">A study of things</text><text x="64" y="230" font-size="47" font-weight="bold">that leave a mark.</text><text x="64" y="280" font-size="12">DESIGN / CULTURE / MATERIAL</text><text x="64" y="360" font-size="21" font-weight="bold">The beauty of</text><text x="64" y="386" font-size="21" font-weight="bold">not quite perfect.</text><g font-size="14">${["Pressure, paper and pigment.", "A surface that remembers", "how it was made.", "", "A second impression never", "lands exactly where the first", "one did. The edges wander.", "The ink pools. Something", "unexpected begins to appear."].map((line, i) => `<text x="64" y="${435 + i * 23}">${line}</text>`).join("")}${["Form is less a fixed thing", "than a conversation. Between", "a letter and the space around", "it. Between image and words.", "", "We are interested in that", "space. The almost aligned,", "the barely visible."].map((line, i) => `<text x="466" y="${352 + i * 23}">${line}</text>`).join("")}</g><text x="64" y="985" font-size="11">INDEPENDENT OBSERVATIONS</text><text x="635" y="985" font-size="15" font-weight="bold">Keep making a mark.</text></g><g fill="none" stroke="#727965" stroke-width=".6">${Array.from({ length: 20 }, (_, i) => `<ellipse cx="628" cy="740" rx="${145 - i * 4}" ry="${98 - i * 2.5}" transform="rotate(${i * 4} 628 740)"/>`).join("")}</g><path d="M64 100H836M64 303H836M64 950H836" stroke="#a4a99c" stroke-width=".6"/>`
            : "";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1080" viewBox="0 0 900 1080"><defs><pattern id="grid" width="45" height="45" patternUnits="userSpaceOnUse"><path d="M45 0H0V45" fill="none" stroke="#86977e" stroke-opacity=".22" stroke-width="1"/></pattern><filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="83"/><feColorMatrix type="saturate" values="0"/></filter></defs><rect width="900" height="1080" fill="${recipe.paper}"/><rect width="900" height="1080" filter="url(#paper)" opacity=".025"/>${grid}${editorial}</svg>`;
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
