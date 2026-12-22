/**
 * In-browser image generation (no server): the 1080x1920 "balance" story and
 * individual postcard images. Uses Canvas 2D with the self-hosted fonts and
 * the same SVG illustrations as the UI.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GIFTS_BY_ID, type GiftArt as GiftArtSpec, type PostalStyle } from "@shared/catalog.ts";
import { GiftArtSvg } from "@/components/art/GiftArt";
import { TreeSvg } from "@/components/art/Tree";
import type { OwnerDashboard, OwnerGift } from "@/lib/api";
import { categoryLines, diagnosis } from "@/lib/stats";
import { formatDay } from "@/lib/dates";
import { getMessages, sentGiftText } from "@/i18n";

const C = {
  forest: "#17251D",
  pine: "#263D30",
  berry: "#D75C4D",
  berryInk: "#A93C2F",
  cream: "#F5F0E6",
  paper: "#FFFDF8",
  gold: "#E6C878",
  ink: "#171717",
};

// Same fallbacks as the page: Oswald for Cyrillic headings, the system font for CJK.
const CJK = "'Hiragino Sans', 'Yu Gothic UI', Meiryo, 'PingFang SC', 'Microsoft YaHei', 'Malgun Gothic', 'Noto Sans CJK JP'";
const SHOUT = `'Bricolage Grotesque Variable', 'Oswald Variable', 'Arial Narrow', Arial, ${CJK}, sans-serif`;
const HAND = `'Caveat Variable', 'Segoe Print', ${CJK}, cursive`;
const SERIF = `'Fraunces Variable', Georgia, ${CJK}, serif`;

export async function loadCanvasFonts(): Promise<void> {
  if (!("fonts" in document)) return;
  await Promise.allSettled([
    document.fonts.load(`800 80px ${SHOUT}`),
    document.fonts.load(`500 40px ${SHOUT}`),
    document.fonts.load(`600 60px ${HAND}`),
    document.fonts.load(`italic 500 40px ${SERIF}`),
    document.fonts.load(`700 40px ${SERIF}`),
    // Only fetched when the text needs them (unicode-range), so Latin images stay as they were.
    document.fonts.load(`800 80px 'Oswald Variable'`, "ЖЯ"),
    document.fonts.load(`600 60px 'Caveat Variable'`, "ЖЯ"),
  ]);
}

function svgImage(inner: string, viewBox: string, size: number): Promise<HTMLImageElement> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${size}" height="${size}">${inner}</svg>`;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(getMessages().canvas.artFailed));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

export function artImage(art: GiftArtSpec, size: number) {
  return svgImage(renderToStaticMarkup(createElement(GiftArtSvg, { art })), "0 0 200 200", size);
}

/** The gift's art with its engraving in the reader's language. */
function localArt(catalogId: string): GiftArtSpec | undefined {
  const art = GIFTS_BY_ID[catalogId]?.art;
  return art && { ...art, label: getMessages().catalog.gifts[catalogId]?.l ?? art.label };
}

function treeImage(theme: OwnerDashboard["tree"]["theme"], packages: number, size: number) {
  return svgImage(renderToStaticMarkup(createElement(TreeSvg, { theme, packages })), "0 -10 320 430", size);
}

