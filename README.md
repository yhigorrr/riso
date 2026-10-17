# riso-web

A local-first risograph playground using Next.js 16, React 19, TypeScript, Tailwind 4 and pnpm. No account, backend, API key or remote fonts.

## Run

```sh
pnpm install
pnpm dev
```

For production: `pnpm build`, then `pnpm start`. This pass is local only; nothing has been deployed.

## One editor

The six starting compositions, text, shapes, inks and finishes all use the same recipe model, controls and WebGL2 renderer. `/type` and `/overprint` redirect to `/`. There are no separate development-study interfaces.

- Colour play, Off register, Blue note, Colour atlas, Night shift and Font play.
- Four stable ink slots with Multiply mixing and per-element coverage.
- Soft grain, fine grain, dry, wet and halftone finishes, with grain scale, mottling, chips, edge bleed and overprint controls.
- Text, local font uploads, weight, nine element types, coverage, rotation, direct drag/scale and keyboard nudging. The riso-styled frame preserves YGB's punched handles, ink badge, corner rotation, modifier scaling and ink-aware selection. Up to 48 elements, with 16 per ink.
- Paper, grid and editorial backgrounds; clean comparison and isolated ink previews.
- Undo/redo, local drafts, validated shareable recipes, and legacy Studio/Overprint recipe import. Legacy studies migrate to the corresponding unified composition rather than reproducing their old page layout.

PNG exports and texture alpha masks are always 900 x 1080, independent of screen size. SVG exports embed the rendered print and recipe metadata: they preserve appearance, but are not editable vector lettering. Use the JSON recipe to continue editing. Preview isolation and clean comparison apply to image exports. Guide grids and selection handles do not export.

Custom fonts remain on the device and are embedded in recipes. Large font recipes may exceed browser storage; the editor reports this and still allows recipe download. WebGL2 is required for textured rendering and image export; without it, live multiplied text/shapes remain visible.

## Structure

`components/studio` owns the interface and editor. `lib/studio.ts` defines the versioned recipe, validation and compositions. `components/riso/overprint.tsx` and `lib/riso/shader.ts` form the shared print engine, ported from YGB and extended with the earlier Type and Overprint treatments. `lib/print-assets.ts` supplies shared backgrounds and local font loading. Legacy parsers are retained for import compatibility.

The UI follows YGB's Outfit type, mono labels, white/grey surfaces and blue/orange/lime accents, with progressive disclosure informed by YGB Kit. It does not depend on the private kit package. Fonts are bundled under OFL licences in `public/fonts`. YGB and the source spike remain untouched.

## Verify

```sh
pnpm test
pnpm lint
pnpm build
```

Start the dev server on port 4180, then `pnpm test:browser` (or set `RISO_URL`). Install Chromium with `pnpm exec playwright install chromium` if needed. Tests cover all compositions, controls, exports, persistence, editing, redirects and 320-1920px layouts. Screenshots and exports go to ignored `.verification/`.

`node tools/generate-previews.mjs` regenerates the composition thumbnails using the actual shared renderer. Run it after changing default artwork or textures.

pnpm retains YGB's minimum package age and no-trust-downgrade policy.

See `PORT_AUDIT.md` for the source comparison, restored details, and the remaining editable-SVG export gap.
