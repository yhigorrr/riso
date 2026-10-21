# riso-web

A local-first risograph playground using Next.js 16, React 19, TypeScript, Tailwind 4 and pnpm. No account, backend, API key or remote fonts.

## Run

```sh
pnpm install
pnpm dev
```

For production: `pnpm build`, then `pnpm start`. This pass is local only; nothing has been deployed.

## One editor

The four starting compositions, text, shapes, inks and finishes all use the same recipe model, controls and WebGL2 renderer. There are no separate development-study interfaces.

- Shapes, Atlas, Fonts and Night.
- Four stable ink slots with Multiply mixing and per-element coverage.
- Soft grain, fine grain, dry, wet and halftone finishes, with grain scale, mottling, chips, edge bleed and overprint controls.
- Text, local font uploads, weight, nine element types, coverage, rotation, direct drag/scale and keyboard nudging. The riso-styled frame preserves YGB's punched handles, ink badge, corner rotation, modifier scaling and ink-aware selection. Up to 48 elements, with 16 per ink.
- Plain and grid backgrounds; clean comparison and isolated ink previews.
- Undo/redo, local drafts and validated shareable recipes.

PNG exports and texture alpha masks are always 900 x 1080, independent of screen size. SVG exports embed the rendered print and recipe metadata: they preserve appearance, but are not editable vector lettering. Use the JSON recipe to continue editing. Preview isolation and clean comparison apply to image exports. Guide grids and selection handles do not export.

Custom fonts remain on the device and are embedded in recipes. Large font recipes may exceed browser storage; the editor reports this and still allows recipe download. WebGL2 is required for textured rendering and image export; without it, live multiplied text/shapes remain visible.

## Structure

`components/studio` owns the interface and editor. `lib/studio.ts` defines the versioned recipe, validation and compositions. `components/riso/overprint.tsx` and `lib/riso/shader.ts` form the shared print engine, ported from YGB and extended with the earlier Type and Overprint treatments. `lib/print-assets.ts` supplies shared backgrounds and local font loading.

The UI follows YGB's Outfit type, mono labels, white/grey surfaces and blue/orange/lime accents, with progressive disclosure informed by YGB Kit. It does not depend on the private kit package. Fonts are bundled under OFL licences in `public/fonts`. YGB and the source spike remain untouched.

## Verify

```sh
pnpm test
pnpm lint
pnpm build
```

With the dev server on port 3000, run `pnpm test:browser` (or set `RISO_URL`). Install Chromium with `pnpm exec playwright install chromium` if needed. The smoke check covers presets, finishes, canvas editing, layers, persistence, exports, imports and phone/desktop layouts. Screenshots and exports go to ignored `.verification/`.

`node scripts/generate-previews.mjs` regenerates the composition thumbnails using the actual shared renderer. Run it after changing default artwork or textures.

pnpm retains YGB's minimum package age and no-trust-downgrade policy.

See `PORT_AUDIT.md` for the source comparison, restored details, and the remaining editable-SVG export gap.
