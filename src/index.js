import { writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import QRCode from "qrcode";

export const FORMATS = ["png", "svg", "terminal"];
export const EC_LEVELS = ["L", "M", "Q", "H"];

const HEX_COLOR = /^#?([0-9a-f]{6}|[0-9a-f]{8})$/i;

export const HELP = `Usage: qr-gen <text-or-url> [output] [options]

Generate a QR code as a PNG, an SVG, or in the terminal.

Arguments:
  text-or-url            What the QR code should contain
  output                 File to write (default: qrcode.png). The extension
                         picks the format: .png or .svg

Options:
  -f, --format <type>    png, svg or terminal (overrides the extension)
  -s, --size <px>        Image width in pixels (default: 512)
  -m, --margin <n>       Quiet zone in modules (default: 4)
  -e, --ec <level>       Error correction: L, M, Q or H (default: M)
      --dark <hex>       Color of the modules (default: #000000)
      --light <hex>      Background color (default: #ffffff)
  -h, --help             Show this help

Examples:
  qr-gen https://example.com
  qr-gen https://example.com code.svg --dark "#1e3a8a"
  qr-gen "WIFI:T:WPA;S:MyNetwork;P:secret;;" wifi.png -e H -s 1024
  qr-gen https://example.com -f terminal`;

export class UsageError extends Error {}

function toInt(value, name, min, max) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new UsageError(`${name} must be a whole number from ${min} to ${max}`);
  }
  return n;
}

function toColor(value, name) {
  if (!HEX_COLOR.test(value)) {
    throw new UsageError(`${name} must be a hex color like #1e3a8a`);
  }
  return value.startsWith("#") ? value : `#${value}`;
}

export function parseCliArgs(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      format: { type: "string", short: "f" },
      size: { type: "string", short: "s", default: "512" },
      margin: { type: "string", short: "m", default: "4" },
      ec: { type: "string", short: "e", default: "M" },
      dark: { type: "string", default: "#000000" },
      light: { type: "string", default: "#ffffff" },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  if (values.help) return { help: true };

  const [text, output] = positionals;
  if (!text) throw new UsageError("Missing the text or URL to encode");
  if (positionals.length > 2) throw new UsageError(`Unexpected argument: ${positionals[2]}`);

  let format = values.format?.toLowerCase();
  if (format === undefined) {
    const ext = path.extname(output ?? "").slice(1).toLowerCase();
    format = ext === "svg" ? "svg" : "png";
  }
  if (!FORMATS.includes(format)) {
    throw new UsageError(`--format must be one of: ${FORMATS.join(", ")}`);
  }

  const ecLevel = values.ec.toUpperCase();
  if (!EC_LEVELS.includes(ecLevel)) {
    throw new UsageError(`--ec must be one of: ${EC_LEVELS.join(", ")}`);
  }

  return {
    help: false,
    text,
    format,
    output: format === "terminal" ? null : output ?? `qrcode.${format}`,
    size: toInt(values.size, "--size", 64, 4096),
    margin: toInt(values.margin, "--margin", 0, 20),
    ecLevel,
    dark: toColor(values.dark, "--dark"),
    light: toColor(values.light, "--light"),
  };
}

/**
 * Render a QR code. Returns a Buffer for PNG and a string for SVG or terminal.
 */
export async function renderQr({ text, format = "png", size = 512, margin = 4, ecLevel = "M", dark = "#000000", light = "#ffffff" }) {
  const options = { errorCorrectionLevel: ecLevel, margin, width: size, color: { dark, light } };
  if (format === "png") return QRCode.toBuffer(text, { ...options, type: "png" });
  if (format === "svg") return QRCode.toString(text, { ...options, type: "svg" });
  if (format === "terminal") return QRCode.toString(text, { ...options, type: "terminal", small: true });
  throw new Error(`Unknown format: ${format}`);
}

export async function run(argv, { cwd = process.cwd(), log = console.log } = {}) {
  const opts = parseCliArgs(argv);
  if (opts.help) {
    log(HELP);
    return null;
  }
  const result = await renderQr(opts);
  if (opts.format === "terminal") {
    log(result);
    return null;
  }
  const outPath = path.resolve(cwd, opts.output);
  await writeFile(outPath, result);
  log(`Saved ${outPath}`);
  return outPath;
}
