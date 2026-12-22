#!/usr/bin/env node
// AntiAbeto setup wizard: `npm run setup`
//
// Walks through everything README.md describes for your own copy:
// Supabase login, project, migrations, secrets, Edge Functions, a live test,
// .env.local and (with the GitHub CLI) the Pages variables.
//
// Security rules it follows:
//   * It only ever reads and writes the PUBLIC key (sb_publishable_ or anon JWT).
//     It never asks for, reveals or stores the secret / service_role key.
//   * Private values (RATE_LIMIT_PEPPER) go straight to Supabase secrets through
//     a temporary file that is deleted right after, never into the repo.
//   * The database password is read without echo and passed to the Supabase CLI
//     through an environment variable, not the command line.
//
// Flags: --dry-run (print commands, run and write nothing), --lang=es|en, --help
// No dependencies beyond Node 20+. Supabase CLI runs through npx.

import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const DRY = argv.includes("--dry-run");
const IS_WIN = process.platform === "win32";
const TTY = Boolean(process.stdin.isTTY && process.stdout.isTTY);

// ───────────────────────────── language ─────────────────────────────
const langArg = argv.find((a) => a.startsWith("--lang="))?.slice(7);
const sysLocale = (process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale || "").toLowerCase();
const LANG = langArg === "en" || langArg === "es" ? langArg : /^(es|ca|gl|eu)/.test(sysLocale) ? "es" : "en";

