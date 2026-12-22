// Post-build checks for GitHub Pages. Run after `npm run build`.
// Fails (exit 1) when something would break the deploy or leak a secret.
import fs from "node:fs";
import path from "node:path";

const dist = path.resolve("dist");
const errors = [];
const fail = (msg) => errors.push(msg);

if (!fs.existsSync(dist)) {
  console.error("dist/ not found. Run `npm run build` first.");
  process.exit(1);
}

for (const f of ["index.html", ".nojekyll", "robots.txt", "sitemap.xml", "favicon.svg", "og-image.png", "apple-touch-icon.png"]) {
  if (!fs.existsSync(path.join(dist, f))) fail(`Missing dist/${f}`);
}

const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
// Expected base: explicit, or inferred from the entry script (what vite.config.ts resolved).
const inferred = html.match(/<script[^>]+src="([^"]*?)assets\//)?.[1] ?? null;
const base = process.env.VITE_BASE_PATH || process.env.EXPECTED_BASE || inferred;
if (!base || !base.startsWith("/") || !base.endsWith("/")) fail(`Could not determine a valid base path (got "${base}")`);

// Every local asset referenced by index.html must exist, and must use the base path.
for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const ref = m[1];
  if (/^(https?:|data:|#|mailto:)/.test(ref)) continue;
  if (base && ref.startsWith("/") && !ref.startsWith(base)) fail(`index.html references "${ref}" outside base "${base}"`);
  const rel = base && ref.startsWith(base) ? ref.slice(base.length) : ref.replace(/^\.?\//, "");
  if (!fs.existsSync(path.join(dist, rel))) fail(`index.html references missing file "${ref}"`);
}
if (html.includes("%SITE_URL%")) fail("index.html still contains the %SITE_URL% placeholder");

// CSS url() references (fonts) must be relative or under the base path.
const assets = fs.readdirSync(path.join(dist, "assets"));
for (const css of assets.filter((f) => f.endsWith(".css"))) {
  const text = fs.readFileSync(path.join(dist, "assets", css), "utf8");
  for (const m of text.matchAll(/url\(([^)]+)\)/g)) {
    const ref = m[1].replace(/["']/g, "");
    if (ref.startsWith("data:")) continue;
    if (ref.startsWith("/") && base && !ref.startsWith(base)) fail(`${css} references "${ref}" outside base`);
    const file = ref.startsWith("/") ? path.join(dist, ref.slice((base ?? "/").length)) : path.join(dist, "assets", ref);
    if (!fs.existsSync(file)) fail(`${css} references missing "${ref}"`);
  }
}

// No private credentials in anything we publish.
const forbidden = [/service_role/i, /sb_secret_/, /SUPABASE_SERVICE_ROLE_KEY/, /RATE_LIMIT_PEPPER/];
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
for (const file of walk(dist).filter((f) => /\.(js|html|css|json|txt|xml|map)$/.test(f))) {
  const raw = fs.readFileSync(file, "utf8");
  // config.ts legitimately contains the two literals it uses to *reject* private keys:
  // startsWith("sb_secret_") and role === "service_role". The bundler may quote them
  // with ", ' or `. Remove exactly those guards; anything left over is a real hit.
  const text = raw
    .replace(/startsWith\((["'`])sb_secret_\1\)/g, "startsWith(<guard>)")
    .replace(/role\s*===\s*(["'`])service_role\1/g, "role===<guard>");
  for (const re of forbidden) {
    if (re.test(text)) fail(`${path.relative(dist, file)} contains ${re}`);
  }
  // A JWT whose payload says service_role.
  for (const m of raw.matchAll(/eyJ[A-Za-z0-9_-]+\.(eyJ[A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+/g)) {
    try {
      const payload = JSON.parse(Buffer.from(m[1], "base64url").toString("utf8"));
      if (payload.role === "service_role") fail(`${path.relative(dist, file)} embeds a service_role JWT`);
    } catch {
      /* not a JWT */
    }
  }
}

if (errors.length) {
  console.error("dist check FAILED:\n - " + errors.join("\n - "));
  process.exit(1);
}
console.log(`dist check OK (${walk(dist).length} files, base ${base ?? "not asserted"})`);
