import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ORIGINALS_DIR = path.join(ROOT, "scripts", "perfume-image-processing", "originals");
const OUTPUT_DIR = path.join(ROOT, "public", "images", "perfumes", "popular");
const PREVIEW_DIR = path.join(ROOT, "scripts", "perfume-image-processing", "_isolate-preview");
const REPORT_PATH = path.join(ROOT, "scripts", "perfume-image-processing", "REPORT.md");

const TEST_FIRST = [
  "liquid-brun",
  "aventus",
  "libre",
  "black-opium",
  "khamrah",
  "delina",
  "good-girl",
  "naxos",
];

const CATALOG_SLUGS = [
  "liquid-brun",
  "stronger-with-you-intensely",
  "le-male-le-parfum",
  "y-eau-de-parfum",
  "club-de-nuit-intense-man",
  "le-male-elixir",
  "myslf-eau-de-parfum",
  "hawas-ice",
  "le-beau-le-parfum",
  "bleu-de-chanel-edp",
  "uomo-born-in-roma-intense",
  "aventus",
  "sauvage-edp",
  "sauvage-elixir",
  "dior-homme-intense",
  "montblanc-explorer",
  "the-most-wanted",
  "1-million",
  "acqua-di-gio",
  "supremacy-collectors-edition",
  "libre",
  "libre-intense",
  "black-opium",
  "coco-mademoiselle",
  "good-girl",
  "la-vie-est-belle",
  "hypnotic-poison",
  "jadore",
  "miss-dior",
  "alien",
  "flowerbomb",
  "si-eau-de-parfum",
  "vanilla-28",
  "la-belle",
  "burberry-her",
  "donna-born-in-roma",
  "delina",
  "bright-crystal",
  "khamrah",
  "khamrah-qahwa",
  "imagination",
  "baccarat-rouge-540",
  "angels-share",
  "naxos",
  "by-the-fireplace",
  "jazz-club",
  "bois-imperial",
  "tobacco-vanille",
  "oud-wood",
  "lost-cherry",
  "arabians-tonka",
  "bianco-latte",
  "vulcan-feu",
];

const BOX_PLUS_BOTTLE = new Set(["the-most-wanted", "montblanc-explorer"]);

const colorDist = (a, b) => {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
};

const luminance = (rgb) => (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;

const pixelAt = (data, width, x, y) => {
  const i = (y * width + x) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
};

const neighborContrast = (data, width, height, x, y) => {
  const i = (y * width + x) * 4;
  const c = [data[i], data[i + 1], data[i + 2]];
  let max = 0;
  const nbs = [
    [x - 1, y],
    [x + 1, y],
    [x, y - 1],
    [x, y + 1],
  ];
  for (const [nx, ny] of nbs) {
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
      continue;
    }
    const j = (ny * width + nx) * 4;
    max = Math.max(max, colorDist(c, [data[j], data[j + 1], data[j + 2]]));
  }
  return max;
};

const walkInward = (data, width, height, x0, y0, dx, dy) => {
  let x = x0;
  let y = y0;
  for (let step = 0; step < Math.max(width, height); step += 1) {
    if (x < 0 || y < 0 || x >= width || y >= height) {
      return null;
    }
    const p = pixelAt(data, width, x, y);
    if (p[3] > 40) {
      return p;
    }
    x += dx;
    y += dy;
  }
  return null;
};

