import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const WORK = path.join(ROOT, "scripts", "perfume-image-processing");
const MANIFEST_PATH = path.join(WORK, "perfume-images.json");
const ORIGINALS_DIR = path.join(WORK, "originals");
const OUTPUT_DIR = path.join(ROOT, "public", "images", "perfumes", "popular");
const REPORT_PATH = path.join(WORK, "REPORT.md");

const CANVAS = { width: 1200, height: 1500 };
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const AVOID = [
  "lifestyle",
  "campaign",
  "model",
  "gift-set",
  "giftset",
  "packshot-box",
  "ambiance",
  "still-life-people",
  "banner",
  "logo-og",
  "og-image",
  "logo.png",
  "dior_logo",
  "/07-navigation/",
  "library-sites-diorsharedlibrary",
  "rollerpearls",
  "cdn/shop/collections",
  "favicon",
  "sprite",
  "placeholder",
  "pixel.gif",
];

const OFFICIAL_CDN = [
  "cdn.shopify.com",
  "shopifycdn",
  "demandware.static",
  "dw/image",
  "scene7.com",
  "akamaized.net",
  "cloudinary.com",
  "images.ctfassets.net",
  "media.gucci.com",
  "assets.burberry.com",
  "medias.carolinaherrera.com",
  "montaleparfums.com",
  "franciskurkdjian.com",
  "bykilian.com",
  "chanel.com",
  "dior.com",
  "yslbeauty",
  "giorgioarmanibeauty",
  "jeanpaulgaultier.com",
  "valentino-beauty",
  "lancome-usa.com",
  "mugler.com",
  "viktor-rolf.com",
  "louisvuitton.com",
  "maisonmargiela-fragrances",
  "azzaro.com",
  "rabanne.com",
  "tomfordbeauty.com",
];

