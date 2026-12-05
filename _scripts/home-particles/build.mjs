import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const source = new URL("./", import.meta.url);
const assets = new URL("../../assets/", source);
const lock = JSON.parse(await readFile(new URL("particle-source-lock.json", source), "utf8"));
for (const file of lock.files) {
  const bytes = await readFile(new URL(file.suggested_local_path, source));
  if (bytes.length !== file.bytes || createHash("sha256").update(bytes).digest("hex") !== file.sha256) {
    throw new Error("React Bits checksum mismatch in " + file.suggested_local_path);
  }
}

const result = await build({
  entryPoints: [fileURLToPath(new URL("mount.jsx", source))],
  bundle: true,
  jsx: "automatic",
  minify: true,
  format: "esm",
  target: "es2021",
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"' },
  banner: { js: "/*! Homepage particles. Third-party licenses: home-particles.LICENSE.txt */" },
  outfile: "home-motion.js",
  write: false,
});
for (const output of result.outputFiles) {
  const name = output.path.endsWith(".css") ? "css/home-particles.min.css" : "js/home-motion.js";
  await writeFile(new URL(name, assets), output.contents);
}

const componentLicense = await readFile(new URL("vendor/react-bits/Particles/LICENSE.md", source), "utf8");
const reactLicense = await readFile(new URL("../../node_modules/react/LICENSE", source), "utf8");
await writeFile(
  new URL("js/home-particles.LICENSE.txt", assets),
  "React Bits Particles\n\n" + componentLicense + "\nReact, React DOM and Scheduler\n\n" + reactLicense
);
