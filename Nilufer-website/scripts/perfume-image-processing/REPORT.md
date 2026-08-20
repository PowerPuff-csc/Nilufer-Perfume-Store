# Popular perfume image processing

Official manufacturer originals were isolated onto a **transparent canvas**. The NİLÜFER studio plate is composited in the browser and is **not** baked into these files.

Background removal uses edge-connected flood-fill (contiguous outer plate only), not global light-pixel deletion. Glass, labels, caps, tassels, and metallic highlights are preserved when the outer field is a simple white / off-white / light-gray plate.

### Successfully isolated (contiguous outer background removed)

- `angels-share.webp` — Removed contiguous dark outer background.
- `aventus.webp` — Removed contiguous light outer background.
- `bianco-latte.webp` — Removed contiguous light outer background.
- `bright-crystal.webp` — Removed contiguous light outer background.
- `burberry-her.webp` — Removed contiguous light outer background.
- `dior-homme-intense.webp` — Removed contiguous light outer background.
- `good-girl.webp` — Removed contiguous light outer background.
- `hawas-ice.webp` — Removed contiguous light outer background.
- `hypnotic-poison.webp` — Removed contiguous light outer background.
- `jadore.webp` — Removed contiguous light outer background.
- `khamrah.webp` — Removed contiguous light outer background.
- `khamrah-qahwa.webp` — Removed contiguous light outer background.
- `liquid-brun.webp` — Removed contiguous light outer background.
- `miss-dior.webp` — Removed contiguous light outer background.
- `sauvage-edp.webp` — Removed contiguous light outer background.
- `supremacy-collectors-edition.webp` — Removed contiguous light outer background.
- `the-most-wanted.webp` — Removed contiguous light outer background. Official source is box+bottle; outer plate removed only.
- `vulcan-feu.webp` — Removed contiguous light outer background.
- `y-eau-de-parfum.webp` — Removed contiguous light outer background.

### Already transparent (trimmed only)

- `arabians-tonka.webp` — Asset already had transparency; canvas was trimmed to the bottle.
- `black-opium.webp` — Asset already had transparency; canvas was trimmed to the bottle.
- `delina.webp` — Asset already had transparency; canvas was trimmed to the bottle.
- `libre.webp` — Asset already had transparency; canvas was trimmed to the bottle.
- `libre-intense.webp` — Asset already had transparency; canvas was trimmed to the bottle.
- `lost-cherry.webp` — Asset already had transparency; canvas was trimmed to the bottle.
- `montblanc-explorer.webp` — Asset already had transparency; canvas was trimmed to the bottle.
- `naxos.webp` — Asset already had transparency; canvas was trimmed to the bottle.
- `oud-wood.webp` — Asset already had transparency; canvas was trimmed to the bottle.
- `tobacco-vanille.webp` — Asset already had transparency; canvas was trimmed to the bottle.
- `vanilla-28.webp` — Asset already had transparency; canvas was trimmed to the bottle.

### MANUAL_BACKGROUND_REMOVAL_REQUIRED

_None._

### Missing originals (placeholders unchanged)

_None — all 53 catalog slugs now have a bottle file._

### Sheet extraction (23 previously missing)

These 23 were cropped from the user-provided collage (`missing-23-sheet.jpg`), isolated from the beige studio/pedestal, and written to the existing dataset filenames. The sheet is low-resolution (~85px per bottle before 3× Lanczos upscale), so edges are softer than the official manufacturer packshots.

- `stronger-with-you-intensely.webp`
- `le-male-le-parfum.webp`
- `le-male-elixir.webp`
- `le-beau-le-parfum.webp`
- `la-belle.webp`
- `club-de-nuit-intense-man.webp`
- `myslf-eau-de-parfum.webp`
- `sauvage-elixir.webp`
- `bleu-de-chanel-edp.webp`
- `uomo-born-in-roma-intense.webp`
- `1-million.webp`
- `acqua-di-gio.webp`
- `coco-mademoiselle.webp`
- `la-vie-est-belle.webp`
- `alien.webp`
- `flowerbomb.webp`
- `si-eau-de-parfum.webp`
- `donna-born-in-roma.webp`
- `imagination.webp`
- `baccarat-rouge-540.webp`
- `by-the-fireplace.webp`
- `jazz-club.webp`
- `bois-imperial.webp`

Replace with official manufacturer packshots when those files are available. Clear glass on this sheet still carries some of the original beige set through the liquid.

### Suspicious bottle edges / remaining notes

- `montblanc-explorer.webp` — source packshot includes box + bottle.
- `the-most-wanted.webp` — source packshot includes box + bottle.
- `aventus.webp` — official gray packshot; clear glass now reads as alpha so the studio shows through the shoulders/base.
- `good-girl.webp` — stiletto silhouette; a faint gray fringe may remain from the official light-gray plate.

### Remaining white halos

- `good-girl.webp` — possible faint gray edge along the navy glass (official plate was light gray, not pure white).
- `aventus.webp` — possible residual glow from the official gray square packshot.

### Bottles requiring scale override

- `good-girl` — `imageScale: 0.9` (wide heel)
- `hypnotic-poison` — `imageScale: 0.86` (round apple)
- `the-most-wanted` — `imageScale: 0.82` (box + bottle)
- `montblanc-explorer` — `imageScale: 0.82` (box + bottle)
- `bright-crystal` — `imageScale: 0.9` (squat bottle)
- `miss-dior` — `imageScale: 0.9` (squat bottle)
- `le-male-le-parfum` / `le-male-elixir` / `le-beau-le-parfum` — `imageScale: 0.92` (torso)
- `la-belle` — `imageScale: 0.9` (torso)
- `1-million` — `imageScale: 0.78` (gold bar)
- `alien` — `imageScale: 0.86`
- `flowerbomb` — `imageScale: 0.84`
- `club-de-nuit-intense-man` — `imageScale: 0.88`
- `acqua-di-gio` — `imageScale: 0.9`

### Bottles requiring vertical-position override

_None for `imageOffsetY` — the bottle layer sits on the pedestal by default._

- `good-girl` — `imageOffsetX: 8` (horizontal heel alignment only)

### Summary

```text
Successfully isolated (official packshots): 19
Already transparent (official packshots): 11
Extracted from user 23-sheet: 23
Manual cleanup required: 0
Missing originals: 0
Catalog files ready: 53 / 53
```

Re-run isolation (does not bake the studio plate into WebP files):

```bash
npm run isolate:perfume-bottles
```

### Build status

`npm run build` (`vite build`) succeeded (Vite 8.2.1, ~969ms). Existing chunk-size warning only: `index-*.js` is ~1.6 MB after minify. Catalog layout, typography, and unrelated pages were not changed.
