import { spawn } from "node:child_process";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
} from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = "design/og-image.html";
const target = resolve(root, "public/og-image.png");

const types = {
  ".html": "text/html; charset=utf-8",
  ".woff2": "font/woff2",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

function chromeBinary() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;

  const playwright = join(homedir(), "Library/Caches/ms-playwright");
  if (existsSync(playwright)) {
    for (const entry of readdirSync(playwright).filter((name) => name.startsWith("chromium"))) {
      for (const candidate of [
        join(playwright, entry, "chrome-headless-shell-mac-arm64/chrome-headless-shell"),
        join(playwright, entry, "chrome-headless-shell-linux64/chrome-headless-shell"),
        join(playwright, entry, "chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium"),
        join(playwright, entry, "chrome-linux/chrome"),
      ]) {
        if (existsSync(candidate)) return candidate;
      }
    }
  }

  for (const candidate of [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ]) {
    if (existsSync(candidate)) return candidate;
  }

  throw new Error("No Chrome found. Set CHROME_PATH to a headless-capable Chrome binary.");
}

const server = createServer((request, response) => {
  const path = join(root, decodeURIComponent(new URL(request.url, "http://local").pathname));
  if (!path.startsWith(root) || !existsSync(path) || !statSync(path).isFile()) {
    response.writeHead(404).end("not found");
    return;
  }
  response.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" });
  createReadStream(path).pipe(response);
});

await new Promise((done) => server.listen(0, "127.0.0.1", done));
const { port } = server.address();

mkdirSync(dirname(target), { recursive: true });

const args = [
  "--headless",
  "--disable-gpu",
  "--no-sandbox",
  "--hide-scrollbars",
  "--force-device-scale-factor=1",
  "--window-size=1200,630",
  "--virtual-time-budget=4000",
  `--screenshot=${target}`,
  `http://127.0.0.1:${port}/${source}`,
];

const exit = await new Promise((done) => {
  const child = spawn(chromeBinary(), args, { stdio: ["ignore", "inherit", "inherit"] });
  child.on("close", done);
});
server.close();

if (exit !== 0) process.exit(exit ?? 1);

const png = readFileSync(target);
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
console.log(`public/og-image.png — ${width}x${height}, ${(png.length / 1024).toFixed(1)} KB`);

if (width !== 1200 || height !== 630) {
  console.error("Wrong dimensions, expected 1200x630.");
  process.exit(1);
}
