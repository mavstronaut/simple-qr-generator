# simple-qr-generator

A small command-line tool (and library) for making QR codes as PNG, SVG, or right in the terminal. Pick the size, colors, margin and error correction level, and it checks your options before writing anything.

## Requirements

- Node.js 22 or newer

## Install

```bash
git clone https://github.com/mavstronaut/simple-qr-generator.git
cd simple-qr-generator
npm install
npm link   # optional: makes the qr-gen command available everywhere
```

Without `npm link`, run it as `node bin/qr-gen.js` instead of `qr-gen`.

## Usage

```bash
# PNG in the current folder (qrcode.png)
qr-gen https://example.com

# The output extension picks the format
qr-gen https://example.com site.svg

# Bigger, branded, and more damage-tolerant
qr-gen https://example.com brand.png --size 1024 --dark "#1e3a8a" --light "#fef3c7" --ec H

# Print it in the terminal to scan straight off the screen
qr-gen https://example.com -f terminal

# Anything text works, like Wi-Fi details
qr-gen "WIFI:T:WPA;S:MyNetwork;P:secret;;" wifi.png
```

## Options

| Flag | Description | Default |
|------|-------------|---------|
| `-f, --format <type>` | `png`, `svg` or `terminal`. Overrides the output extension | from extension, else `png` |
| `-s, --size <px>` | Image width in pixels (64 to 4096) | `512` |
| `-m, --margin <n>` | Quiet zone around the code, in modules (0 to 20) | `4` |
| `-e, --ec <level>` | Error correction: `L`, `M`, `Q` or `H` | `M` |
| `--dark <hex>` | Color of the modules | `#000000` |
| `--light <hex>` | Background color | `#ffffff` |
| `-h, --help` | Show help | |

Higher error correction makes a code that still scans when part of it is covered (by a logo, say), at the cost of a denser pattern. Keep a strong contrast between `--dark` and `--light`, with the dark color on the modules, or some phone scanners will struggle.

## Use it as a library

```js
import { writeFile } from "node:fs/promises";
import { renderQr } from "simple-qr-generator";

const png = await renderQr({ text: "https://example.com", size: 600, ecLevel: "Q" });
await writeFile("code.png", png);

const svg = await renderQr({ text: "https://example.com", format: "svg", dark: "#1e3a8a" });
```

`renderQr` returns a `Buffer` for PNG and a string for SVG or terminal output.

## Development

```bash
npm test
```

The tests decode the generated PNGs back to text to check that every code actually scans.

## License

[MIT](LICENSE)
