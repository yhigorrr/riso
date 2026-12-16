# Riso

[![Checks](https://github.com/yhigorrr/riso/actions/workflows/checks.yml/badge.svg)](https://github.com/yhigorrr/riso/actions/workflows/checks.yml)

A risograph studio in the browser: set type and shapes on up to four ink plates, then print
them with grain, overlap and misregistration. Live at
[riso.yhigorrr.xyz](https://riso.yhigorrr.xyz).

![The studio on desktop](.github/readme/riso-readme-01-studio-desktop.webp)

## Run

Needs Node 20.9 or later, pnpm 10 (`corepack enable`) and a browser with WebGL2.

```sh
pnpm install
pnpm dev
```

Then open http://localhost:3000. `pnpm test`, `pnpm lint` and `pnpm build` check the code;
`pnpm test:browser` drives the running studio in Chromium.

## How the effect works

A risograph prints one colour at a time. Each ink has its own drum and stencil, and the sheet
runs through the machine once per colour. The studio keeps that model: every element belongs
to one of four ink slots, A to D, and each slot is drawn to its own plate, a mask of where that
ink lands.

The plates meet on the GPU by multiplication. Each ink darkens the page by its own colour
wherever it covers, so yellow over blue gives green and two inks always make something darker
than either, as translucent riso ink does on paper.

The paper never lands in exactly the same place twice, so each plate carries its own small
offset and rotation about the centre of the sheet. Every element on that ink moves with it:

```ts
const registration = (ink: number) => {
    const r = recipe.registration[ink];
    return new DOMMatrix()
        .translate(450 + r.x, 540 + r.y)
        .rotate(r.rotation)
        .translate(-450, -540);
};
```

Ink also doesn't take evenly. In the [engine](https://github.com/yhigorrr/riso-ink)'s
shader, each plate's edge is pushed about by soft noise (the bleed), then its coverage is
broken up by a fine speckle, a slow cloud across the sheet and the odd chip where no ink took.
The noise is seeded, so a recipe prints the same sheet every time, and it is measured in print
pixels, so the grain keeps its size when an element is scaled. Prints export at 900 x 1080.

## How this was built

This was actually my first vibe coding project. All I said was "I want a riso studio". Not the best experience, and very quickly I figured out that vibe coding, even now, needs a little more edge. A perspective, an angle or some sort of guidance.

As I was playing about, what I really got down into was the vibe of the effect. I studied lots of ref images as well as borrowing from my own design approaches: how textures work, the nuances of how they appear in analogue compared to digital, and how to recreate those details on a screen. It also took researching how Riso actually works, and through lots of iterations I found that the best approach was to recreate how the colours layer in real life - one plate per ink, printed over each other.

I took creative liberty with the final touches, like the grains, the noises and such.

Built with Claude Code, working to the rules in [AGENTS.md](AGENTS.md).

## Licence

Code under the [MIT licence](LICENSE). The fonts in `public/fonts` keep their own licences,
included beside each file.