const TEXT = {
  es: {
    tagline: "Esta Navidad, regala estupideces. Ahora, en tu propio Supabase.",
    intro: "Este asistente monta tu copia de AntiAbeto: base de datos, funciones, secretos, clave pública y publicación.",
    introSafe: "Solo maneja la clave pública. La clave secreta de Supabase nunca sale de Supabase.",
    introSkip: "Cada paso se puede saltar si ya lo hiciste antes. Puedes volver a ejecutarlo cuando quieras.",
    dry: "MODO ENSAYO: se muestran los comandos, pero no se ejecuta ni se escribe nada.",
    help: "Uso: npm run setup [-- --dry-run] [-- --lang=es|en]",
    yes: "s", no: "n", yesWords: ["s", "si", "sí", "y", "yes"], noWords: ["n", "no"],
    pressEnter: "Intro",
    steps: ["Comprobaciones", "Cuenta de Supabase", "Proyecto", "Base de datos", "Clave pública", "Dónde se publica", "Secretos", "Funciones", "Prueba en vivo", ".env.local", "GitHub Pages"],
    runStep: "¿Hacemos este paso?",
    failed: "Algo ha fallado. ¿Qué hacemos?",
    retry: "Reintentar", skip: "Saltar este paso", quit: "Salir",
    skipped: "saltado", done: "hecho", failedShort: "falló",
    nodeOld: (v) => `Necesitas Node 20 o más nuevo (tienes ${v}).`,
    nodeOk: (v) => `Node ${v}`,
    noModules: "Faltan las dependencias (node_modules). ¿Ejecuto npm install?",
    modulesOk: "Dependencias instaladas",
    gitOk: "Git disponible",
    gitMissing: "Git no está instalado. Lo necesitarás para subir el código a GitHub.",
    checkingLogin: "Comprobando tu sesión de Supabase",
    loginNeeded: "No has iniciado sesión en la CLI de Supabase. Se abrirá el navegador para entrar.",
    loginOk: "Sesión de Supabase activa",
    loginStill: "Sigue sin haber sesión. Prueba a ejecutar «npx supabase login» a mano.",
    loadingProjects: "Buscando tus proyectos",
    pickProject: "¿En qué proyecto lo instalo?",
    pasteRef: "Pegar el ref o la URL a mano",
    noProjects: "No he encontrado proyectos. Crea uno gratis en https://supabase.com/dashboard/new y vuelve aquí.",
    askRef: "Ref del proyecto o su URL (https://xxxx.supabase.co o el enlace del panel)",
    badRef: "Eso no parece un ref de Supabase (20 letras minúsculas).",
    usingProject: (ref) => `Proyecto: ${ref}`,
    dbPassIntro: "La contraseña de la base de datos la elegiste al crear el proyecto (se cambia en Project Settings > Database).",
    dbPass: "Contraseña de la base de datos (no se muestra; vacío para que te la pida la CLI)",
    linking: "Enlazando el proyecto",
    pushing: "Aplicando las migraciones (tablas, RLS, funciones privadas)",
    loadingKeys: "Leyendo la clave pública del proyecto",
    keyFound: (kind) => `Clave pública encontrada (${kind})`,
    keyNotFound: "No he podido leerla sola. Cópiala de Project Settings > API Keys.",
    askKey: "Clave pública (sb_publishable_... o la anon que empieza por eyJ)",
    keyPrivate: "¡Cuidado! Esa es una clave SECRETA. No la pegues nunca en la web. Usa la publishable o la anon.",
    keyBad: "No reconozco esa clave. Debe empezar por sb_publishable_ o ser un JWT con rol anon.",
    remoteFound: (r) => `Repositorio de GitHub detectado: ${r}`,
    askSite: "URL donde vivirá la web",
    siteBad: "Necesito una URL completa, por ejemplo https://tu-usuario.github.io/antiabeto/",
    origins: (o) => `Orígenes permitidos (CORS): ${o}`,
    loadingSecrets: "Mirando qué secretos tiene ya el proyecto",
    keepPepper: "Ya hay un RATE_LIMIT_PEPPER. ¿Lo mantengo? (cambiarlo solo reinicia los límites anti-spam)",
    newPepper: "Generado un RATE_LIMIT_PEPPER aleatorio de 256 bits",
    settingSecrets: "Guardando los secretos en Supabase",
    deploying: "Desplegando las 4 Edge Functions (create-tree, public-tree, send-gift, owner)",
    testing: "Llamando a public-tree con la clave pública",
    testOk: "Las funciones responden y la base de datos contesta",
    testWait: "Todavía no responde, espero unos segundos",
    envWrite: (f) => `¿Escribo la URL y la clave pública en ${f}?`,
    envBackup: (f) => `Copia de seguridad del anterior: ${f}`,
    envDone: (f) => `${f} listo (solo valores públicos)`,
    ghMissing: "No tienes la CLI de GitHub (gh). Te dejo los pasos para hacerlo a mano:",
    ghNoAuth: "La CLI de GitHub no tiene sesión. Ejecuta «gh auth login» y vuelve a lanzar el asistente, o hazlo a mano:",
    ghNoRepo: "No hay un repositorio de GitHub enlazado (git remote origin). Pasos a mano:",
    ghAsk: (r) => `¿Configuro las variables públicas y activo Pages en ${r}?`,
    ghVars: "Variables públicas guardadas en GitHub",
    ghPages: "GitHub Pages configurado para publicar con Actions",
    ghPagesFail: "No he podido activar Pages. Hazlo en Settings > Pages > Source: GitHub Actions.",
    manual1: "1. Sube el código a GitHub (git init, git add ., git commit, git push).",
    manual2: (u) => `2. Settings > Pages > Build and deployment > Source: GitHub Actions${u ? `  (${u}/settings/pages)` : ""}`,
    manual3: (u) => `3. Settings > Secrets and variables > Actions > Variables > New repository variable${u ? `  (${u}/settings/variables/actions)` : ""}`,
    manual4: "4. Haz push a main y espera a que termine la Action.",
    summary: "Resumen",
    nextTitle: "Y ahora",
    nextDev: "npm run dev            prueba la web en local contra tu Supabase",
    nextPush: "git push               publica en GitHub Pages",
    nextRerun: "npm run setup          vuelve a lanzar esto cuando quieras",
    siteWillBe: (u) => `Tu web: ${u}`,
    bye: "Que te regalen muchas estupideces.",
    needRef: "Hace falta elegir un proyecto en el paso «Proyecto».",
    needKey: "Hace falta la clave pública (paso «Clave pública»).",
    cmdFailed: (c, code) => `El comando terminó con error (${code}): ${c}`,
    choose: "Elige un número",
    wouldWrite: (f) => `(ensayo) escribiría ${f}:`,
  },
  en: {
    tagline: "This Christmas, give nonsense. Now on your own Supabase.",
    intro: "This wizard sets up your copy of AntiAbeto: database, functions, secrets, public key and publishing.",
    introSafe: "It only handles the public key. The Supabase secret key never leaves Supabase.",
    introSkip: "Every step can be skipped if you already did it. Run it again whenever you like.",
    dry: "DRY RUN: commands are printed, nothing is run or written.",
    help: "Usage: npm run setup [-- --dry-run] [-- --lang=es|en]",
    yes: "y", no: "n", yesWords: ["y", "yes", "s", "si", "sí"], noWords: ["n", "no"],
    pressEnter: "Enter",
    steps: ["Checks", "Supabase account", "Project", "Database", "Public key", "Where it is published", "Secrets", "Functions", "Live test", ".env.local", "GitHub Pages"],
    runStep: "Run this step?",
    failed: "Something failed. What now?",
    retry: "Retry", skip: "Skip this step", quit: "Quit",
    skipped: "skipped", done: "done", failedShort: "failed",
    nodeOld: (v) => `You need Node 20 or newer (you have ${v}).`,
    nodeOk: (v) => `Node ${v}`,
    noModules: "Dependencies are missing (node_modules). Run npm install?",
    modulesOk: "Dependencies installed",
    gitOk: "Git available",
    gitMissing: "Git is not installed. You will need it to push the code to GitHub.",
    checkingLogin: "Checking your Supabase session",
    loginNeeded: "You are not logged in to the Supabase CLI. A browser window will open to sign in.",
    loginOk: "Supabase session active",
    loginStill: "Still no session. Try running \"npx supabase login\" yourself.",
    loadingProjects: "Looking up your projects",
    pickProject: "Which project should it go into?",
    pasteRef: "Paste the ref or URL by hand",
    noProjects: "No projects found. Create a free one at https://supabase.com/dashboard/new and come back.",
    askRef: "Project ref or URL (https://xxxx.supabase.co or the dashboard link)",
    badRef: "That does not look like a Supabase ref (20 lowercase letters).",
    usingProject: (ref) => `Project: ${ref}`,
    dbPassIntro: "The database password is the one you chose when creating the project (change it in Project Settings > Database).",
    dbPass: "Database password (hidden; leave empty to let the CLI ask)",
    linking: "Linking the project",
    pushing: "Applying migrations (tables, RLS, private functions)",
    loadingKeys: "Reading the project's public key",
    keyFound: (kind) => `Public key found (${kind})`,
    keyNotFound: "Could not read it automatically. Copy it from Project Settings > API Keys.",
    askKey: "Public key (sb_publishable_... or the anon key starting with eyJ)",
    keyPrivate: "Careful! That is a SECRET key. Never put it in the website. Use the publishable or anon key.",
    keyBad: "I do not recognise that key. It must start with sb_publishable_ or be a JWT with the anon role.",
    remoteFound: (r) => `GitHub repository detected: ${r}`,
    askSite: "URL where the site will live",
    siteBad: "I need a full URL, for example https://your-user.github.io/antiabeto/",
    origins: (o) => `Allowed origins (CORS): ${o}`,
    loadingSecrets: "Checking which secrets the project already has",
    keepPepper: "RATE_LIMIT_PEPPER already exists. Keep it? (changing it only resets the anti-spam limits)",
    newPepper: "Generated a random 256-bit RATE_LIMIT_PEPPER",
    settingSecrets: "Saving the secrets in Supabase",
    deploying: "Deploying the 4 Edge Functions (create-tree, public-tree, send-gift, owner)",
    testing: "Calling public-tree with the public key",
    testOk: "The functions respond and the database answers",
    testWait: "Not answering yet, waiting a few seconds",
    envWrite: (f) => `Write the URL and public key to ${f}?`,
    envBackup: (f) => `Backup of the previous one: ${f}`,
    envDone: (f) => `${f} ready (public values only)`,
    ghMissing: "The GitHub CLI (gh) is not installed. Here are the manual steps:",
    ghNoAuth: "The GitHub CLI is not logged in. Run \"gh auth login\" and start the wizard again, or do it by hand:",
    ghNoRepo: "No GitHub repository is linked (git remote origin). Manual steps:",
    ghAsk: (r) => `Set the public variables and enable Pages on ${r}?`,
    ghVars: "Public variables saved on GitHub",
    ghPages: "GitHub Pages set to publish with Actions",
    ghPagesFail: "Could not enable Pages. Do it in Settings > Pages > Source: GitHub Actions.",
    manual1: "1. Push the code to GitHub (git init, git add ., git commit, git push).",
    manual2: (u) => `2. Settings > Pages > Build and deployment > Source: GitHub Actions${u ? `  (${u}/settings/pages)` : ""}`,
    manual3: (u) => `3. Settings > Secrets and variables > Actions > Variables > New repository variable${u ? `  (${u}/settings/variables/actions)` : ""}`,
    manual4: "4. Push to main and wait for the Action to finish.",
    summary: "Summary",
    nextTitle: "Next",
    nextDev: "npm run dev            try the site locally against your Supabase",
    nextPush: "git push               publish to GitHub Pages",
    nextRerun: "npm run setup          run this again whenever you like",
    siteWillBe: (u) => `Your site: ${u}`,
    bye: "May you receive plenty of nonsense.",
    needRef: "A project must be chosen in the \"Project\" step.",
    needKey: "The public key is needed (\"Public key\" step).",
    cmdFailed: (c, code) => `The command exited with an error (${code}): ${c}`,
    choose: "Pick a number",
    wouldWrite: (f) => `(dry run) would write ${f}:`,
  },
};
const t = TEXT[LANG];