const BLOCK_HINTS = [
  "cf-browser-verification",
  "just a moment",
  "access denied",
  "attention required",
  "captcha",
  "enable javascript",
  "bot detection",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const absoluteUrl = (value, base) => {
  if (!value) {
    return "";
  }
  try {
    return new URL(value, base).href;
  } catch {
    return "";
  }
};

const looksBlocked = (html, status) => {
  if (status === 401 || status === 403 || status === 429) {
    return true;
  }
  const sample = String(html || "").slice(0, 8000).toLowerCase();
  return BLOCK_HINTS.some((hint) => sample.includes(hint));
};

const upgradeShopify = (url) => {
  if (!url.includes("cdn.shopify.com") && !url.includes("shopifycdn")) {
    return url;
  }
  let next = url.replace(
    /_(pico|icon|thumb|small|compact|medium|large|grande|1024x1024|2048x2048)(?=\.|$)/,
    "",
  );
  next = next.replace(/([?&])width=\d+/g, "");
  next += next.includes("?") ? "&width=2000" : "?width=2000";
  return next;
};

const scoreCandidate = (url) => {
  const lower = url.toLowerCase();
  let score = 0;
  if (AVOID.some((word) => lower.includes(word))) {
    score -= 40;
  }
  if (lower.includes("product")) score += 8;
  if (lower.includes("packshot") || lower.includes("bottle")) score += 10;
  if (lower.includes("og") || lower.includes("facebook")) score += 4;
  if (/\.(jpe?g|png|webp|avif)(\?|$)/.test(lower)) score += 6;
  if (lower.includes("cdn.shopify.com")) score += 12;
  const sizeMatch = lower.match(/(\d{3,4})x(\d{3,4})/);
  if (sizeMatch) {
    score += Math.min(Number(sizeMatch[1]), 2000) / 200;
  }
  return score;
};

const extractJsonLdImages = (html) => {
  const images = [];
  const blocks = html.matchAll(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  for (const block of blocks) {
    try {
      const data = JSON.parse(block[1]);
      const nodes = Array.isArray(data) ? data : [data, ...(data["@graph"] || [])];
      for (const node of nodes) {
        if (!node || typeof node !== "object") continue;
        const type = String(node["@type"] || "");
        if (!/product/i.test(type) && !node.image) continue;
        const value = node.image;
        const list = Array.isArray(value)
          ? value
          : typeof value === "string"
            ? [value]
            : value?.url
              ? [value.url]
              : [];
        images.push(...list.filter(Boolean));
      }
    } catch {
      // Ignore malformed JSON-LD.
    }
  }
  return images;
};

const isUsableImageUrl = (url, pageUrl) => {
  if (!url.startsWith("http")) {
    return false;
  }
  const lower = url.toLowerCase();
  if (!/\.(jpe?g|png|webp|avif|heic|heif)(\?|$)/i.test(lower) && !/\/(image|images|media|cdn|dw\/image|is\/image)\//i.test(lower)) {
    return false;
  }
  if (AVOID.some((word) => lower.includes(word))) {
    return false;
  }
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const pageHost = new URL(pageUrl).hostname.replace(/^www\./, "");
    const sameSite = host === pageHost || host.endsWith(`.${pageHost}`) || pageHost.endsWith(`.${host}`);
    const knownCdn = OFFICIAL_CDN.some((part) => lower.includes(part));
    return sameSite || knownCdn;
  } catch {
    return false;
  }
};

const extractSrcsetUrls = (html, pageUrl) => {
  const found = [];
  const collect = (value) => {
    for (const part of String(value || "").split(",")) {
      const token = part.trim().split(/\s+/)[0];
      if (token) {
        found.push(token);
      }
    }
  };
  for (const match of html.matchAll(/\ssrcset=["']([^"']+)["']/gi)) {
    collect(match[1]);
  }
  for (const match of html.matchAll(/\sdata-srcset=["']([^"']+)["']/gi)) {
    collect(match[1]);
  }
  for (const match of html.matchAll(/<(?:img|source)[^>]+(?:src|data-src|data-zoom-image)=["']([^"']+)["'][^>]*>/gi)) {
    found.push(match[1]);
  }
  return found.filter((raw) => isUsableImageUrl(absoluteUrl(raw.replace(/&amp;/g, "&"), pageUrl), pageUrl));
};

const extractPageImages = (html, pageUrl) => {
  const found = [];
  const push = (raw) => {
    const url = upgradeShopify(absoluteUrl(String(raw).replace(/&amp;/g, "&"), pageUrl));
    if (isUsableImageUrl(url, pageUrl)) {
      found.push(url);
    }
  };

  for (const match of html.matchAll(
    /<meta[^>]+(?:property|name)=["'](?:og:image(?::url)?|twitter:image(?::src)?)["'][^>]*>/gi,
  )) {
    const content = match[0].match(/content=["']([^"']+)["']/i);
    if (content) push(content[1]);
  }

  extractJsonLdImages(html).forEach(push);
  extractSrcsetUrls(html, pageUrl).forEach(push);

  for (const match of html.matchAll(
    /<link[^>]+rel=["'](?:image_src|preload)["'][^>]*>/gi,
  )) {
    const href = match[0].match(/href=["']([^"']+)["']/i);
    const as = match[0].match(/as=["']([^"']+)["']/i);
    if (href && (!as || as[1] === "image")) push(href[1]);
  }

  const unique = [...new Set(found)];
  unique.sort((a, b) => scoreCandidate(b) - scoreCandidate(a));
  return unique;
};

const extractShopifyJsonImages = (data, pageUrl) => {
  const product = data?.product || data;
  const images = [
    ...(product?.images || []),
    ...(product?.media || []),
    product?.featured_image,
    product?.image,
  ]
    .flatMap((item) => {
      if (!item) return [];
      if (typeof item === "string") return [item];
      return [item.src, item.url, item.preview_image?.src].filter(Boolean);
    })
    .map((src) => (src.startsWith("//") ? `https:${src}` : src));
  return images.filter((src) => isUsableImageUrl(absoluteUrl(src, pageUrl), pageUrl));
};

const fetchText = async (url) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.8",
      },
    });
    const text = await res.text();
    return { res, text };
  } finally {
    clearTimeout(timer);
  }
};

const downloadBinary = async (url, referer = "") => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": UA,
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.8",
        ...(referer ? { Referer: referer } : {}),
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const type = res.headers.get("content-type") || "";
    if (type && !type.startsWith("image/") && !type.includes("octet-stream")) {
      throw new Error(`Not an image (${type})`);
    }
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
};

const originalPathFor = (filename) => {
  const stem = filename.replace(/\.webp$/i, "");
  return path.join(ORIGINALS_DIR, `${stem}.original`);
};

