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
const template = "design/blog-cover.html";
const blogDir = resolve(root, "src/content/blog");
const outDir = resolve(root, "src/assets/blog");

// Per-post motif and caption. Covers are rendered for every post in the collection.
const covers = {
  "beginners-guide-to-flux-with-react": {
    motif: "flux",
    caption: "flux data flow",
    kicker: "React · Flux",
  },
  "history-store-in-flux": {
    motif: "history",
    caption: "pushState history",
    kicker: "React · Flux",
  },
  "i-made-the-switch-to-iterm-a-few-months-back": {
    motif: "iterm",
    caption: "hotkey overlay",
    kicker: "Terminal · Workflow",
  },
  "editor-themes": {
    motif: "themes",
    caption: "editor palette grid",
    kicker: "Vim · Editors",
  },
  "isomorphic-react-with-nodeexpress": {
    motif: "isomorphic",
    caption: "server · html · hydrate",
    kicker: "React · SSR",
  },
  "react-router-in-flux": {
    motif: "router",
    caption: "route tree",
    kicker: "React · Routing",
  },
  "trailing-comma-or-no-trailing-comma": {
    motif: "commas",
    caption: "diff without / with comma",
    kicker: "JavaScript · Code review",
  },
  "trailing-commas-update-let-prettier-decide": {
    motif: "trailingupdate",
    caption: "formatter owns the comma",
    kicker: "JavaScript · Tooling",
  },
  "while-working-on-an-old-project-i-wanted-to-make-it-responsive-while-doing-this-i-faced-the-usual-task-of-resizing-the-header-font":
    {
      motif: "rems",
      caption: "rem type scale",
      kicker: "CSS · Typography",
    },
  "where-i-draw-the-use-client-line-in-nextjs": {
    motif: "useclient",
    caption: "server / client boundary",
    kicker: "Next.js · Server Components",
  },
  "moving-local-ai-work-to-a-cloud-gpu": {
    motif: "gpu",
    caption: "laptop → ssh tunnel → l4",
    kicker: "AI · Cloud",
  },
  "moving-claude-code-sessions-to-instabox": {
    motif: "sessions",
    caption: "server keeps threads alive",
    kicker: "Claude Code · Cloud",
  },
  "building-ios-app-on-instabox": {
    motif: "ios",
    caption: "cloud mac + simulator",
    kicker: "iOS · Cloud",
  },
};

// One schematic per older post that carried no inline visual.
const figures = {
  "where-i-draw-the-use-client-line-in-nextjs": {
    file: "where-i-draw-the-use-client-line-in-nextjs-tree.png",
    motif: "clienttree",
    caption: "page-wide client boundary vs leaf client boundary",
  },
  "react-router-in-flux": {
    file: "react-router-in-flux-cycle.png",
    motif: "cycle",
    caption: "router → routes → component → actions cycle, broken by a proxy",
  },
  "isomorphic-react-with-nodeexpress": {
    file: "isomorphic-react-with-nodeexpress-flow.png",
    motif: "isoflow",
    caption: "same component tree: render on the server, hydrate in the browser",
  },
};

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

const frontmatter = (file) => {
  const text = readFileSync(file, "utf8");
  const block = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const title = block.match(/^title:\s*["']?(.*?)["']?\s*$/m)?.[1] ?? "";
  const date = block.match(/^publishDate:\s*["']?(.*?)["']?\s*$/m)?.[1] ?? "";
  const tags = [...block.matchAll(/^\s*-\s*["'](.*?)["']\s*$/gm)].map((m) => m[1]);
  return { title, date, tags };
};

const formatDate = (iso) => {
  const date = new Date(`${iso}T12:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
};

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
const chrome = chromeBinary();

const screenshot = async (params, target) => {
  mkdirSync(dirname(target), { recursive: true });
  const url = `http://127.0.0.1:${port}/${template}?${new URLSearchParams(params)}`;
  const args = [
    "--headless",
    "--disable-gpu",
    "--no-sandbox",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--window-size=1200,630",
    "--virtual-time-budget=4000",
    `--screenshot=${target}`,
    url,
  ];
  const exit = await new Promise((done) => {
    const child = spawn(chrome, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("close", (code) => {
      if (code) console.error(stderr);
      done(code);
    });
  });
  if (exit !== 0) throw new Error(`Chrome failed for ${target}`);
  const png = readFileSync(target);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (width !== 1200 || height !== 630) {
    throw new Error(`${target} is ${width}x${height}, expected 1200x630`);
  }
  return png.length;
};

const only = process.argv.includes("--only")
  ? process.argv[process.argv.indexOf("--only") + 1]
  : undefined;

const files = readdirSync(blogDir).filter((name) => name.endsWith(".md"));
let rendered = 0;

for (const file of files) {
  const slug = file.replace(/\.md$/, "");
  if (only && only !== slug) continue;
  const cover = covers[slug];
  if (!cover) throw new Error(`Missing cover config for ${slug}`);
  const { title, date, tags } = frontmatter(join(blogDir, file));
  if (!title || !date) throw new Error(`Missing frontmatter in ${file}`);

  const bytes = await screenshot(
    {
      title,
      date: formatDate(date),
      kicker: cover.kicker,
      tags: tags.join(","),
      motif: cover.motif,
      caption: cover.caption,
    },
    join(outDir, `${slug}-cover.png`),
  );
  console.log(`src/assets/blog/${slug}-cover.png — ${(bytes / 1024).toFixed(1)} KB`);

  const figure = figures[slug];
  if (figure) {
    const fbytes = await screenshot(
      {
        layout: "figure",
        motif: figure.motif,
        caption: figure.caption,
        tags: tags.join(","),
      },
      join(outDir, figure.file),
    );
    console.log(`src/assets/blog/${figure.file} — ${(fbytes / 1024).toFixed(1)} KB`);
  }
  rendered++;
}

server.close();
console.log(`Rendered ${rendered} post cover(s).`);