// ───────────────────────────── terminal look ─────────────────────────────
const COLOR = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (s) => (COLOR ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const c = {
  bold: paint("1"), dim: paint("2"), green: paint("32"), gold: paint("33"), red: paint("31"),
  cream: paint("97"), forest: paint("38;5;29"), berry: paint("38;5;161"),
};
const out = (s = "") => process.stdout.write(`${s}\n`);
const ok = (s) => out(`  ${c.green("✓")} ${s}`);
const warn = (s) => out(`  ${c.gold("!")} ${s}`);
const bad = (s) => out(`  ${c.red("✗")} ${s}`);
const info = (s) => out(`  ${c.dim("›")} ${s}`);

function banner() {
  const g = c.forest, o = c.berry, s = c.gold;
  out();
  out(`              ${s("*")}`);
  out(`             ${g("/ \\")}`);
  out(`            ${g("/")} ${o("o")} ${g("\\")}`);
  out(`           ${g("/")} ${s("~")}   ${g("\\")}`);
  out(`          ${g("/")}  ${o("o")}  ${s("~")} ${g("\\")}`);
  out(`         ${g("/")} ${s("~")}    ${o("o")}  ${g("\\")}`);
  out(`        ${g("/_____________\\")}`);
  out(`              ${c.dim("|_|")}`);
  out();
  out(`     ${c.bold(c.berry("A N T I A B E T O"))}   ${c.dim("setup")}`);
  out(`     ${c.dim(t.tagline)}`);
  out();
}

function spinner(label) {
  if (!process.stdout.isTTY) {
    info(label);
    return { stop() {} };
  }
  const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
  let i = 0;
  const timer = setInterval(() => process.stdout.write(`\r  ${c.gold(frames[i++ % frames.length])} ${label} `), 80);
  return {
    stop() {
      clearInterval(timer);
      process.stdout.write("\r\x1b[2K");
    },
  };
}

// ───────────────────────────── input ─────────────────────────────
// With a terminal, one readline per question so child processes get stdin back.
// With piped input (tests, CI), one shared line queue so no line is lost.
let pipedLines = null;
function pipedLine() {
  if (!pipedLines) {
    pipedLines = { queue: [], waiters: [], closed: false };
    const rl = readline.createInterface({ input: process.stdin });
    rl.on("line", (l) => (pipedLines.waiters.length ? pipedLines.waiters.shift()(l) : pipedLines.queue.push(l)));
    rl.on("close", () => {
      pipedLines.closed = true;
      if (pipedLines.waiters.length) {
        out();
        bad("stdin closed");
        process.exit(1);
      }
    });
  }
  if (pipedLines.queue.length) return Promise.resolve(pipedLines.queue.shift());
  if (pipedLines.closed) {
    out();
    bad("stdin closed");
    process.exit(1);
  }
  return new Promise((res) => pipedLines.waiters.push(res));
}

async function ask(question, def = "") {
  const prompt = `  ${c.gold("?")} ${question}${def ? c.dim(` (${def})`) : ""}: `;
  let answer;
  if (TTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    answer = await new Promise((res) => rl.question(prompt, res));
    rl.close();
  } else {
    process.stdout.write(prompt);
    answer = await pipedLine();
    out(answer);
  }
  return answer.trim() || def;
}

async function askHidden(question) {
  if (!TTY || !process.stdin.setRawMode) return ask(question);
  process.stdout.write(`  ${c.gold("?")} ${question}: `);
  return new Promise((resolve) => {
    let value = "";
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener("data", onData);
          out();
          return resolve(value);
        }
        if (ch === "\u0003") {
          stdin.setRawMode(false);
          out();
          process.exit(130);
        }
        if (ch === "\u007f" || ch === "\b") {
          if (value) {
            value = value.slice(0, -1);
            process.stdout.write("\b \b");
          }
        } else if (ch >= " ") {
          value += ch;
          process.stdout.write("*");
        }
      }
    };
    stdin.on("data", onData);
  });
}

