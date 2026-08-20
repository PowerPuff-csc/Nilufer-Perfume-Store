import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SHEET = path.join(ROOT, "scripts", "perfume-image-processing", "missing-23-sheet.jpg");
const ORIGINALS_DIR = path.join(ROOT, "scripts", "perfume-image-processing", "originals");
const OUTPUT_DIR = path.join(ROOT, "public", "images", "perfumes", "popular");
const PREVIEW_DIR = path.join(ROOT, "scripts", "perfume-image-processing", "_isolate-preview");

const TOP_SLUGS = [
  "stronger-with-you-intensely",
  "le-male-le-parfum",
  "le-male-elixir",
  "le-beau-le-parfum",
  "la-belle",
  "club-de-nuit-intense-man",
  "myslf-eau-de-parfum",
  "sauvage-elixir",
  "bleu-de-chanel-edp",
  "uomo-born-in-roma-intense",
  "1-million",
  "acqua-di-gio",
];

const BOTTOM_SLUGS = [
  "coco-mademoiselle",
  "la-vie-est-belle",
  "alien",
  "flowerbomb",
  "si-eau-de-parfum",
  "donna-born-in-roma",
  "imagination",
  "baccarat-rouge-540",
  "by-the-fireplace",
  "jazz-club",
  "bois-imperial",
];

const colorDist = (a, b) => {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
};

const luminance = (rgb) => (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;

const floodBeige = (data, width, height, bg, tolerance) => {
  const total = width * height;
  const isBg = new Uint8Array(total);
  const seen = new Uint8Array(total);
  const qx = new Int32Array(total);
  const qy = new Int32Array(total);
  let qh = 0;
  let qt = 0;

  const tryPush = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const idx = y * width + x;
    if (seen[idx]) return;
    const i = idx * 4;
    const rgb = [data[i], data[i + 1], data[i + 2]];
    const dist = colorDist(rgb, bg);
    const sat = Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]);
    if (sat > 42 && dist > 18) return;
    const match = dist <= tolerance;
    if (!match) return;
    seen[idx] = 1;
    isBg[idx] = 1;
    qx[qt] = x;
    qy[qt] = y;
    qt += 1;
  };

  for (let x = 0; x < width; x += 1) {
    tryPush(x, 0);
    tryPush(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    tryPush(0, y);
    tryPush(width - 1, y);
  }

  while (qh < qt) {
    const x = qx[qh];
    const y = qy[qh];
    qh += 1;
    tryPush(x - 1, y);
    tryPush(x + 1, y);
    tryPush(x, y - 1);
    tryPush(x, y + 1);
  }

  return isBg;
};

const eatBeigeHalo = (data, width, height, isBg, bg) => {
  const next = new Uint8Array(isBg);
  for (let pass = 0; pass < 3; pass += 1) {
    const current = new Uint8Array(next);
    const limit = 28 + pass * 6;
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        const idx = y * width + x;
        if (current[idx]) continue;
        const i = idx * 4;
        const rgb = [data[i], data[i + 1], data[i + 2]];
        if (colorDist(rgb, bg) > limit && luminance(rgb) >= 0.12) continue;
        const nbs = [idx - 1, idx + 1, idx - width, idx + width];
        if (nbs.some((n) => current[n])) next[idx] = 1;
      }
    }
  }
  return next;
};

const blurMask = (mask, width, height) => {
  const tmp = new Float32Array(width * height);
  const out = Buffer.alloc(width * height);
  const kernel = [1, 2, 3, 2, 1];
  const ksum = 9;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let acc = 0;
      for (let k = -2; k <= 2; k += 1) {
        const xx = Math.min(width - 1, Math.max(0, x + k));
        acc += mask[y * width + xx] * kernel[k + 2];
      }
      tmp[y * width + x] = acc / ksum;
    }
  }
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let acc = 0;
      for (let k = -2; k <= 2; k += 1) {
        const yy = Math.min(height - 1, Math.max(0, y + k));
        acc += tmp[yy * width + x] * kernel[k + 2];
      }
      out[y * width + x] = Math.round(acc / ksum);
    }
  }
  return out;
};

const applyMask = (raw, width, height, isBg) => {
  const mask = Buffer.alloc(width * height);
  for (let i = 0; i < isBg.length; i += 1) mask[i] = isBg[i] ? 0 : 255;
  const blurred = blurMask(mask, width, height);
  const mixed = Buffer.from(raw);
  for (let i = 0; i < isBg.length; i += 1) {
    mixed[i * 4 + 3] = Math.round((mixed[i * 4 + 3] * blurred[i]) / 255);
  }
  return mixed;
};