const downloadProduct = async (product) => {
  try {
    const { res, text } = await fetchText(product.sourcePage);
    const pagePath = new URL(product.sourcePage).pathname;
    if (pagePath === "/" || pagePath === "") {
      return {
        ...product,
        downloadStatus: "manual_required",
        sourceImage: "",
        note: "Official homepage only; no dedicated product packshot URL.",
      };
    }
    if (looksBlocked(text, res.status) || !res.ok) {
      return {
        ...product,
        downloadStatus: "manual_required",
        sourceImage: "",
        note: `Official page not directly accessible (HTTP ${res.status}).`,
      };
    }

    const candidates = extractPageImages(text, product.sourcePage);

    if (/\/products\//i.test(product.sourcePage)) {
      try {
        const jsonUrl = product.sourcePage.replace(/\/?(\?.*)?$/, ".json");
        const shopify = await fetchText(jsonUrl);
        if (shopify.res.ok && !looksBlocked(shopify.text, shopify.res.status)) {
          const data = JSON.parse(shopify.text);
          extractShopifyJsonImages(data, product.sourcePage).forEach((url) => {
            if (!candidates.includes(url)) {
              candidates.unshift(upgradeShopify(url));
            }
          });
        }
      } catch {
        // Public Shopify JSON is optional; continue with HTML candidates.
      }
    }

    if (!candidates.length) {
      return {
        ...product,
        downloadStatus: "manual_required",
        sourceImage: "",
        note: "No structured product image found on the official page.",
      };
    }

    let lastError = "";
    for (const candidate of candidates.slice(0, 4)) {
      try {
        const buffer = await downloadBinary(candidate, product.sourcePage);
        if (buffer.length < 8000) {
          lastError = "Image too small";
          continue;
        }
        const meta = await sharp(buffer).metadata();
        if (!meta.width || !meta.height || meta.width < 600 || meta.height < 600) {
          lastError = "Resolution too low";
          continue;
        }
        const ext = (meta.format || "bin").replace("jpeg", "jpg");
        const dest = `${originalPathFor(product.filename)}.${ext}`;
        await writeFile(dest, buffer);
        return {
          ...product,
          downloadStatus: "success",
          sourceImage: candidate,
          originalWidth: meta.width,
          originalHeight: meta.height,
          originalFile: path.basename(dest),
          note: "",
        };
      } catch (error) {
        lastError = error.message;
      }
    }

    return {
      ...product,
      downloadStatus: "manual_required",
      sourceImage: candidates[0] || "",
      note: lastError || "Could not download a usable official image.",
    };
  } catch (error) {
    const blocked =
      /abort|403|401|429|ENOTFOUND|cert/i.test(error.message || "");
    return {
      ...product,
      downloadStatus: blocked ? "manual_required" : "failed",
      sourceImage: "",
      note: error.message || "Download failed.",
    };
  }
};

const hasMeaningfulAlpha = (stats) => {
  const alpha = stats?.channels?.[3];
  if (!alpha) {
    return false;
  }
  return alpha.min < 250;
};

const processOriginal = async (product) => {
  const stem = product.filename.replace(/\.webp$/i, "");
  const files = await readdir(ORIGINALS_DIR);
  const matchName = files.find((file) => file.startsWith(`${stem}.original.`));
  if (!matchName) {
    throw new Error("Original file missing");
  }
  const sourceFile = path.join(ORIGINALS_DIR, matchName);

  const input = sharp(sourceFile, { failOn: "none" });
  const meta = await input.metadata();
  const stats = await sharp(sourceFile, { failOn: "none" }).stats();
  const transparent = hasMeaningfulAlpha(stats) || meta.hasAlpha;

  const maxWidth = Math.round(CANVAS.width * 0.78);
  const maxHeight = Math.round(CANVAS.height * 0.74);
  const fitted = await sharp(sourceFile, { failOn: "none" })
    .rotate()
    .resize({
      width: maxWidth,
      height: maxHeight,
      fit: "inside",
      withoutEnlargement: Boolean(meta.width && meta.width < 520),
    })
    .toBuffer();

  const fittedMeta = await sharp(fitted).metadata();
  const left = Math.round((CANVAS.width - fittedMeta.width) / 2);
  const top = Math.round((CANVAS.height - fittedMeta.height) / 2);

  const canvas = sharp({
    create: {
      width: CANVAS.width,
      height: CANVAS.height,
      channels: 4,
      background: transparent
        ? { r: 0, g: 0, b: 0, alpha: 0 }
        : { r: 255, g: 255, b: 255, alpha: 1 },
    },
  });

  const outputPath = path.join(OUTPUT_DIR, product.filename);
  await canvas
    .composite([{ input: fitted, left, top }])
    .webp({ quality: 86, alphaQuality: 90, effort: 5 })
    .toFile(outputPath);

  const outMeta = await sharp(outputPath).metadata();
  const outStat = await sharp(outputPath).stats();
  if (outMeta.width !== CANVAS.width || outMeta.height !== CANVAS.height) {
    throw new Error("Unexpected output dimensions");
  }
  if ((await readFile(outputPath)).length < 8000) {
    throw new Error("Processed file suspiciously small");
  }

  return {
    ...product,
    originalWidth: meta.width,
    originalHeight: meta.height,
    processedWidth: outMeta.width,
    processedHeight: outMeta.height,
    transparent,
    mean: outStat.channels?.[0]?.mean || 0,
  };
};

