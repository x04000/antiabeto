/// <reference types="vitest/config" />
import path from "node:path";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Base path resolution, in priority order:
 *  1. VITE_BASE_PATH (env var or .env file). Use "/" for a custom domain.
 *  2. Inside GitHub Actions: "/<repo>/" (or "/" for a <user>.github.io repo).
 *  3. Local development: "/".
 */
function resolveBase(env: Record<string, string>): string {
  const explicit = (env.VITE_BASE_PATH ?? "").trim();
  if (explicit) return normalizeBase(explicit);

  const repoSlug = process.env.GITHUB_REPOSITORY;
  if (process.env.GITHUB_ACTIONS === "true" && repoSlug) {
    const repo = repoSlug.split("/")[1] ?? "";
    if (!repo || repo.toLowerCase().endsWith(".github.io")) return "/";
    return `/${repo}/`;
  }
  return "/";
}

function normalizeBase(value: string): string {
  let base = value.startsWith("/") ? value : `/${value}`;
  if (!base.endsWith("/")) base += "/";
  return base;
}

/** Absolute public URL of the site, used by Open Graph tags, sitemap and robots. */
function resolveSiteUrl(env: Record<string, string>, base: string): string {
  const explicit = (env.VITE_SITE_URL ?? "").trim();
  if (explicit) return explicit.endsWith("/") ? explicit : `${explicit}/`;
  const owner = process.env.GITHUB_REPOSITORY_OWNER || process.env.GITHUB_REPOSITORY?.split("/")[0];
  if (process.env.GITHUB_ACTIONS === "true" && owner) {
    return `https://${owner.toLowerCase()}.github.io${base}`;
  }
  return `http://localhost:5173${base}`;
}

/** Emits sitemap.xml and robots.txt with the real public URL, and fills %SITE_URL% in index.html. */
function seoFiles(siteUrl: string): Plugin {
  return {
    name: "antiabeto-seo-files",
    transformIndexHtml(html) {
      return html.replaceAll("%SITE_URL%", siteUrl);
    },
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10);
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${siteUrl}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>
</urlset>
`,
      });
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}sitemap.xml\n`,
      });
    },
  };
}

/**
 * Stops the build if a private Supabase key was put in a VITE_ variable.
 * The runtime also refuses it, but by then the key would already be in the published JS.
 */
function assertNoPrivateKey(env: Record<string, string>) {
  for (const [name, raw] of Object.entries(env)) {
    if (!name.startsWith("VITE_")) continue;
    const value = (raw ?? "").trim();
    let isServiceJwt = false;
    const parts = value.split(".");
    if (parts.length === 3 && value.startsWith("eyJ")) {
      try {
        isServiceJwt = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")).role === "service_role";
      } catch {
        /* not a JWT */
      }
    }
    if (value.startsWith("sb_secret_") || isServiceJwt) {
      throw new Error(
        `${name} contiene una clave PRIVADA de Supabase. Build detenido para no publicarla. ` +
          "Usa la clave pública (sb_publishable_ o anon) y rota la privada en el panel de Supabase.",
      );
    }
  }
}

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "");
  assertNoPrivateKey(env);
  const base = resolveBase(env);
  const siteUrl = resolveSiteUrl(env, base);

  return {
    base,
    plugins: [react(), tailwindcss(), seoFiles(siteUrl)],
    resolve: {
      alias: {
        // Production builds without VITE_DEMO_MODE get an inert stub instead of the demo
        // backend, so its seed data and demo key never reach the published bundle.
        ...(command === "build" && env.VITE_DEMO_MODE !== "true"
          ? { "@/lib/api/demo": path.resolve(import.meta.dirname, "./src/lib/api/demo-disabled.ts") }
          : {}),
        "@": path.resolve(import.meta.dirname, "./src"),
        "@shared": path.resolve(import.meta.dirname, "./supabase/functions/_shared"),
      },
    },
    build: {
      outDir: "dist",
      assetsDir: "assets",
      sourcemap: false,
      // The entry chunk is ~165 kB gzip, almost all React DOM + React Router.
      // Heavy pages (owner panel, canvas renderer) are already split out.
      chunkSizeWarningLimit: 600,
    },
    test: {
      environment: "jsdom",
      include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    },
  };
});
