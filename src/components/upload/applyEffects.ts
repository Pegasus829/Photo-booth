"use client";

import { applyFilter, frameLayout, isCaptionFrame, type Filter, type Frame } from "@/lib/effects";
import type { PublicEvent } from "@/lib/events";

const MAX_DIMENSION = 3200;

let logoCache: { url: string; image: Promise<ImageBitmap | null> } | null = null;
function loadLogo(url: string): Promise<ImageBitmap | null> {
  if (logoCache?.url !== url) {
    logoCache = { url, image: fetch(url).then((r) => (r.ok ? r.blob() : null)).then((b) => (b ? createImageBitmap(b) : null)).catch(() => null) };
  }
  return logoCache.image;
}

function frameFill(frame: Frame, accent: string) {
  if (frame === "border") return accent;
  if (frame === "film") return "#161616";
  if (frame === "gold") return "#e4c37a";
  if (frame === "night") return "#1c1d22";
  if (frame === "birthday") return "#1c1916";
  return "#ffffff";
}

function captionInk(frame: Frame) {
  if (frame === "border") return getComputedStyle(document.documentElement).getPropertyValue("--color-accent-ink").trim() || "#1a1b1d";
  if (frame === "film" || frame === "night" || frame === "birthday") return "#f4efe6";
  if (frame === "gold") return "#3a2a12";
  return "#1a1b1d";
}

/** Sprocket holes in the side gutters of the film frame. */
function drawFilmHoles(ctx: CanvasRenderingContext2D, layout: { width: number; x: number; y: number }, photoHeight: number) {
  const hole = Math.max(4, Math.round(layout.x * 0.38));
  const step = Math.round(hole * 2.1);
  const left = Math.round((layout.x - hole) / 2);
  const right = layout.width - left - hole;
  ctx.fillStyle = "#f3efe6";
  for (let y = layout.y + Math.round(hole * 0.3); y + hole < layout.y + photoHeight; y += step) {
    ctx.beginPath();
    ctx.roundRect(left, y, hole, Math.round(hole * 0.72), hole * 0.2);
    ctx.roundRect(right, y, hole, Math.round(hole * 0.72), hole * 0.2);
    ctx.fill();
  }
}

/** A restrained party border: champagne line, event-color line, and small corner marks. */
function drawBirthdayFrame(ctx: CanvasRenderingContext2D, layout: { width: number; height: number; x: number; y: number; captionHeight: number }, photoWidth: number, photoHeight: number, accent: string) {
  const short = Math.min(photoWidth, photoHeight);
  const pad = Math.max(3, Math.round(layout.x * 0.32));
  ctx.strokeStyle = "#d4b483";
  ctx.lineWidth = Math.max(1, Math.round(short * 0.0035));
  ctx.strokeRect(pad + 0.5, pad + 0.5, layout.width - pad * 2 - 1, layout.height - pad * 2 - 1);

  const accentLine = Math.max(2, Math.round(short * 0.005));
  ctx.strokeStyle = accent;
  ctx.lineWidth = accentLine;
  ctx.strokeRect(layout.x - accentLine / 2, layout.y - accentLine / 2, photoWidth + accentLine, photoHeight + accentLine);

  const mark = Math.max(4, Math.round(layout.x * 0.22));
  const corners: Array<[number, number]> = [
    [pad + mark, pad + mark],
    [layout.width - pad - mark, pad + mark],
    [pad + mark, layout.height - pad - mark],
    [layout.width - pad - mark, layout.height - pad - mark],
  ];
  ctx.fillStyle = "#e7d3a1";
  for (const [x, y] of corners) {
    ctx.beginPath();
    ctx.moveTo(x, y - mark);
    ctx.lineTo(x + mark * 0.62, y);
    ctx.lineTo(x, y + mark);
    ctx.lineTo(x - mark * 0.62, y);
    ctx.closePath();
    ctx.fill();
  }

  const ruleY = layout.y + photoHeight + Math.max(2, Math.round(layout.captionHeight * 0.12));
  ctx.strokeStyle = "#d4b483";
  ctx.lineWidth = Math.max(1, Math.round(short * 0.0025));
  ctx.beginPath();
  ctx.moveTo(layout.width * 0.32, ruleY);
  ctx.lineTo(layout.width * 0.68, ruleY);
  ctx.stroke();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, weight: number, family: string) {
  let px = size;
  ctx.font = `${weight} ${px}px ${family}`;
  while (px > 10 && ctx.measureText(text).width > maxWidth) {
    px = Math.floor(px * 0.92);
    ctx.font = `${weight} ${px}px ${family}`;
  }
  return px;
}

