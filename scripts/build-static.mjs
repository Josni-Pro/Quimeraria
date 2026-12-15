// Prepara la versión pública del juego en dist/. Copia docs/ y quita las
// páginas de desarrollo (diagnóstico, laboratorios, galerías de lotes y
// herramientas de prueba), así el público no puede abrirlas.
import { access, cp, mkdir, readFile, readdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const input = new URL("docs/", root);
const output = new URL("dist/", root);

export const DEV_ONLY = [
  "diagnostics.html", "diagnostics.js", "diagnostics.css", "dev-tools.js", "art-coverage.js",
  "pack-lab.html", "pack-lab.js", "pack-diagnostics.js",
  "aberraciones.html", "aberration-gallery.js", "fusion-art-gallery.js",
  ...[1, 2, 3, 4, 5].flatMap(n => [`lote-0${n}.html`, `lote-0${n}.js`])
];

await Promise.all(["index.html", "arena.html", ".nojekyll", "app.js", "assets/"].map(path => access(new URL(path, input))));
await rm(output, { recursive: true, force: true });
await mkdir(output);
await cp(input, output, { recursive: true });
await Promise.all(DEV_ONLY.map(path => rm(new URL(path, output), { force: true })));

// Ningún archivo público puede depender de uno de desarrollo.
const removed = new Set(DEV_ONLY);
const scripts = (await readdir(output, { recursive: true })).filter(path => /\.(js|html)$/.test(path));
for (const path of scripts) {
  const text = await readFile(new URL(path, output), "utf8");
  for (const [, target] of text.matchAll(/(?:from\s+|src=|href=)["']\.\/([^"'#?]+)["']/g)) {
    if (removed.has(target)) throw new Error(`${path} enlaza ${target}, que solo existe en desarrollo.`);
  }
}
console.log(`Versión pública preparada en ${fileURLToPath(output)}`);