async function confirm(question, defYes = true) {
  for (;;) {
    const a = (await ask(`${question} [${defYes ? t.yes.toUpperCase() : t.yes}/${defYes ? t.no : t.no.toUpperCase()}]`)).toLowerCase();
    if (!a) return defYes;
    if (t.yesWords.includes(a)) return true;
    if (t.noWords.includes(a)) return false;
  }
}

async function choose(question, options, def = 1) {
  out(`  ${c.gold("?")} ${question}`);
  options.forEach((o, i) => out(`     ${c.gold(String(i + 1).padStart(2))}  ${o}`));
  for (;;) {
    const n = Number(await ask(t.choose, String(def)));
    if (Number.isInteger(n) && n >= 1 && n <= options.length) return n - 1;
  }
}

// ───────────────────────────── commands ─────────────────────────────
function quote(arg) {
  if (/^[\w@%+=:,./-]+$/.test(arg)) return arg;
  return IS_WIN ? `"${arg.replace(/"/g, '""')}"` : `'${arg.replace(/'/g, "'\\''")}'`;
}

/**
 * Runs a command. interactive: the user sees it and can answer its prompts.
 * Otherwise output is captured and returned. In dry-run it is only printed.
 */
function run(cmd, args, { interactive = false, env = {}, allowFail = false, readOnly = false } = {}) {
  const line = [cmd, ...args].map(quote).join(" ");
  const dry = DRY && !readOnly;
  if (interactive || dry) out(`  ${c.dim("$")} ${c.cream(line)}`);
  if (dry) return Promise.resolve({ code: 0, stdout: "", stderr: "", dry: true });
  return new Promise((resolve, reject) => {
    const child = spawn(line, {
      cwd: ROOT,
      shell: true,
      env: { ...process.env, ...env },
      stdio: interactive ? "inherit" : ["ignore", "pipe", "pipe"],
    });
    let stdout = "", stderr = "";
    child.stdout?.on("data", (d) => (stdout += d));
    child.stderr?.on("data", (d) => (stderr += d));
    child.on("error", (e) => (allowFail ? resolve({ code: -1, stdout, stderr: e.message }) : reject(e)));
    child.on("close", (code) => {
      if (code !== 0 && !allowFail) {
        const err = new Error(t.cmdFailed(line, code));
        err.detail = stderr.trim().split("\n").slice(-6).join("\n");
        return reject(err);
      }
      resolve({ code, stdout, stderr });
    });
  });
}