const opaqueBounds = (data, width, height, alphaMin = 20) => {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let count = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] >= alphaMin) {
        count += 1;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { minX, minY, maxX, maxY, count, ratio: count / (width * height) };
};

const sampleWallBeige = (data, width, height) => {
  const samples = [];
  const y0 = Math.max(2, Math.floor(height * 0.08));
  const y1 = Math.max(y0 + 4, Math.floor(height * 0.22));
  for (let y = y0; y < y1; y += 1) {
    for (const x of [2, 3, width - 3, width - 4, Math.floor(width / 2)]) {
      const i = (y * width + x) * 4;
      const rgb = [data[i], data[i + 1], data[i + 2]];
      if (luminance(rgb) < 0.2 || luminance(rgb) > 0.92) continue;
      samples.push(rgb);
    }
  }
  if (!samples.length) return [205, 180, 150];
  const avg = [0, 0, 0];
  for (const p of samples) {
    avg[0] += p[0];
    avg[1] += p[1];
    avg[2] += p[2];
  }
  return [avg[0] / samples.length, avg[1] / samples.length, avg[2] / samples.length];
};

const lumAt = (data, width, x, y, channels) => {
  const i = (y * width + x) * channels;
  return (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
};

const energyProfile = (data, width, y0, y1, channels) => {
  const e = new Float64Array(width);
  for (let x = 0; x < width; x += 1) {
    let s = 0;
    for (let y = y0; y < y1; y += 1) s += Math.abs(lumAt(data, width, x, y, channels) - 0.62);
    e[x] = s / (y1 - y0);
  }
  const o = new Float64Array(width);
  const r = 6;
  for (let i = 0; i < width; i += 1) {
    let s = 0;
    let n = 0;
    for (let k = i - r; k <= i + r; k += 1) {
      if (k >= 0 && k < width) {
        s += e[k];
        n += 1;
      }
    }
    o[i] = s / n;
  }
  return o;
};

const localMax = (arr, count, minSep) => {
  const pts = [];
  for (let x = 2; x < arr.length - 2; x += 1) {
    if (arr[x] > arr[x - 1] && arr[x] >= arr[x + 1]) pts.push({ x, v: arr[x] });
  }
  pts.sort((a, b) => b.v - a.v);
  const kept = [];
  for (const p of pts) {
    if (kept.every((k) => Math.abs(k.x - p.x) >= minSep)) kept.push(p);
    if (kept.length === count) break;
  }
  return kept.sort((a, b) => a.x - b.x);
};

const boxesFromPeaks = (peaks, y0, y1, imgW) =>
  peaks.map((p, i) => {
    const left = i === 0 ? 0 : Math.round((peaks[i - 1].x + p.x) / 2);
    const right = i === peaks.length - 1 ? imgW : Math.round((p.x + peaks[i + 1].x) / 2);
    const pad = 1;
    return {
      left: Math.max(0, left + pad),
      top: y0,
      width: Math.max(20, right - left - pad * 2),
      height: y1 - y0,
    };
  });

const isolateCell = async (cellBuffer) => {
  const { data, info } = await sharp(cellBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const bg = sampleWallBeige(data, info.width, info.height);
  const isBg = floodBeige(data, info.width, info.height, bg, 64);
  const darkFlood = (x0, y0) => {
    const stack = [[x0, y0]];
    while (stack.length) {
      const [x, y] = stack.pop();
      if (x < 0 || y < 0 || x >= info.width || y >= info.height) continue;
      const idx = y * info.width + x;
      if (isBg[idx]) continue;
      const i = idx * 4;
      const rgb = [data[i], data[i + 1], data[i + 2]];
      if (luminance(rgb) > 0.2) continue;
      const sat = Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]);
      if (sat > 30) continue;
      isBg[idx] = 1;
      stack.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
    }
  };
  darkFlood(1, 1);
  darkFlood(info.width - 2, 1);
  darkFlood(1, info.height - 2);
  darkFlood(info.width - 2, info.height - 2);
  const marginX = Math.max(4, Math.round(info.width * 0.16));
  const marginY = Math.max(4, Math.round(info.height * 0.1));
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const edge =
        x < marginX ||
        x >= info.width - marginX ||
        y < marginY ||
        y >= info.height - Math.round(info.height * 0.18);
      if (!edge) continue;
      const i = (y * info.width + x) * 4;
      const rgb = [data[i], data[i + 1], data[i + 2]];
      const sat = Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]);
      if (sat > 48) continue;
      if (colorDist(rgb, bg) <= 70) isBg[y * info.width + x] = 1;
    }
  }
  const cleaned = eatBeigeHalo(data, info.width, info.height, isBg, bg);
  const removed = cleaned.reduce((sum, v) => sum + v, 0) / cleaned.length;
  if (removed < 0.04 || removed > 0.97) {
    return { ok: false, reason: `unsafe fill ${(removed * 100).toFixed(1)}%` };
  }
  const rgba = applyMask(data, info.width, info.height, cleaned);
  const bounds = opaqueBounds(rgba, info.width, info.height);
  if (!bounds || bounds.count < 80) {
    return { ok: false, reason: "too little bottle remained" };
  }
  const boxW = bounds.maxX - bounds.minX + 1;
  const boxH = bounds.maxY - bounds.minY + 1;
  if (boxH < 28 || boxW < 12) {
    return { ok: false, reason: `tiny silhouette ${boxW}x${boxH}` };
  }
  const left = Math.max(0, bounds.minX - 2);
  const top = Math.max(0, bounds.minY - 4);
  const cropW = Math.min(info.width - left, boxW + 4);
  const cropH = Math.min(info.height - top, boxH + 5);
  const cropped = await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract({ left, top, width: cropW, height: cropH })
    .png()
    .toBuffer();
  const scale = 3;
  const out = await sharp(cropped)
    .resize({
      width: cropW * scale,
      height: cropH * scale,
      kernel: "lanczos3",
    })
    .png()
    .toBuffer();
  return { ok: true, buffer: out, width: cropW * scale, height: cropH * scale, removed };
};