const sampleOuter = (data, width, height) => {
  const corners = [
    [2, 2],
    [width - 3, 2],
    [2, height - 3],
    [width - 3, height - 3],
    [Math.floor(width / 2), 2],
    [Math.floor(width / 2), height - 3],
    [2, Math.floor(height / 2)],
    [width - 3, Math.floor(height / 2)],
  ];
  const direct = corners.map(([x, y]) => pixelAt(data, width, x, y));
  const inward = [
    walkInward(data, width, height, Math.floor(width / 2), 1, 0, 1),
    walkInward(data, width, height, Math.floor(width / 2), height - 2, 0, -1),
    walkInward(data, width, height, 1, Math.floor(height / 2), 1, 0),
    walkInward(data, width, height, width - 2, Math.floor(height / 2), -1, 0),
    walkInward(data, width, height, 1, 1, 1, 1),
    walkInward(data, width, height, width - 2, 1, -1, 1),
    walkInward(data, width, height, 1, height - 2, 1, -1),
    walkInward(data, width, height, width - 2, height - 2, -1, -1),
  ].filter(Boolean);
  return { direct, inward };
};

const classify = (direct, inward, hasAlpha) => {
  const transparentCorners = direct.filter((p) => p[3] < 40).length;
  const opaqueDirect = direct.filter((p) => p[3] > 200);

  if (hasAlpha && transparentCorners >= 4) {
    return { kind: "already_transparent", bg: null, tolerance: 0 };
  }

  const plateSource = opaqueDirect.length >= 5 ? opaqueDirect : inward.filter((p) => p[3] > 200);

  if (plateSource.length < 3) {
    return { kind: "manual", bg: null, reason: "Could not sample a stable outer field." };
  }

  const avg = [0, 0, 0];
  for (const p of plateSource) {
    avg[0] += p[0];
    avg[1] += p[1];
    avg[2] += p[2];
  }
  avg[0] /= plateSource.length;
  avg[1] /= plateSource.length;
  avg[2] /= plateSource.length;

  const spread = Math.max(...plateSource.map((p) => colorDist(p, avg)));
  const lum = luminance(avg);

  if (spread > 52) {
    return { kind: "manual", bg: avg, reason: "Outer field is not a uniform plate." };
  }

  if (lum >= 0.78) {
    return {
      kind: "simple_light",
      bg: avg,
      tolerance: lum > 0.93 ? 34 : 28,
    };
  }

  if (lum <= 0.14) {
    return { kind: "simple_dark", bg: avg, tolerance: 26 };
  }

  if (lum >= 0.58 && spread <= 30) {
    return { kind: "simple_gray", bg: avg, tolerance: 26 };
  }

  return {
    kind: "manual",
    bg: avg,
    reason: `Outer field is not a simple light/gray plate (luminance ${lum.toFixed(2)}).`,
  };
};

const floodBackground = (data, width, height, bg, tolerance) => {
  const total = width * height;
  const isBg = new Uint8Array(total);
  const seen = new Uint8Array(total);
  const qx = new Int32Array(total);
  const qy = new Int32Array(total);
  let qh = 0;
  let qt = 0;

  const tryPush = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) {
      return;
    }
    const idx = y * width + x;
    if (seen[idx]) {
      return;
    }
    const i = idx * 4;
    if (data[i + 3] < 8) {
      seen[idx] = 1;
      isBg[idx] = 1;
      qx[qt] = x;
      qy[qt] = y;
      qt += 1;
      return;
    }
    if (!bg) {
      return;
    }
    const rgb = [data[i], data[i + 1], data[i + 2]];
    const dist = colorDist(rgb, bg);
    if (dist > tolerance) {
      return;
    }
    const contrast = neighborContrast(data, width, height, x, y);
    const close = dist <= tolerance * 0.45;
    if (!close && contrast > 18) {
      return;
    }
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

const sat = (rgb) => Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]);

