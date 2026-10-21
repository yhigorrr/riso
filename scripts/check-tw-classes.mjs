// Flags Tailwind classes with a canonical v4 spelling (what IntelliSense squiggles). --fix rewrites them.
// Usage: node scripts/check-tw-classes.mjs [--fix] [--css app/globals.css] [extra dirs...]
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { __unstable__loadDesignSystem } from "tailwindcss";

const root = path.resolve(import.meta.dirname, "..");
const { values, positionals: extra } = parseArgs({
    options: { fix: { type: "boolean" }, css: { type: "string", default: "app/globals.css" } },
    allowPositionals: true,
});
const fix = values.fix;
const entry = path.join(root, values.css);

function resolveCss(id, base) {
    if (id.startsWith(".")) return path.resolve(base, id);
    const parts = id.split("/");
    const pkg = parts.splice(0, id.startsWith("@") ? 2 : 1).join("/");
    const dir = path.join(root, "node_modules", pkg);
    const json = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
    const sub = parts.join("/");
    const exp = json.exports?.[sub ? `./${sub}` : "."];
    const style = typeof exp === "string" ? exp : exp?.style;
    return path.join(dir, style ?? (sub || json.style || "index.css"));
}

const ds = await __unstable__loadDesignSystem(readFileSync(entry, "utf8"), {
    base: path.dirname(entry),
    async loadStylesheet(id, base) {
        const file = resolveCss(id, base);
        return { path: file, base: path.dirname(file), content: readFileSync(file, "utf8") };
    },
});

function* walk(dir) {
    if (!existsSync(dir)) return;
    for (const name of readdirSync(dir)) {
        if (["node_modules", ".next", ".git", ".claude", "design_handoff"].includes(name)) continue;
        const file = path.join(dir, name);
        if (statSync(file).isDirectory()) yield* walk(file);
        else if (/\.(tsx|ts|jsx|js|mdx)$/.test(name)) yield file;
    }
}

const edge = String.raw`\s"'` + "`{}";
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
let count = 0;

for (const file of [...walk(root), ...extra.flatMap((d) => [...walk(path.resolve(root, d))])]) {
    const src = readFileSync(file, "utf8");
    const out = src
        .split("\n")
        .map((line, i) => {
            const tokens = new Set(line.match(new RegExp(`[^${edge}]+`, "g")) ?? []);
            for (const t of tokens) {
                if (!/[-:[]/.test(t) || !ds.candidatesToCss([t])[0]) continue;
                const [canon] = ds.canonicalizeCandidates([t], { rem: 16 });
                if (!canon || canon === t) continue;
                // rem brackets stay unless they land on a whole step
                if (/rem\]/.test(t) && !/-\d+$/.test(canon)) continue;
                count++;
                console.log(
                    `${path.relative(root, file).replace(/^node_modules[\/]/, "")}:${i + 1}  ${t} -> ${canon}`,
                );
                line = line.replace(
                    new RegExp(`(^|[${edge}])${escape(t)}(?=[${edge}]|$)`, "g"),
                    (_, pre) => pre + canon,
                );
            }
            return line;
        })
        .join("\n");
    if (fix && out !== src) writeFileSync(file, out);
}

console.log(
    count
        ? `\n${count} non-canonical class(es)${fix ? " fixed" : ", run with --fix"}`
        : "All classes canonical",
);
process.exitCode = count && !fix ? 1 : 0;