const writeReport = async (products) => {
  const success = products.filter((item) => item.downloadStatus === "success");
  const manual = products.filter((item) => item.downloadStatus === "manual_required");
  const failed = products.filter((item) => item.downloadStatus === "failed");

  const line = (item) =>
    `- ${item.brand} — ${item.name} (\`${item.filename}\`)${
      item.note ? ` — ${item.note}` : ""
    }${item.sourceImage ? `\n  - source image: ${item.sourceImage}` : ""}`;

  const markdown = `# Popular perfume image processing

Official manufacturer pages were requested first. No generated, redrawn, or third-party marketplace images were used.

### Successfully prepared

${success.length ? success.map(line).join("\n") : "_None._"}

### Manual asset required

${manual.length ? manual.map(line).join("\n") : "_None._"}

### Failed

${failed.length ? failed.map(line).join("\n") : "_None._"}

### Summary

\`\`\`text
Successfully prepared: ${success.length} / ${products.length}
Manual asset required: ${manual.length}
Failed: ${failed.length}
\`\`\`

Re-run:

\`\`\`bash
npm run process:perfume-images
\`\`\`

Regenerate WebP from already-downloaded originals only:

\`\`\`bash
npm run process:perfume-images -- --process-only
\`\`\`
`;

  await writeFile(REPORT_PATH, markdown);
  return { success, manual, failed };
};

const saveManifest = async (data) => {
  await writeFile(MANIFEST_PATH, `${JSON.stringify(data, null, 2)}\n`);
};

const main = async () => {
  const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
  await mkdir(ORIGINALS_DIR, { recursive: true });
  await mkdir(OUTPUT_DIR, { recursive: true });

  const skipDownload = process.argv.includes("--process-only");
  const products = [];
  const originals = await readdir(ORIGINALS_DIR);

  for (const product of manifest.products) {
    const stem = product.filename.replace(/\.webp$/i, "");
    const hasOriginal = originals.some((file) =>
      file.startsWith(`${stem}.original.`),
    );

    if (skipDownload) {
      products.push(product);
      continue;
    }

    if (product.downloadStatus === "success" && hasOriginal) {
      products.push(product);
      continue;
    }

    process.stdout.write(`Fetching ${product.filename}… `);
    const result = await downloadProduct(product);
    products.push(result);
    console.log(result.downloadStatus);
    await saveManifest({ ...manifest, products });
    await sleep(700);
  }

  for (const product of products) {
    const stem = product.filename.replace(/\.webp$/i, "");
    const hasOriginal = originals.some((file) =>
      file.startsWith(`${stem}.original.`),
    ) || (await readdir(ORIGINALS_DIR)).some((file) =>
      file.startsWith(`${stem}.original.`),
    );

    if (!hasOriginal) {
      continue;
    }

    if (product.downloadStatus === "manual_required") {
      continue;
    }

    const looksLikeBanner = /banner|logo-og|og-image|dior_logo|\/07-navigation\/|library-sites-diorsharedlibrary|rollerpearls/i.test(
      product.sourceImage || "",
    );
    if (looksLikeBanner) {
      product.downloadStatus = "manual_required";
      product.note =
        "Official page image was a banner/logo, not a bottle packshot.";
      const files = await readdir(ORIGINALS_DIR);
      await Promise.all(
        files
          .filter((file) => file.startsWith(`${stem}.`))
          .map((file) => unlink(path.join(ORIGINALS_DIR, file)).catch(() => {})),
      );
      await unlink(path.join(OUTPUT_DIR, product.filename)).catch(() => {});
      continue;
    }

    try {
      const processed = await processOriginal(product);
      Object.assign(product, processed, {
        downloadStatus: "success",
        note: "",
      });
    } catch (error) {
      product.downloadStatus = "failed";
      product.note = error.message;
    }
  }

  await saveManifest({ ...manifest, canvas: CANVAS, products });
  const summary = await writeReport(products);
  console.log(
    `\nPrepared ${summary.success.length}/${products.length}. Manual ${summary.manual.length}. Failed ${summary.failed.length}.`,
  );
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