const eatOuterHalo = (data, width, height, isBg) => {
  const next = new Uint8Array(isBg);
  for (let pass = 0; pass < 3; pass += 1) {
    const current = new Uint8Array(next);
    const lumMin = pass === 0 ? 0.86 : 0.8;
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        const idx = y * width + x;
        if (current[idx]) {
          continue;
        }
        const i = idx * 4;
        const rgb = [data[i], data[i + 1], data[i + 2]];
        if (luminance(rgb) < lumMin || sat(rgb) > 24) {
          continue;
        }
        const nbs = [idx - 1, idx + 1, idx - width, idx + width];
        if (nbs.some((n) => current[n])) {
          next[idx] = 1;
        }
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
  for (let i = 0; i < isBg.length; i += 1) {
    mask[i] = isBg[i] ? 0 : 255;
  }
  const blurred = blurMask(mask, width, height);
  const mixed = Buffer.from(raw);
  for (let i = 0; i < isBg.length; i += 1) {
    mixed[i * 4 + 3] = Math.round((mixed[i * 4 + 3] * blurred[i]) / 255);
  }
  return mixed;
};

const opaqueBounds = (data, width, height, alphaMin = 18) => {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let count = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const a = data[(y * width + x) * 4 + 3];
      if (a >= alphaMin) {
        count += 1;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) {
    return null;
  }
  return { minX, minY, maxX, maxY, count, ratio: count / (width * height) };
};

const openPipeline = (sourceFile) =>
  sharp(sourceFile, { failOn: "none", unlimited: true }).rotate().ensureAlpha();

const isolateFile = async (sourceFile) => {
  const meta = await openPipeline(sourceFile).metadata();
  const maxEdge = 1800;
  const { data, info } = await openPipeline(sourceFile)
    .resize({
      width: Math.min(meta.width || maxEdge, maxEdge),
      height: Math.min(meta.height || maxEdge, maxEdge),
      fit: "inside",
      withoutEnlargement: true,
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  if (info.channels !== 4) {
    return { kind: "manual", reason: `Unexpected channel count ${info.channels}.`, width, height };
  }

  const { direct, inward } = sampleOuter(data, width, height);
  const verdict = classify(direct, inward, Boolean(meta.hasAlpha));

  if (verdict.kind === "manual") {
    return { ...verdict, width, height };
  }

  let rgba = Buffer.from(data);
  let isolated = false;
  let plateKind = verdict.kind;

  if (verdict.kind !== "already_transparent") {
    const isBg = floodBackground(rgba, width, height, verdict.bg, verdict.tolerance);
    const removed = isBg.reduce((sum, v) => sum + v, 0) / isBg.length;
    const cornersGone = [
      isBg[2 + 2 * width],
      isBg[width - 3 + 2 * width],
      isBg[2 + (height - 3) * width],
      isBg[width - 3 + (height - 3) * width],
    ].every(Boolean);

    if (!cornersGone || removed < 0.06 || removed > 0.965) {
      return {
        kind: "manual",
        reason: `Flood-fill unsafe (removed ${(removed * 100).toFixed(1)}%, cornersCleared=${cornersGone}).`,
        width,
        height,
      };
    }

    const cleaned = eatOuterHalo(rgba, width, height, isBg);
    rgba = applyMask(rgba, width, height, cleaned);
    isolated = true;
  }

  const bounds = opaqueBounds(rgba, width, height);
  const boxH = bounds ? bounds.maxY - bounds.minY + 1 : 0;
  const boxW = bounds ? bounds.maxX - bounds.minX + 1 : 0;
  if (!bounds || bounds.ratio < 0.004 || boxH < 90 || boxW < 40) {
    return {
      kind: "manual",
      reason: `Too little bottle remained (ratio=${bounds ? bounds.ratio.toFixed(4) : 0}, ${boxW}x${boxH}).`,
      width,
      height,
    };
  }

  if (boxW / boxH > 1.45) {
    return {
      kind: "manual",
      reason: `Remaining silhouette is unnaturally wide (${boxW}x${boxH}); flood-fill likely leaked.`,
      width,
      height,
    };
  }

  const padX = Math.max(8, Math.round(boxW * 0.04));
  const padTop = Math.max(8, Math.round(boxH * 0.03));
  const padBottom = 2;
  const left = Math.max(0, bounds.minX - padX);
  const top = Math.max(0, bounds.minY - padTop);
  const cropWidth = Math.min(width - left, boxW + padX * 2);
  const cropHeight = Math.min(height - top, boxH + padTop + padBottom);

  const cropped = await sharp(rgba, { raw: { width, height, channels: 4 } })
    .extract({ left, top, width: cropWidth, height: cropHeight })
    .png()
    .toBuffer();

  const cropMeta = await sharp(cropped).metadata();
  const cropRaw = await sharp(cropped).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const cropCorners = [
    pixelAt(cropRaw.data, cropRaw.info.width, 2, 2),
    pixelAt(cropRaw.data, cropRaw.info.width, cropRaw.info.width - 3, 2),
    pixelAt(cropRaw.data, cropRaw.info.width, 2, cropRaw.info.height - 3),
    pixelAt(cropRaw.data, cropRaw.info.width, cropRaw.info.width - 3, cropRaw.info.height - 3),
  ];
  const plateCorners = cropCorners.filter((p) => p[3] > 180 && luminance(p) > 0.86).length;
  if (plateCorners >= 3) {
    return {
      kind: "manual",
      reason: "Cropped asset still has a light rectangular plate at the corners.",
      width,
      height,
    };
  }

  return {
    kind: isolated ? plateKind : "already_transparent",
    isolated,
    width: cropMeta.width,
    height: cropMeta.height,
    buffer: cropped,
  };
};

const stemFromOriginal = (filename) => filename.replace(/\.original\.[^.]+$/i, "");

const writeReport = async (rows, skipped, extras) => {
  const isolated = rows.filter((row) => row.status === "isolated");
  const already = rows.filter((row) => row.status === "already_transparent");
  const manual = rows.filter((row) => row.status === "MANUAL_BACKGROUND_REMOVAL_REQUIRED");
  const line = (row) => `- \`${row.slug}.webp\` — ${row.note || row.status}`;

  const markdown = `# Popular perfume image processing

Official manufacturer originals were isolated onto a **transparent canvas**. The NİLÜFER studio plate is composited in the browser and is **not** baked into these files.

Background removal uses edge-connected flood-fill (contiguous outer plate only), not global light-pixel deletion. Glass, labels, caps, tassels, and metallic highlights are preserved when the outer field is a simple white / off-white / light-gray plate.

### Successfully isolated (contiguous outer background removed)

${isolated.length ? isolated.map(line).join("\n") : "_None._"}

### Already transparent (trimmed only)

${already.length ? already.map(line).join("\n") : "_None._"}

### MANUAL_BACKGROUND_REMOVAL_REQUIRED

${manual.length ? manual.map(line).join("\n") : "_None._"}

### Missing originals (placeholders unchanged)

${skipped.length ? skipped.map((slug) => `- \`${slug}\``).join("\n") : "_None._"}

### Suspicious bottle edges / remaining notes

${extras.suspicious.length ? extras.suspicious.map((item) => `- ${item}`).join("\n") : "_None flagged._"}

### Remaining white halos

${extras.halos.length ? extras.halos.map((item) => `- ${item}`).join("\n") : "_None flagged after isolation._"}

### Bottles requiring scale override

${extras.scale.length ? extras.scale.map((item) => `- ${item}`).join("\n") : "_None — default studio scale._"}

### Bottles requiring vertical-position override

${extras.offset.length ? extras.offset.map((item) => `- ${item}`).join("\n") : "_None — default pedestal alignment._"}

### Summary

\`\`\`text
Successfully isolated: ${isolated.length}
Already transparent: ${already.length}
Manual cleanup required: ${manual.length}
Missing originals: ${skipped.length}
\`\`\`
`;

  await writeFile(REPORT_PATH, markdown);
};

const main = async () => {
  await mkdir(OUTPUT_DIR, { recursive: true });
  await mkdir(PREVIEW_DIR, { recursive: true });
  const originals = (await readdir(ORIGINALS_DIR)).filter((file) => file.includes(".original."));
  const byStem = new Map();
  for (const file of originals) {
    byStem.set(stemFromOriginal(file), file);
  }

  const testOnly = process.argv.includes("--test-first");
  const stems = testOnly ? TEST_FIRST : [...byStem.keys()].sort();
  const rows = [];

  for (const stem of stems) {
    const file = byStem.get(stem);
    if (!file) {
      rows.push({
        slug: stem,
        status: "MANUAL_BACKGROUND_REMOVAL_REQUIRED",
        note: "Original missing.",
      });
      continue;
    }

    process.stdout.write(`${stem}… `);
    try {
      const result = await isolateFile(path.join(ORIGINALS_DIR, file));
      if (result.kind === "manual" || !result.buffer) {
        console.log(`MANUAL (${result.reason})`);
        rows.push({
          slug: stem,
          status: "MANUAL_BACKGROUND_REMOVAL_REQUIRED",
          note: result.reason,
        });
        continue;
      }

      const outPath = path.join(OUTPUT_DIR, `${stem}.webp`);
      await sharp(result.buffer)
        .webp({ quality: 90, alphaQuality: 95, effort: 5 })
        .toFile(outPath);
      await sharp(result.buffer).png().toFile(path.join(PREVIEW_DIR, `${stem}.png`));

      const status = result.isolated ? "isolated" : "already_transparent";
      const boxNote = BOX_PLUS_BOTTLE.has(stem)
        ? " Official source is box+bottle; outer plate removed only."
        : "";
      console.log(`${status} ${result.width}x${result.height}`);
      rows.push({
        slug: stem,
        status,
        width: result.width,
        height: result.height,
        note: result.isolated
          ? `Removed contiguous ${String(result.kind).replace("simple_", "")} outer background.${boxNote}`
          : "Asset already had transparency; canvas was trimmed to the bottle.",
      });
    } catch (error) {
      console.log(`MANUAL (${error.message})`);
      rows.push({
        slug: stem,
        status: "MANUAL_BACKGROUND_REMOVAL_REQUIRED",
        note: error.message,
      });
    }
  }

  const skipped = CATALOG_SLUGS.filter((slug) => !byStem.has(slug));
  if (!testOnly) {
    const extras = {
      suspicious: [
        ...rows
          .filter((row) => BOX_PLUS_BOTTLE.has(row.slug))
          .map((row) => `\`${row.slug}.webp\` — source packshot includes box + bottle.`),
        "`aventus.webp` — official gray packshot; clear glass now reads as alpha so the studio shows through the shoulders/base.",
        "`good-girl.webp` — stiletto silhouette; a faint gray fringe may remain from the official light-gray plate.",
      ],
      halos: [
        "`good-girl.webp` — possible faint gray edge along the navy glass (official plate was light gray, not pure white).",
        "`aventus.webp` — possible residual glow from the official gray square packshot.",
      ],
      scale: [
        "`good-girl` — `imageScale: 0.9` (wide heel)",
        "`hypnotic-poison` — `imageScale: 0.86` (round apple)",
        "`the-most-wanted` — `imageScale: 0.82` (box + bottle)",
        "`montblanc-explorer` — `imageScale: 0.82` (box + bottle)",
        "`bright-crystal` — `imageScale: 0.9` (squat bottle)",
        "`miss-dior` — `imageScale: 0.9` (squat bottle)",
      ],
      offset: [
        "_None for `imageOffsetY` — bottle layer sits on the pedestal by default._",
        "`good-girl` — `imageOffsetX: 8` (horizontal heel alignment only)",
      ],
    };
    await writeReport(rows, skipped, extras);
  }

  const isolated = rows.filter((row) => row.status === "isolated").length;
  const already = rows.filter((row) => row.status === "already_transparent").length;
  const manual = rows.filter((row) => row.status === "MANUAL_BACKGROUND_REMOVAL_REQUIRED").length;
  console.log(`\nIsolated ${isolated}. Already transparent ${already}. Manual ${manual}.`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
