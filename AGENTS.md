# riso-web

Use pnpm. This is an independent Next.js app, not the spike or the YGB site.

Read the relevant Next.js documentation under `node_modules/next/dist/docs` before changing framework behavior. Use webpack for dev and build, matching YGB's CSS HMR setup.

Keep reusable rendering in `components/riso` and `lib/riso`, studio state and validation in `lib/studio.ts`, and UI in `components/studio`. This is one editor and one print engine. Recipes are version 2 only; there are no readers for the spike or study formats.

Ink slots A-D are stable, even when hidden or assigned identical colours. Overlap bitmasks use those slots. Print coordinates and exports are fixed at 900 x 1080. Enforce the 48-element total and 16-element-per-ink limits. Keep DOM transforms, serialized transforms and canvas rasterization consistent. Do not send fonts or artwork to a server.

UI uses Outfit throughout and white/grey surfaces. Orange is `primary` (the main action and brand), lime is `secondary` (secondary actions) and blue is `accent` (selected states, focus and the transform frame). Colours, type sizes, weights and shadows are tokens in the `app/globals.css` `@theme`; components style themselves with Tailwind classes. Detailed controls use progressive disclosure. Maintain keyboard labels and responsive layouts.

Verify with `pnpm test`, `pnpm lint`, and `pnpm build`. Run `pnpm test:browser` (`tests/smoke.mjs`) against the dev server for rendering, export, interaction, persistence and mobile checks. Do not commit `.verification` or build output.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
