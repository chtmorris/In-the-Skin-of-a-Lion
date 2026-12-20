import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const result = await esbuild.build({
  entryPoints: [path.join(root, "src/main.js")],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2020"],
  write: false
});

const jsCode = result.outputFiles[0].text;
const htmlTemplate = fs.readFileSync(path.join(root, "src/index.html"), "utf8");
const safeJs = jsCode.replace(/<\/script>/gi, "<\\/script>");
const outHtml = htmlTemplate.replace(
  "<!-- BUNDLE_SCRIPT -->",
  () => "<script>" + safeJs + "</script>"
);

const distDir = path.join(root, "dist");
fs.mkdirSync(distDir, { recursive: true });
const outPath = path.join(distDir, "index.html");
fs.writeFileSync(outPath, outHtml, "utf8");
const kb = (Buffer.byteLength(outHtml, "utf8") / 1024).toFixed(1);
console.log("Built " + outPath + " (" + kb + " KB)");