const supabase = (args, opts) => run("npx", ["--yes", "supabase", ...args], opts);

async function captured(label, fn) {
  const sp = spinner(label);
  try {
    return await fn();
  } finally {
    sp.stop();
  }
}

function parseJson(text) {
  const start = text.search(/[[{]/);
  if (start < 0) return null;
  try {
    return JSON.parse(text.slice(start));
  } catch {
    return null;
  }
}

/** Every string value anywhere in a parsed JSON value. */
function strings(value, acc = []) {
  if (typeof value === "string") acc.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, acc));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, acc));
  return acc;
}

// ───────────────────────────── keys and URLs ─────────────────────────────
function jwtRole(k) {
  const parts = k.split(".");
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"))?.role ?? null;
  } catch {
    return null;
  }
}
const isPrivateKey = (k) => k.startsWith("sb_secret_") || jwtRole(k) === "service_role";
const publicKeyKind = (k) => (k.startsWith("sb_publishable_") ? "publishable" : jwtRole(k) === "anon" ? "anon" : null);
const maskKey = (k) => (k.length > 24 ? `${k.slice(0, 18)}…${k.slice(-4)}` : k);

function parseRef(input) {
  const s = input.trim();
  return (
    s.match(/^([a-z]{20})$/)?.[1] ??
    s.match(/https?:\/\/([a-z]{20})\.supabase\.(?:co|in)/)?.[1] ??
    s.match(/project\/([a-z]{20})/)?.[1] ??
    null
  );
}

