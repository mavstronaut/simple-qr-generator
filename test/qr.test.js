import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import { parseCliArgs, renderQr, run, UsageError } from "../src/index.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bin = path.join(root, "bin", "qr-gen.js");

function decodePng(buffer) {
  const png = PNG.sync.read(buffer);
  const result = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  return { text: result?.data, width: png.width };
}

test("defaults to qrcode.png with sensible options", () => {
  const opts = parseCliArgs(["https://example.com"]);
  assert.deepEqual(opts, {
    help: false,
    text: "https://example.com",
    format: "png",
    output: "qrcode.png",
    size: 512,
    margin: 4,
    ecLevel: "M",
    dark: "#000000",
    light: "#ffffff",
  });
});

test("picks the format from the output extension", () => {
  assert.equal(parseCliArgs(["hi", "code.SVG"]).format, "svg");
  assert.equal(parseCliArgs(["hi", "code.png"]).format, "png");
  assert.equal(parseCliArgs(["hi", "-f", "terminal"]).output, null);
});

test("rejects bad input with a clear message", () => {
  assert.throws(() => parseCliArgs([]), UsageError);
  assert.throws(() => parseCliArgs(["hi", "-s", "10"]), /--size/);
  assert.throws(() => parseCliArgs(["hi", "-e", "Z"]), /--ec/);
  assert.throws(() => parseCliArgs(["hi", "--dark", "blue"]), /--dark/);
  assert.throws(() => parseCliArgs(["hi", "-f", "gif"]), /--format/);
});

test("PNG output decodes back to the original text", async () => {
  const text = "https://example.com/path?q=1";
  const png = await renderQr({ text, size: 300 });
  const decoded = decodePng(png);
  assert.equal(decoded.text, text);
  assert.equal(decoded.width, 300);
});

test("custom colors still decode", async () => {
  const png = await renderQr({ text: "colors", dark: "#1e3a8a", light: "#fef3c7", ecLevel: "H" });
  assert.equal(decodePng(png).text, "colors");
});

test("SVG output is a valid SVG with the chosen colors", async () => {
  const svg = await renderQr({ text: "svg test", format: "svg", dark: "#1e3a8a" });
  assert.match(svg, /^<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /#1e3a8a/i);
});

test("run writes the file and reports where", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "qr-"));
  const logs = [];
  const out = await run(["hello world", "hello.png"], { cwd: dir, log: (m) => logs.push(m) });
  assert.equal(out, path.join(dir, "hello.png"));
  assert.equal(decodePng(readFileSync(out)).text, "hello world");
  assert.match(logs[0], /^Saved /);
});

test("CLI exits non-zero with usage on bad input", () => {
  const res = spawnSync(process.execPath, [bin, "hi", "--size", "abc"], { encoding: "utf-8" });
  assert.equal(res.status, 1);
  assert.match(res.stderr, /--size/);
  assert.match(res.stderr, /Usage: qr-gen/);
});

test("CLI fails cleanly on an unknown option", () => {
  const res = spawnSync(process.execPath, [bin, "hi", "--nope"], { encoding: "utf-8" });
  assert.equal(res.status, 1);
  assert.match(res.stderr, /Error:/);
});

test("CLI prints help", () => {
  const res = spawnSync(process.execPath, [bin, "--help"], { encoding: "utf-8" });
  assert.equal(res.status, 0);
  assert.match(res.stdout, /Usage: qr-gen/);
});