function setFont(ctx: CanvasRenderingContext2D, font: string, condensed = false) {
  ctx.font = font;
  if ("fontStretch" in ctx) (ctx as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = condensed ? "condensed" : "normal";
}

// Chinese and Japanese (Han, kana) can break between any two characters. Korean
// is left out on purpose: it puts spaces between words and breaks only there.
const CJK_CHAR = /[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;
const NO_LINE_START = /^[、。，．・：；？！ー）」』】〉》～,.!?:;)\]]/;
const NO_LINE_END = /[（「『【〈《(\[]$/;

/** Splits a paragraph into breakable units: words, or single characters in CJK runs. */
function units(paragraph: string): { text: string; space: boolean }[] {
  const out: { text: string; space: boolean }[] = [];
  for (const word of paragraph.split(/\s+/).filter(Boolean)) {
    let buf = "";
    let first = true;
    for (const ch of word) {
      if (CJK_CHAR.test(ch) && !NO_LINE_START.test(ch) && !NO_LINE_END.test(buf)) {
        if (buf) out.push({ text: buf, space: first && out.length > 0 }), (first = false);
        buf = ch;
      } else {
        buf += ch;
      }
    }
    if (buf) out.push({ text: buf, space: first && out.length > 0 });
  }
  return out;
}

export function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const u of units(paragraph)) {
      const test = line ? `${line}${u.space ? " " : ""}${u.text}` : u.text;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = u.text;
      } else {
        line = test;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** Draws text shrinking the font until it fits in maxLines. Returns the bottom y. */
function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  opts: { x: number; y: number; maxWidth: number; maxLines: number; size: number; minSize: number; family: string; weight?: string; condensed?: boolean; lineHeight?: number; align?: CanvasTextAlign },
): number {
  let size = opts.size;
  let lines: string[] = [];
  for (; size >= opts.minSize; size -= 4) {
    setFont(ctx, `${opts.weight ?? "800"} ${size}px ${opts.family}`, opts.condensed);
    lines = wrapLines(ctx, text, opts.maxWidth);
    if (lines.length <= opts.maxLines) break;
  }
  if (size < opts.minSize) size = opts.minSize; // loop overshoots by one step when nothing fits
  if (lines.length > opts.maxLines) {
    lines = lines.slice(0, opts.maxLines);
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = `${/\s/.test(last) ? last.replace(/\s+\S*$/, "") : last.slice(0, -1)}…`;
  }
  const lh = size * (opts.lineHeight ?? 1.0);
  ctx.textAlign = opts.align ?? "left";
  ctx.textBaseline = "top";
  lines.forEach((l, i) => ctx.fillText(l, opts.x, opts.y + i * lh));
  return opts.y + lines.length * lh;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function stripes(ctx: CanvasRenderingContext2D, y: number, h: number, width: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y, width, h);
  ctx.clip();
  ctx.fillStyle = C.cream;
  ctx.fillRect(0, y, width, h);
  ctx.fillStyle = C.berry;
  for (let x = -h; x < width + h; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + 28, y + h);
    ctx.lineTo(x + 28 + h, y);
    ctx.lineTo(x + h, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function stickerCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, r = 22, shadow = 10) {
  ctx.fillStyle = C.ink;
  roundRect(ctx, x + shadow, y + shadow, w, h, r);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = C.ink;
  ctx.stroke();
}

/** Highlights: the most repeated gifts first, then the most recent ones. */
function highlights(gifts: OwnerGift[], n = 3): OwnerGift[] {
  const counts = new Map<string, number>();
  gifts.forEach((g) => counts.set(g.catalog_id, (counts.get(g.catalog_id) ?? 0) + 1));
  const seen = new Set<string>();
  return [...gifts]
    .sort((a, b) => (counts.get(b.catalog_id)! - counts.get(a.catalog_id)!) || b.created_at.localeCompare(a.created_at))
    .filter((g) => (seen.has(g.catalog_id) ? false : (seen.add(g.catalog_id), true)))
    .slice(0, n);
}

export async function renderStory(data: OwnerDashboard, publicUrl: string): Promise<HTMLCanvasElement> {
  await loadCanvasFonts();
  const m = getMessages();
  const t = m.canvas;
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const gifts = data.gifts ?? [];
  const year = new Date(data.tree.reveal_at).getFullYear();
  const total = data.stats.total;

  ctx.fillStyle = C.forest;
  ctx.fillRect(0, 0, W, H);
  stripes(ctx, 0, 28, W);
  stripes(ctx, H - 28, 28, W);

  // Header
  ctx.fillStyle = C.gold;
  setFont(ctx, `800 44px ${SHOUT}`, true);
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText(`ANTIABETO ${year}`, 80, 86);
  ctx.textAlign = "right";
  setFont(ctx, `500 30px ${SHOUT}`);
  ctx.fillStyle = C.cream;
  ctx.fillText(t.storyKicker, W - 80, 96);

  // Title
  ctx.fillStyle = C.cream;
  let y = fitText(ctx, t.storyTitle, { x: 80, y: 170, maxWidth: W - 160, maxLines: 1, size: 110, minSize: 80, family: SHOUT, condensed: true });
  ctx.fillStyle = C.gold;
  y = fitText(ctx, data.tree.name.toUpperCase(), { x: 80, y: y - 4, maxWidth: W - 160, maxLines: 2, size: 190, minSize: 90, family: SHOUT, condensed: true, lineHeight: 0.92 });

  // Total + tree
  const tree = await treeImage(data.tree.theme, Math.min(total, 7), 330);
  // Cream disc so the ink-outlined tree reads against the forest background.
  ctx.fillStyle = C.cream;
  ctx.beginPath();
  ctx.arc(W - 80 - 165, y + 185, 175, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(tree, W - 80 - 330, y + 20, 330, 330);
  ctx.fillStyle = C.cream;
  setFont(ctx, `800 260px ${SHOUT}`, true);
  ctx.textAlign = "left";
  ctx.fillText(String(total), 72, y + 20);
  setFont(ctx, `800 54px ${SHOUT}`, true);
  ctx.fillStyle = C.gold;
  const [rec1, rec2] = t.storyReceived(total);
  ctx.fillText(rec1, 86, y + 270, W - 80 - 330 - 100);
  ctx.fillText(rec2, 86, y + 322, W - 80 - 330 - 100);
  y += 390;

  // Vertical budget: the diagnosis stamp sits at a fixed spot near the bottom,
  // so everything above it has to end by CONTENT_END whatever the data looks like.
  const CONTENT_END = 1405;
  const ROW = 66;
  const MIN_CARDS = 236; // label + smallest highlight card
  const allLines = categoryLines(data.stats.by_category, m);
  const rowsFit = Math.max(2, Math.floor((CONTENT_END - MIN_CARDS - 20 - y) / ROW));
  let lines = allLines;
  if (allLines.length > rowsFit) {
    const kept = allLines.slice(0, rowsFit - 1);
    const rest = allLines.slice(rowsFit - 1).reduce((n, l) => n + l.count, 0);
    lines = [...kept, { ...kept[0], count: rest, label: t.storyMore(rest) }];
  }
  const maxCount = Math.max(1, ...lines.map((l) => l.count));
  setFont(ctx, `600 40px ${SHOUT}`);
  for (const line of lines) {
    const barMax = W - 160;
    const barW = Math.max(60, (line.count / maxCount) * barMax * 0.55);
    ctx.fillStyle = C.pine;
    roundRect(ctx, 80, y, barW, 52, 12);
    ctx.fill();
    ctx.fillStyle = C.cream;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    setFont(ctx, `800 40px ${SHOUT}`);
    ctx.fillText(String(line.count), 100, y + 27);
    setFont(ctx, `500 38px ${SHOUT}`);
    ctx.fillText(line.label.startsWith(`${line.count} `) ? line.label.slice(String(line.count).length + 1) : line.label, 80 + barW + 22, y + 27, W - 80 - (80 + barW + 22));
    y += ROW;
  }
  ctx.textBaseline = "top";
  y += 20;

  // Highlights
  const top = highlights(gifts);
  if (top.length) {
    ctx.fillStyle = C.gold;
    setFont(ctx, `800 40px ${SHOUT}`, true);
    ctx.textAlign = "left";
    ctx.fillText(t.storyHighlights, 80, y);
    y += 58;
    const cardW = (W - 160 - 2 * 28) / 3;
    const cardH = Math.max(MIN_CARDS - 58, Math.min(330, CONTENT_END - y));
    const artSize = Math.max(100, Math.min(190, cardH - 140));
    for (let i = 0; i < top.length; i++) {
      const g = top[i];
      const x = 80 + i * (cardW + 28);
      stickerCard(ctx, x, y, cardW, cardH, C.paper, 22, 8);
      const art = localArt(g.catalog_id);
      if (art) {
        const img = await artImage(art, artSize);
        ctx.drawImage(img, x + (cardW - artSize) / 2, y + 12, artSize, artSize);
      }
      ctx.fillStyle = C.ink;
      // As many lines as the card has room for below the art (at the smallest size).
      const nameLines = Math.max(2, Math.min(3, Math.floor((cardH - artSize - 34) / 25)));
      fitText(ctx, sentGiftText(g, m).name, { x: x + cardW / 2, y: y + artSize + 20, maxWidth: cardW - 30, maxLines: nameLines, size: 32, minSize: 22, family: SHOUT, weight: "700", lineHeight: 1.05, align: "center" });
    }
    y += cardH + 50;
  }

  // Diagnosis stamp
  const dx = diagnosis(data.stats.by_category, total, year, m);
  ctx.save();
  ctx.translate(W / 2, H - 345);
  ctx.rotate((-4 * Math.PI) / 180);
  const stampW = W - 200;
  stickerCard(ctx, -stampW / 2, -110, stampW, 220, C.berry, 18, 10);
  ctx.fillStyle = C.ink;
  ctx.textAlign = "center";
  setFont(ctx, `700 30px ${SHOUT}`);
  ctx.textBaseline = "top";
  ctx.fillText(t.storyDiagnosis, 0, -88);
  fitText(ctx, dx.title, { x: 0, y: -46, maxWidth: stampW - 60, maxLines: 2, size: 84, minSize: 50, family: SHOUT, condensed: true, lineHeight: 0.95, align: "center" });
  ctx.restore();

  // Footer branding
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.cream;
  setFont(ctx, `600 52px ${HAND}`);
  ctx.fillText(dx.line, W / 2, H - 170, W - 160);
  setFont(ctx, `800 40px ${SHOUT}`, true);
  ctx.fillStyle = C.gold;
  ctx.fillText(t.slogan, W / 2, H - 100, W - 120);
  setFont(ctx, `500 26px ${SHOUT}`);
  ctx.fillStyle = C.cream;
  ctx.fillText(publicUrl.replace(/^https?:\/\//, "").replace(/#\/a\/.*/, ""), W / 2, H - 58);
  return canvas;
}

/**
 * 1080x1920 invitation for an Instagram story. Instagram does not accept links from
 * other sites, so the image carries the tree and the call to action, and the person adds
 * the link with Instagram's own "Link" sticker. The middle band holds everything that
 * matters: Instagram covers roughly the top and bottom 250 px with its own controls.
 */
export async function renderInvite(opts: { name: string; theme: OwnerDashboard["tree"]["theme"]; count: number; url: string }): Promise<HTMLCanvasElement> {
  await loadCanvasFonts();
  const m = getMessages();
  const t = m.canvas;
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = C.forest;
  ctx.fillRect(0, 0, W, H);
  stripes(ctx, 0, 28, W);
  stripes(ctx, H - 28, 28, W);

  ctx.textBaseline = "top";
  ctx.textAlign = "center";
  ctx.fillStyle = C.gold;
  setFont(ctx, `800 44px ${SHOUT}`, true);
  ctx.fillText("ANTIABETO", W / 2, 230);

  ctx.fillStyle = C.cream;
  let y = fitText(ctx, m.share.treeTitle(opts.name).toUpperCase(), { x: W / 2, y: 300, maxWidth: W - 160, maxLines: 2, size: 140, minSize: 76, family: SHOUT, condensed: true, lineHeight: 0.95, align: "center" });

  // The tree, on a cream disc so its ink outline reads against the forest background.
  const size = 560;
  const cy = y + 40 + size / 2;
  ctx.fillStyle = C.cream;
  ctx.beginPath();
  ctx.arc(W / 2, cy, size / 2 + 20, 0, Math.PI * 2);
  ctx.fill();
  const tree = await treeImage(opts.theme, Math.min(opts.count, 7), size);
  ctx.drawImage(tree, W / 2 - size / 2, cy - size / 2 + 10, size, size);
  y = cy + size / 2 + 60;

  ctx.fillStyle = C.cream;
  y = fitText(ctx, m.stats.giftCount(opts.name, opts.count), { x: W / 2, y, maxWidth: W - 200, maxLines: 2, size: 40, minSize: 30, family: SHOUT, weight: "600", lineHeight: 1.15, align: "center" });

  // Call to action: the one berry sticker on the image.
  const stickerW = W - 220;
  const stickerY = y + 120;
  ctx.save();
  ctx.translate(W / 2, stickerY);
  ctx.rotate((-3 * Math.PI) / 180);
  stickerCard(ctx, -stickerW / 2, -80, stickerW, 160, C.berry, 18, 10);
  ctx.fillStyle = C.ink;
  fitText(ctx, t.inviteCta.toUpperCase(), { x: 0, y: -50, maxWidth: stickerW - 60, maxLines: 1, size: 90, minSize: 48, family: SHOUT, condensed: true, align: "center" });
  ctx.restore();

  ctx.fillStyle = C.gold;
  y = fitText(ctx, t.inviteHint, { x: W / 2, y: stickerY + 130, maxWidth: W - 160, maxLines: 2, size: 54, minSize: 38, family: HAND, weight: "600", lineHeight: 1.1, align: "center" });

  // The address, readable on its own in case the sticker is missing.
  ctx.fillStyle = C.cream;
  y = fitText(ctx, opts.url.replace(/^https?:\/\//, ""), { x: W / 2, y: y + 30, maxWidth: W - 160, maxLines: 2, size: 30, minSize: 22, family: SHOUT, weight: "500", lineHeight: 1.2, align: "center" });
  ctx.fillStyle = C.gold;
  fitText(ctx, t.slogan, { x: W / 2, y: Math.max(y + 40, H - 300), maxWidth: W - 120, maxLines: 1, size: 40, minSize: 28, family: SHOUT, condensed: true, align: "center" });
  return canvas;
}

const POSTCARD_THEME: Record<PostalStyle, { bg: string; card: string; text: string; accent: string; family: string; size: number }> = {
  clasica: { bg: C.berry, card: C.paper, text: C.ink, accent: C.berryInk, family: HAND, size: 64 },
  vintage: { bg: "#C9B48C", card: "#F3E6C9", text: "#3b2e1e", accent: "#8a6f4d", family: SERIF, size: 50 },
  lujo: { bg: "#151515", card: "#151515", text: C.cream, accent: C.gold, family: SERIF, size: 50 },
  certificado: { bg: C.pine, card: C.paper, text: C.ink, accent: C.pine, family: HAND, size: 60 },
  cutre: { bg: C.pine, card: C.gold, text: C.ink, accent: C.berryInk, family: HAND, size: 62 },
};

export async function renderPostcard(gift: OwnerGift, recipient: string): Promise<HTMLCanvasElement> {
  await loadCanvasFonts();
  const m = getMessages();
  const words = m.canvas;
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const t = POSTCARD_THEME[gift.postal_style] ?? POSTCARD_THEME.clasica;

  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, W, H);
  if (gift.postal_style === "clasica") {
    ctx.save();
    for (let x = -H; x < W + H; x += 96) {
      ctx.fillStyle = C.paper;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x + 22, H);
      ctx.lineTo(x + 22 + H, 0);
      ctx.lineTo(x + H, 0);
      ctx.fill();
      ctx.fillStyle = C.pine;
      ctx.beginPath();
      ctx.moveTo(x + 44, H);
      ctx.lineTo(x + 70, H);
      ctx.lineTo(x + 70 + H, 0);
      ctx.lineTo(x + 44 + H, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  const pad = 70;
  stickerCard(ctx, pad, pad, W - pad * 2, H - pad * 2 - 90, t.card, 18, 12);
  if (gift.postal_style === "lujo" || gift.postal_style === "certificado") {
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 4;
    roundRect(ctx, pad + 22, pad + 22, W - pad * 2 - 44, H - pad * 2 - 134, 8);
    ctx.stroke();
  }

  // Stamp
  const stampSize = 230;
  const sx = W - pad - 60 - stampSize;
  const sy = pad + 60;
  ctx.save();
  ctx.translate(sx + stampSize / 2, sy + stampSize / 2);
  ctx.rotate((4 * Math.PI) / 180);
  ctx.fillStyle = gift.postal_style === "lujo" ? C.gold : "#D9CDB4";
  ctx.fillRect(-stampSize / 2, -stampSize / 2, stampSize, stampSize);
  ctx.fillStyle = t.card === "#151515" ? "#2a2414" : C.paper;
  ctx.fillRect(-stampSize / 2 + 14, -stampSize / 2 + 14, stampSize - 28, stampSize - 28);
  // perforation
  ctx.fillStyle = t.card;
  for (let i = -stampSize / 2; i <= stampSize / 2; i += 20) {
    for (const [cx, cy] of [[i, -stampSize / 2], [i, stampSize / 2], [-stampSize / 2, i], [stampSize / 2, i]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const art = localArt(gift.catalog_id);
  if (art) {
    const img = await artImage(art, 170);
    ctx.drawImage(img, -85, -95, 170, 170);
  }
  ctx.restore();

  // Heading
  const x0 = pad + 60;
  const textW = W - pad * 2 - 120;
  ctx.fillStyle = t.accent;
  setFont(ctx, `700 30px ${SHOUT}`);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const heading = words.postcardHeading[gift.postal_style];
  ctx.fillText(heading, x0, pad + 70, textW - stampSize - 20);
  ctx.fillStyle = t.text;
  fitText(ctx, m.postcard.to(recipient), { x: x0, y: pad + 116, maxWidth: textW - stampSize - 20, maxLines: 2, size: 84, minSize: 50, family: SHOUT, condensed: true, lineHeight: 0.95 });

  // Message
  const italic = gift.postal_style === "vintage" || gift.postal_style === "lujo" ? "italic " : "";
  const weight = t.family === HAND ? "600" : "500";
  ctx.fillStyle = t.text;
  const msgBottom = fitText(ctx, gift.postal_message, {
    x: x0,
    y: pad + 360,
    maxWidth: textW,
    maxLines: 9,
    size: t.size,
    minSize: 34,
    family: t.family,
    weight: `${italic}${weight}`,
    lineHeight: t.family === HAND ? 1.05 : 1.25,
  });

  // Signature
  ctx.fillStyle = t.accent;
  const from = gift.sender_name ? m.postcard.from(gift.sender_name) : m.postcard.fromAnonymous;
  fitText(ctx, from, { x: x0, y: Math.min(msgBottom + 40, H - pad - 300), maxWidth: textW, maxLines: 2, size: 54, minSize: 34, family: HAND, weight: "700", lineHeight: 1.05 });
  ctx.fillStyle = t.text;
  setFont(ctx, `600 30px ${SHOUT}`);
  ctx.textBaseline = "alphabetic";
  ctx.fillText(`${gift.gift_name} · ${formatDay(gift.created_at)}`, x0, H - pad - 150, textW);

  // Brand footer
  ctx.textAlign = "center";
  ctx.fillStyle = gift.postal_style === "lujo" ? C.gold : C.paper;
  setFont(ctx, `800 40px ${SHOUT}`, true);
  ctx.fillText(`ANTIABETO · ${words.slogan}`, W / 2, H - 38, W - 80);
  return canvas;
}

/**
 * Printable access card for the owner: tree, readable key and a QR with the private link.
 * Everything is drawn locally; the key never leaves the browser to make this image.
 */
export async function renderKeyCard(opts: {
  name: string;
  slug: string;
  theme: OwnerDashboard["tree"]["theme"];
  key: string;
  privateUrl: string;
  loginUrl: string;
}): Promise<HTMLCanvasElement> {
  await loadCanvasFonts();
  const m = getMessages();
  const t = m.canvas;
  const { default: QRCode } = await import("qrcode");
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = C.forest;
  ctx.fillRect(0, 0, W, H);
  stripes(ctx, 0, 28, W);
  stripes(ctx, H - 28, 28, W);
  stickerCard(ctx, 60, 84, W - 130, H - 190, C.paper, 34, 12);

  // Header
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillStyle = C.berryInk;
  setFont(ctx, `800 40px ${SHOUT}`, true);
  ctx.fillText(t.keyKicker, 110, 130, W - 500);
  ctx.textAlign = "right";
  ctx.fillStyle = C.ink;
  ctx.fillText("ANTIABETO", W - 120, 130);
  ctx.textAlign = "left";
  setFont(ctx, `600 44px ${SHOUT}`);
  ctx.fillText(t.keyTreeOf, 110, 196, W - 240);
  ctx.fillStyle = C.ink;
  const nameEnd = fitText(ctx, opts.name.toUpperCase(), { x: 110, y: 246, maxWidth: W - 240, maxLines: 2, size: 120, minSize: 64, family: SHOUT, condensed: true, lineHeight: 0.92 });

  // Everything below flows from the name, so a two-line name never collides with the rest.
  const X = 110;
  const inner = W - 2 * X;
  const twoLines = nameEnd > 380;
  const art = twoLines ? 250 : 300;
  const rowY = nameEnd + 30;

  // Tree and QR side by side
  const tree = await treeImage(opts.theme, 3, art);
  ctx.drawImage(tree, X, rowY, art, art);
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, opts.privateUrl, { margin: 1, width: art, errorCorrectionLevel: "M", color: { dark: C.ink, light: C.paper } });
  const qx = W - X - art - 10;
  ctx.drawImage(qr, qx, rowY);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 4;
  roundRect(ctx, qx - 10, rowY - 10, art + 20, art + 20, 16);
  ctx.stroke();
  ctx.fillStyle = C.ink;
  // Right-aligned with the QR frame: the caption is wider than the code itself.
  ctx.textAlign = "right";
  setFont(ctx, `600 26px ${SHOUT}`);
  ctx.fillText(t.keyScan, qx + art + 10, rowY + art + 22, inner);
  let y = rowY + art + 76;

  // The key itself
  ctx.textAlign = "left";
  ctx.fillStyle = C.berryInk;
  setFont(ctx, `800 34px ${SHOUT}`, true);
  ctx.fillText(t.keyYours, X, y);
  y += 46;
  const groups = opts.key.split("-");
  const readable = groups.length === 5 && groups.every((g) => g.length === 5);
  const boxH = readable ? 190 : 150;
  ctx.fillStyle = C.cream;
  roundRect(ctx, X, y, inner, boxH, 20);
  ctx.fill();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = C.ink;
  ctx.textAlign = "center";
  if (readable) {
    const lines = [groups.slice(0, 3).join("-"), groups.slice(3).join("-")];
    const spacing = "letterSpacing" in ctx;
    const setSpacing = (v: string) => {
      if (spacing) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = v;
    };
    // Largest size whose widest line fits inside the box with some air.
    let size = 80;
    setSpacing("4px");
    for (; size > 40; size -= 2) {
      setFont(ctx, `800 ${size}px ${SHOUT}`);
      if (Math.max(...lines.map((l) => ctx.measureText(l).width)) <= inner - 70) break;
    }
    const lineH = size * 1.08;
    const top = y + (boxH - lineH * 2) / 2 + size * 0.06;
    lines.forEach((l, i) => ctx.fillText(l, W / 2, top + i * lineH));
    setSpacing("0px");
  } else {
    // Older trees: long token, shown small so it still fits.
    fitText(ctx, opts.key, { x: W / 2, y: y + 30, maxWidth: inner - 60, maxLines: 3, size: 40, minSize: 26, family: SHOUT, weight: "700", align: "center", lineHeight: 1.2 });
  }
  y += boxH + 30;

  // How to use it
  ctx.textAlign = "left";
  ctx.fillStyle = C.ink;
  setFont(ctx, `700 32px ${SHOUT}`);
  ctx.fillText(t.keyAddress(opts.slug), X, y, inner);
  y += 46;
  setFont(ctx, `500 28px ${SHOUT}`);
  const how = wrapLines(ctx, t.keyHow(opts.loginUrl.replace(/^https?:\/\//, "")), inner).slice(0, 2);
  how.forEach((l, i) => ctx.fillText(l, X, y + i * 36));
  y += how.length * 36 + 14;
  ctx.fillStyle = C.berryInk;
  setFont(ctx, `700 26px ${SHOUT}`);
  const warn = wrapLines(ctx, t.keyWarn, inner).slice(0, 2);
  warn.forEach((l, i) => ctx.fillText(l, X, y + i * 32));
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(getMessages().canvas.imageFailed))), "image/png"),
  );
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