function parseGithubRemote(url) {
  const m = url.trim().match(/github\.com[:/]([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/);
  return m ? { owner: m[1], repo: m[2] } : null;
}

// ───────────────────────────── state and steps ─────────────────────────────
const state = { ref: null, url: null, key: null, keyKind: null, site: null, basePath: "", github: null, origins: [] };
const results = [];
const SKIP = Symbol("skip");
const total = t.steps.length;

async function step(index, fn, { optional = true } = {}) {
  const title = t.steps[index];
  out();
  out(`${c.dim(`[${String(index + 1).padStart(2)}/${total}]`)} ${c.bold(title)}`);
  out(c.dim(`  ${"─".repeat(Math.min(48, title.length + 10))}`));
  if (optional && !(await confirm(t.runStep, true))) {
    results.push({ title, status: "skip" });
    return SKIP;
  }
  for (;;) {
    try {
      const r = await fn();
      results.push({ title, status: r === SKIP ? "skip" : "ok" });
      return r;
    } catch (e) {
      bad(e.message);
      if (e.detail) out(c.dim(e.detail.replace(/^/gm, "      ")));
      const choice = await choose(t.failed, [t.retry, t.skip, t.quit]);
      if (choice === 0) continue;
      if (choice === 1) {
        results.push({ title, status: "fail" });
        return SKIP;
      }
      process.exit(1);
    }
  }
}

function requireRef() {
  if (!state.ref) throw new Error(t.needRef);
}

async function checks() {
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 20) throw new Error(t.nodeOld(process.versions.node));
  ok(t.nodeOk(process.versions.node));
  if (!fs.existsSync(path.join(ROOT, "node_modules"))) {
    if (await confirm(t.noModules, true)) await run("npm", ["install"], { interactive: true });
  } else ok(t.modulesOk);
  const git = await run("git", ["--version"], { allowFail: true, readOnly: true });
  if (git.code === 0) ok(t.gitOk);
  else warn(t.gitMissing);
}

async function listProjects() {
  const r = await supabase(["projects", "list", "--output-format", "json"], { allowFail: true });
  if (r.dry) return { ok: true, projects: [] };
  if (r.code !== 0) return { ok: false, projects: [] };
  const data = parseJson(r.stdout);
  const list = Array.isArray(data) ? data : Array.isArray(data?.projects) ? data.projects : [];
  const projects = list
    .map((p) => ({ ref: [p.ref, p.id, p.reference_id].find((x) => typeof x === "string" && /^[a-z]{20}$/.test(x)), name: p.name ?? "", region: p.region ?? "" }))
    .filter((p) => p.ref);
  return { ok: true, projects };
}

let projectCache = null;
async function account() {
  let res = await captured(t.checkingLogin, listProjects);
  if (!res.ok) {
    warn(t.loginNeeded);
    await supabase(["login"], { interactive: true });
    res = await captured(t.checkingLogin, listProjects);
    if (!res.ok) throw new Error(t.loginStill);
  }
  projectCache = res.projects;
  ok(t.loginOk);
}

async function project() {
  const projects = projectCache ?? (await captured(t.loadingProjects, listProjects)).projects;
  let ref = null;
  if (projects.length) {
    const labels = projects.map((p) => `${c.bold(p.name || p.ref)}  ${c.dim(`${p.ref}${p.region ? `  ${p.region}` : ""}`)}`);
    const i = await choose(t.pickProject, [...labels, t.pasteRef]);
    if (i < projects.length) ref = projects[i].ref;
  } else if (!DRY) {
    warn(t.noProjects);
  }
  while (!ref) {
    ref = parseRef(await ask(t.askRef));
    if (!ref) bad(t.badRef);
  }
  state.ref = ref;
  state.url = `https://${ref}.supabase.co`;
  ok(t.usingProject(`${ref}  ${c.dim(state.url)}`));
}

async function database() {
  requireRef();
  info(t.dbPassIntro);
  const password = await askHidden(t.dbPass);
  const env = password ? { SUPABASE_DB_PASSWORD: password } : {};
  info(t.linking);
  await supabase(["link", "--project-ref", state.ref], { interactive: true, env });
  info(t.pushing);
  await supabase(["db", "push", "--remote"], { interactive: true, env });
}

async function publicKey() {
  requireRef();
  const r = await captured(t.loadingKeys, () =>
    supabase(["projects", "api-keys", `--remote=${state.ref}`, "--output-format", "json"], { allowFail: true }),
  );
  // Never ask for --reveal: secret keys stay masked and are filtered out anyway.
  const candidates = r.code === 0 ? strings(parseJson(r.stdout)).map((s) => s.trim()).filter((s) => publicKeyKind(s) && !isPrivateKey(s)) : [];
  let key = candidates.find((k) => k.startsWith("sb_publishable_")) ?? candidates[0] ?? null;
  if (!key) {
    if (!r.dry) warn(t.keyNotFound);
    while (!key) {
      const k = await ask(t.askKey);
      if (!k && DRY) {
        key = "sb_publishable_DRY_RUN_PLACEHOLDER";
        break;
      }
      if (isPrivateKey(k)) bad(t.keyPrivate);
      else if (!publicKeyKind(k)) bad(t.keyBad);
      else key = k;
    }
  }
  state.key = key;
  state.keyKind = publicKeyKind(key) ?? "publishable";
  ok(t.keyFound(`${state.keyKind}: ${maskKey(key)}`));
}

async function site() {
  const remote = await run("git", ["remote", "get-url", "origin"], { allowFail: true, readOnly: true });
  state.github = remote.code === 0 ? parseGithubRemote(remote.stdout) : null;
  if (state.github) ok(t.remoteFound(`${state.github.owner}/${state.github.repo}`));
  const gh = state.github;
  const def = gh
    ? gh.repo.toLowerCase() === `${gh.owner.toLowerCase()}.github.io`
      ? `https://${gh.owner.toLowerCase()}.github.io/`
      : `https://${gh.owner.toLowerCase()}.github.io/${gh.repo}/`
    : "";
  for (;;) {
    const answer = await ask(t.askSite, def);
    try {
      const u = new URL(answer);
      if (!/^https?:$/.test(u.protocol)) throw new Error();
      state.site = u.href.endsWith("/") ? u.href : `${u.href}/`;
      state.basePath = u.pathname === "/" ? "/" : "";
      state.origins = [u.origin, "http://localhost:5173", "http://localhost:4173"];
      break;
    } catch {
      bad(t.siteBad);
    }
  }
  ok(t.origins(state.origins.join(", ")));
}

async function secrets() {
  requireRef();
  if (!state.origins.length) state.origins = ["http://localhost:5173", "http://localhost:4173"];
  const listed = await captured(t.loadingSecrets, () => supabase(["secrets", "list", "--output-format", "json"], { allowFail: true }));
  const hasPepper = listed.code === 0 && /RATE_LIMIT_PEPPER/.test(listed.stdout);
  const values = { ALLOWED_ORIGINS: state.origins.join(",") };
  if (!hasPepper || !(await confirm(t.keepPepper, true))) {
    values.RATE_LIMIT_PEPPER = crypto.randomBytes(32).toString("hex");
    ok(t.newPepper);
  }
  info(t.settingSecrets);
  // Temporary file outside the repo, readable only by this user, removed right after.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "antiabeto-"));
  const file = path.join(dir, "secrets.env");
  try {
    if (!DRY) fs.writeFileSync(file, Object.entries(values).map(([k, v]) => `${k}=${v}`).join("\n") + "\n", { mode: 0o600 });
    await supabase(["secrets", "set", "--env-file", file], { interactive: true });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  ok(`ALLOWED_ORIGINS${values.RATE_LIMIT_PEPPER ? ", RATE_LIMIT_PEPPER" : ""}`);
}

async function functions() {
  requireRef();
  info(t.deploying);
  await supabase(["functions", "deploy", "--use-api"], { interactive: true });
}

async function liveTest() {
  requireRef();
  if (!state.key) throw new Error(t.needKey);
  if (DRY) {
    out(`  ${c.dim("$")} POST ${state.url}/functions/v1/public-tree {"action":"check-slug"}`);
    return;
  }
  for (let attempt = 1; ; attempt++) {
    const sp = spinner(t.testing);
    let res, body;
    try {
      res = await fetch(`${state.url}/functions/v1/public-tree`, {
        method: "POST",
        headers: { apikey: state.key, Authorization: `Bearer ${state.key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check-slug", slug: "prueba-del-instalador" }),
      });
      body = await res.json().catch(() => null);
    } catch (e) {
      res = { ok: false, status: e.message };
    } finally {
      sp.stop();
    }
    if (res.ok && typeof body?.available === "boolean") {
      ok(t.testOk);
      return;
    }
    if (attempt >= 4) throw new Error(`HTTP ${res.status}: ${JSON.stringify(body ?? {}).slice(0, 200)}`);
    warn(t.testWait);
    await new Promise((r) => setTimeout(r, 4000));
  }
}

async function envLocal() {
  if (!state.url || !state.key) throw new Error(t.needKey);
  const file = path.join(ROOT, ".env.local");
  const name = state.keyKind === "anon" ? "VITE_SUPABASE_ANON_KEY" : "VITE_SUPABASE_PUBLISHABLE_KEY";
  const other = name === "VITE_SUPABASE_ANON_KEY" ? "VITE_SUPABASE_PUBLISHABLE_KEY" : "VITE_SUPABASE_ANON_KEY";
  const set = { VITE_SUPABASE_URL: state.url, [name]: state.key, [other]: "" };
  if (state.site) set.VITE_SITE_URL = state.site;

  const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const lines = existing ? existing.split(/\r?\n/) : ["# AntiAbeto: public values only. Generated by npm run setup.", ""];
  const seen = new Set();
  const merged = lines.map((l) => {
    const k = l.match(/^\s*([A-Z0-9_]+)\s*=/)?.[1];
    if (k && k in set) {
      seen.add(k);
      return `${k}=${set[k]}`;
    }
    return l;
  });
  for (const [k, v] of Object.entries(set)) if (!seen.has(k) && v) merged.push(`${k}=${v}`);
  const content = merged.join("\n").replace(/\n*$/, "\n");

  if (DRY) {
    out(`  ${c.dim(t.wouldWrite(".env.local"))}`);
    out(c.dim(content.replace(state.key, maskKey(state.key)).replace(/^/gm, "      ")));
    return;
  }
  if (!(await confirm(t.envWrite(".env.local"), true))) return SKIP;
  if (existing) {
    const backup = `.env.local.bak-${new Date().toISOString().replace(/[:.]/g, "-")}`;
    fs.copyFileSync(file, path.join(ROOT, backup));
    info(t.envBackup(backup));
  }
  fs.writeFileSync(file, content);
  ok(t.envDone(".env.local"));
}

function manualGithub(repoUrl) {
  const vars = [
    ["VITE_SUPABASE_URL", state.url ?? "https://<ref>.supabase.co"],
    [state.keyKind === "anon" ? "VITE_SUPABASE_ANON_KEY" : "VITE_SUPABASE_PUBLISHABLE_KEY", state.key ?? "<public key>"],
  ];
  if (state.basePath) vars.push(["VITE_BASE_PATH", state.basePath]);
  out(`     ${t.manual1}`);
  out(`     ${t.manual2(repoUrl)}`);
  out(`     ${t.manual3(repoUrl)}`);
  for (const [k, v] of vars) out(`          ${c.gold(k.padEnd(31))} ${v}`);
  out(`     ${t.manual4}`);
}

async function github() {
  const gh = state.github;
  const repoUrl = gh ? `https://github.com/${gh.owner}/${gh.repo}` : null;
  const ver = await run("gh", ["--version"], { allowFail: true, readOnly: true });
  if (ver.code !== 0) {
    warn(t.ghMissing);
    manualGithub(repoUrl);
    return SKIP;
  }
  const auth = await run("gh", ["auth", "status"], { allowFail: true, readOnly: true });
  if (auth.code !== 0) {
    warn(t.ghNoAuth);
    manualGithub(repoUrl);
    return SKIP;
  }
  if (!gh) {
    warn(t.ghNoRepo);
    manualGithub(null);
    return SKIP;
  }
  if (!state.url || !state.key) throw new Error(t.needKey);
  const full = `${gh.owner}/${gh.repo}`;
  if (!(await confirm(t.ghAsk(full), true))) {
    manualGithub(repoUrl);
    return SKIP;
  }
  const name = state.keyKind === "anon" ? "VITE_SUPABASE_ANON_KEY" : "VITE_SUPABASE_PUBLISHABLE_KEY";
  // Variables, not secrets: these are public values that end up in the bundle anyway.
  await run("gh", ["variable", "set", "VITE_SUPABASE_URL", "--repo", full, "--body", state.url]);
  await run("gh", ["variable", "set", name, "--repo", full, "--body", state.key]);
  if (state.basePath) await run("gh", ["variable", "set", "VITE_BASE_PATH", "--repo", full, "--body", state.basePath]);
  if (state.site) await run("gh", ["variable", "set", "VITE_SITE_URL", "--repo", full, "--body", state.site]);
  ok(t.ghVars);
  const create = await run("gh", ["api", "-X", "POST", `repos/${full}/pages`, "-f", "build_type=workflow"], { allowFail: true });
  const update = create.code === 0 ? create : await run("gh", ["api", "-X", "PUT", `repos/${full}/pages`, "-f", "build_type=workflow"], { allowFail: true });
  if (update.code === 0) ok(t.ghPages);
  else warn(t.ghPagesFail);
}

// ───────────────────────────── main ─────────────────────────────
async function main() {
  if (argv.includes("--help") || argv.includes("-h")) {
    out(t.help);
    return;
  }
  banner();
  out(`  ${t.intro}`);
  out(`  ${c.green(t.introSafe)}`);
  out(`  ${c.dim(t.introSkip)}`);
  if (DRY) out(`  ${c.gold(t.dry)}`);

  await step(0, checks, { optional: false });
  await step(1, account);
  await step(2, project, { optional: false });
  await step(3, database);
  await step(4, publicKey, { optional: false });
  await step(5, site);
  await step(6, secrets);
  await step(7, functions);
  await step(8, liveTest);
  await step(9, envLocal, { optional: false });
  await step(10, github, { optional: false });

  out();
  out(c.bold(t.summary));
  for (const r of results) {
    const mark = r.status === "ok" ? c.green("✓") : r.status === "skip" ? c.dim("·") : c.red("✗");
    const label = r.status === "ok" ? t.done : r.status === "skip" ? t.skipped : t.failedShort;
    out(`  ${mark} ${r.title.padEnd(24)} ${c.dim(label)}`);
  }
  out();
  out(c.bold(t.nextTitle));
  out(`  ${c.gold(t.nextDev)}`);
  out(`  ${c.gold(t.nextPush)}`);
  out(`  ${c.dim(t.nextRerun)}`);
  if (state.site) {
    out();
    out(`  ${t.siteWillBe(c.bold(state.site))}`);
  }
  out();
  out(`  ${c.berry(t.bye)}`);
  out();
  process.exit(results.some((r) => r.status === "fail") ? 1 : 0);
}

main().catch((e) => {
  bad(e?.message ?? String(e));
  process.exit(1);
});