const writeBottle = async (slug, buffer) => {
  await sharp(buffer).png().toFile(path.join(ORIGINALS_DIR, `${slug}.original.png`));
  await sharp(buffer)
    .webp({ quality: 90, alphaQuality: 95, effort: 5 })
    .toFile(path.join(OUTPUT_DIR, `${slug}.webp`));
  await sharp(buffer).png().toFile(path.join(PREVIEW_DIR, `${slug}.png`));
};

const main = async () => {
  await mkdir(ORIGINALS_DIR, { recursive: true });
  await mkdir(OUTPUT_DIR, { recursive: true });
  await mkdir(PREVIEW_DIR, { recursive: true });

  const croppedSheet = await sharp(SHEET)
    .extract({ left: 0, top: 22, width: 1024, height: 644 })
    .toBuffer();
  const { data, info } = await sharp(croppedSheet).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const divider = Math.round(height * 0.515);
  const topPeaks = localMax(energyProfile(data, width, 36, divider - 18, channels), 12, 56);
  const botPeaks = localMax(energyProfile(data, width, divider + 14, height - 18, channels), 11, 56);
  if (topPeaks.length !== 12 || botPeaks.length !== 11) {
    throw new Error(`Grid detect failed: top ${topPeaks.length} bot ${botPeaks.length}`);
  }

  const jobs = [
    ...TOP_SLUGS.map((slug, i) => ({
      slug,
      box: boxesFromPeaks(topPeaks, 28, Math.round(divider * 0.74), width)[i],
    })),
    ...BOTTOM_SLUGS.map((slug, i) => ({
      slug,
      box: boxesFromPeaks(
        botPeaks,
        divider + 8,
        divider + Math.round((height - divider) * 0.72),
        width,
      )[i],
    })),
  ];

  const rows = [];
  for (const job of jobs) {
    process.stdout.write(`${job.slug}… `);
    const cell = await sharp(croppedSheet).extract(job.box).png().toBuffer();
    const result = await isolateCell(cell);
    if (!result.ok) {
      console.log(`MANUAL (${result.reason})`);
      rows.push({ slug: job.slug, status: "manual", note: result.reason });
      continue;
    }
    await writeBottle(job.slug, result.buffer);
    console.log(`ok ${result.width}x${result.height} removed=${(result.removed * 100).toFixed(0)}%`);
    rows.push({ slug: job.slug, status: "ok", width: result.width, height: result.height });
  }

  const ok = rows.filter((r) => r.status === "ok").length;
  const manual = rows.filter((r) => r.status === "manual");
  console.log(`\nExtracted ${ok}/23. Manual ${manual.length}.`);
  for (const row of manual) console.log(`  ${row.slug}: ${row.note}`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
