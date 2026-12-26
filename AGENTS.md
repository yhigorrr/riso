# riso

Rules for any coding agent working in this repository. Build with the studio's own tokens and
components. Read the code named here before adding anything new.

Use pnpm. Read the relevant Next.js documentation under `node_modules/next/dist/docs` before
changing framework behaviour. Dev and build run on Turbopack, with Tailwind through the
`@tailwindcss/turbopack` loader in `next.config.ts`.

## Tokens

All tokens live in `app/globals.css`. The `@theme` blocks reset Tailwind's defaults for fonts,
type sizes and breakpoints, so only these names exist:

- Colour roles: `background`, `foreground`, `muted`, `muted-foreground`, `border`, `primary`,
  `primary-foreground`, `secondary`, `secondary-foreground`, `accent`, `accent-foreground`.
  Use them as `bg-muted`, `text-muted-foreground`, `border-border`, `bg-accent/15`. The raw
  palette (`--blue`, `--ultra-blue`, `--pale-grey` ...) in `:root` feeds the roles and is never
  used in a component. `accent` (ultra blue) marks selection, focus and the transform frame.
- Type: `font-sans` (Outfit, the whole UI) and `font-wordmark` (Zarathustra, the wordmark
  only). Sizes `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-wordmark`,
  `text-display`. Weights are Tailwind's (`font-semibold`, `font-bold`).
- Shadows: `shadow-pill`, `shadow-artboard`, `shadow-pop`, `shadow-drawer`, `text-shadow-chip`.
- Breakpoints: `phone` (768px), `desktop` (1100px), `wide` (1500px). Phone layouts use
  `max-phone:`; `sm:`, `md:` and `lg:` do not exist here.
- Spacing and radii are Tailwind's default scale. Controls are `rounded-lg`, swatches and
  larger surfaces `rounded-xl` or `rounded-2xl`, pills `rounded-full`.
- Utilities and variants: `crosshair`, `print-grid`, and `thumb:` for range thumbs.
- Motion: the `motion` library, with `PANEL_EASE` from `lib/ease.ts` for panels and reveals.

Ink colours are not UI colours. They belong to recipes (`palettes` and `makeRecipe` in
`lib/studio.ts`) and reach the print through the engine, never through a class.

## Components

Reuse these before writing a new one. Each is in `components/studio/controls.tsx` unless a
path is given.

- `ControlSection`: a titled section of the side panel, with optional actions, ending in a
  separator.
- `Separator`: the hairline divider, horizontal or `vertical`.
- `Field`: a label over one input.
- `TextInput`: the single-line text field.
- `TextButton`: a text-only action.
- `IconButton`: a square icon button with its own tooltip; `aria-pressed` gives the selected
  look.
- `Advanced`: the collapsed "more" reveal for detailed settings. New fine-grained controls go
  inside one.
- `Slider`: the block slider with a value readout (`min`, `max`, `step`, `unit`).
- `Segments`: a choice between a few options, with a sliding pill.
- `Select`: a dropdown for longer option lists.
- `DimensionInput`: a number field with steppers; Shift steps by 10.
- `ColorPicker` (`components/studio/color-picker.tsx`): a swatch that opens a colour picker.
- `ScrollArea` (`components/shared/scroll-area.tsx`): a scroll container with the studio's
  thumb. Native scrollbars are hidden globally.
- `Toaster` (`components/studio/toaster.tsx`): mounted once in the studio; call `toast()`
  from `sonner`.
- `Wordmark` (`components/studio/wordmark.tsx`): the logotype.
- `TouchVisualiser` (`components/shared/touch-visualiser.tsx`): a ring at every touch, for
  screen recordings. `?touches` turns it on, `?touches=off` turns it off.

The side panel is four sections, each its own file in `components/studio`:
`composition-panel.tsx`, `element-panel.tsx`, `ink-panel.tsx` and `print-panel.tsx`. A new
setting goes into the section it belongs to. `stage.tsx` is the artboard and `studio.tsx`
lays out the page.

## Print engine and plates

- The engine is `Print`, `Ink` and `SelectionBox` from
  [`riso-ink`](https://github.com/yhigorrr/riso-ink), compiled from source through
  `transpilePackages`. The WebGL2 shader, grain, bleed and plate compositing live there, so a
  change to how ink prints is made in that repository, not here.
- `components/studio/stage.tsx` places elements on their plates, applies each ink's
  registration offset and draws the transform frame as a moveable able.
- `lib/riso/shapes.ts` holds the shape paths. `lib/studio.ts` owns the recipe type,
  compositions, limits and `parseStudio` validation. `lib/use-recipe.ts` holds undo, redo and
  drafts. `types/riso.ts` holds the shared ink types.
- Ink slots A-D are stable, even when hidden or given identical colours. Print coordinates and
  exports are fixed at 900 x 1080. Enforce the 48-element total and 16-per-ink limits. Keep
  DOM transforms, serialized transforms and canvas rasterization consistent.
- Recipes are version 2 only. Fonts and artwork stay on the device; never send them to a
  server.

## Rules

- No hard-coded colour, size, shadow or breakpoint where a token exists. No raw hex, `rgb()`
  or bracketed px value in a component class.
- No new component where one above fits. A new primitive that two panels need goes in
  `controls.tsx`.
- Every control has a label (the `label` prop on the primitives) and works by keyboard.
- Check the phone layout (`max-phone:`) for any panel change.

## Before finishing

Run `pnpm lint` (which also fails on any comment beyond a short section label),
`pnpm lint:tw`, `pnpm test` and `pnpm build`. With the dev server on port
3000, run `pnpm test:browser` (`tests/smoke.mjs`): it loads the page and checks rendering,
exports, editing, persistence and the phone layout. Do not commit `.verification` or build
output.

## Landing a change

Open a pull request only when asked to land a change. Every change reaches `main` through one,
squashed to a single commit, and GitHub refuses the merge until the `checks` job passes.

- Merge it yourself once the checks pass if nothing anyone sees or feels has changed: logic
  fixes, refactors, tests and dependency updates.
- Leave it open for yhigor if it changes the print, layout, colour, type, motion, copy or how
  editing behaves. The README, this file and the checks wait for him too.
- If you are not sure which it is, leave it open.

A pull request that waits shows rendered options side by side, or before and after when there is
only one, on desktop and phone. Write it as the agent. The `Pick` line is yhigor's: leave it
empty, and never comment or approve as if you were him, even though you use his account.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