/**
 * Draws the filter and the frame into a JPEG. Returns the file untouched when
 * there's nothing to apply, or when the browser can't decode it (HEIC on
 * desktop Chrome…): a plain photo beats no photo.
 */
export async function applyEffects(file: File, effects: { filter: Filter; frame: Frame; event: PublicEvent }): Promise<File> {
  const { filter, frame, event } = effects;
  if (filter === "none" && frame === "none") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const layout = frameLayout(frame, w, h);
  const canvas = document.createElement("canvas");
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;

  const accent = event.accentColor;
  ctx.fillStyle = frameFill(frame, accent);
  ctx.fillRect(0, 0, layout.width, layout.height);
  ctx.drawImage(bitmap, layout.x, layout.y, w, h);
  bitmap.close();

  if (frame === "night") {
    const line = Math.max(2, Math.round(Math.min(w, h) * 0.008));
    ctx.strokeStyle = accent;
    ctx.lineWidth = line;
    ctx.strokeRect(layout.x - line / 2, layout.y - line / 2, w + line, h + line);
  }
  if (frame === "film") drawFilmHoles(ctx, layout, h);
  if (frame === "birthday") drawBirthdayFrame(ctx, layout, w, h, accent);

  if (filter !== "none") {
    const pixels = ctx.getImageData(layout.x, layout.y, w, h);
    applyFilter(pixels.data, filter);
    ctx.putImageData(pixels, layout.x, layout.y);
  }

  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  if (isCaptionFrame(frame)) {
    const area = layout.captionHeight;
    const top = layout.y + h;
    // The page's language: the date reads as the guest reads dates.
    const date = event.eventDate
      ? new Intl.DateTimeFormat(document.documentElement.lang || undefined, { dateStyle: "long" }).format(new Date(`${event.eventDate}T12:00:00`))
      : "";
    ctx.fillStyle = captionInk(frame);
    ctx.textBaseline = "middle";
    const maxWidth = layout.width - layout.x * 2 - (event.logoVersion ? area : 0) * 1.2;
    if (frame === "print" || frame === "gold" || frame === "birthday") {
      ctx.textAlign = "center";
      fitText(ctx, event.name, maxWidth, Math.round(area * 0.28), 700, family);
      ctx.fillText(event.name, layout.width / 2, top + area * (date ? 0.4 : 0.5));
      if (date) {
        ctx.globalAlpha = 0.7;
        fitText(ctx, date, maxWidth, Math.round(area * 0.15), 500, family);
        ctx.fillText(date, layout.width / 2, top + area * 0.72);
        ctx.globalAlpha = 1;
      }
    } else {
      ctx.textAlign = frame === "film" || frame === "night" ? "center" : "left";
      const caption = date ? `${event.name}, ${date}` : event.name;
      fitText(ctx, caption, maxWidth, Math.round(area * 0.42), 700, family);
      ctx.fillText(caption, frame === "border" ? layout.x : layout.width / 2, top + area / 2);
    }
  }

  if (frame === "stamp" || (isCaptionFrame(frame) && event.logoVersion)) {
    const logo = event.logoVersion ? await loadLogo(`/api/e/${event.slug}/logo?v=${event.logoVersion}`) : null;
    if (logo) {
      // In a frame the logo sits in the caption band, so it can't be taller than the band.
      const size = Math.round(frame === "stamp" ? Math.min(w, h) * 0.16 : Math.min(Math.min(w, h) * 0.1, layout.captionHeight * 0.8));
      const margin = Math.round(size * 0.25);
      const x = layout.x + w - size - margin;
      const y = frame === "stamp" ? layout.y + h - size - margin : layout.y + h + (layout.captionHeight - size) / 2;
      ctx.drawImage(logo, frame === "stamp" ? x : layout.width - layout.x - size, y, size, size);
    }
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
}
