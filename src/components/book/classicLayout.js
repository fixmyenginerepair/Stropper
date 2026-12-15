// Dad's original book layout (stropper_pdf.php, Oct 2024), worked out page by page so the
// browser prints exactly what his FPDF code drew. All measurements are millimetres on US Letter.
//
// His rules, kept here:
//  - Every picture keeps its shape, never cropped: the longest side is 85 mm (his patched FPDF Image()).
//  - Pictures stack down a column: each starts 5 mm below the text of the one above it,
//    and its caption starts 2 mm below the picture.
//  - When the next one will not fit, a picture up to 25 mm too tall is shrunk to fit; otherwise
//    it moves to the second column, and after that to a new page.
//  - Caption: "Name - Description", "Mfg:", "Country:", "Pat:", "Comment:" in 8 pt, 3 mm lines.
//  - Extra pictures of the same piece follow it with just the name (his "All" option).
//  - Cover is page 1 (no number), copyright page 2, preface page 3, the catalogue starts on page 4,
//    and the index of names with page numbers comes last.

export const PAGE_W = 215.9;
export const PAGE_H = 279.4;
export const COLS = [15, 110];
export const PICTURE = 85;
export const LINE_W = 86;
export const LINE_H = 3;
export const TOP = 10;
export const BOTTOM = 262; // lowest point for catalogue content; the page number sits below it
export const REDUCE = 25;
export const FIRST_CATALOGUE_PAGE = 4;

export const INDEX_ROWS = 60;
export const INDEX_COLS = [15, 78, 141];
export const INDEX_TOP = 20;
export const INDEX_ROW_H = 4;

const PX_PER_MM = 96 / 25.4;
let ctx;
function measure(text) {
  if (!ctx) {
    ctx = document.createElement('canvas').getContext('2d');
    ctx.font = `${(8 * 96) / 72}px Helvetica, Arial, sans-serif`;
  }
  return ctx.measureText(text).width / PX_PER_MM;
}

// How many 86 mm lines a caption field wraps to (FPDF MultiCell breaks at spaces).
function lineCount(text) {
  const words = String(text).split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  let lines = 1;
  let width = 0;
  const space = measure(' ');
  for (const word of words) {
    const w = measure(word);
    if (width === 0) {
      width = w;
    } else if (width + space + w <= LINE_W) {
      width += space + w;
    } else {
      lines += 1;
      width = w;
    }
    while (width > LINE_W) {
      lines += 1;
      width -= LINE_W;
    }
  }
  return lines;
}

const clean = (v) => (v == null ? '' : String(v).trim());

export function captionFor(sharpener, extra) {
  const name = clean(sharpener.name);
  if (extra) return [{ text: name, gap: false }];
  const desc = clean(sharpener.description);
  const fields = [{ text: desc && desc !== name ? `${name} - ${desc}` : name }];
  if (clean(sharpener.manufacturer)) fields.push({ text: `Mfg: ${clean(sharpener.manufacturer)}` });
  if (clean(sharpener.country)) fields.push({ text: `Country: ${clean(sharpener.country)}`, single: true });
  if (clean(sharpener.patent)) fields.push({ text: `Pat: ${clean(sharpener.patent)}` });
  if (clean(sharpener.comment)) fields.push({ text: `Comment: ${clean(sharpener.comment)}`, last: true });
  return fields.map((f) => ({ text: f.text, gap: !f.last, single: !!f.single }));
}

function captionHeight(fields) {
  return fields.reduce(
    (sum, f) => sum + (f.single ? 1 : lineCount(f.text)) * LINE_H + (f.gap ? 1 : 0),
    0
  );
}

// Natural size of a picture, or null when it will not load (the old code skipped those too).
function loadSize(url) {
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(null), 20000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img.naturalWidth && img.naturalHeight ? { w: img.naturalWidth, h: img.naturalHeight } : null);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

async function loadSizes(urls, onProgress, isCancelled) {
  const sizes = new Map();
  const unique = [...new Set(urls)];
  let done = 0;
  const BATCH = 24;
  for (let i = 0; i < unique.length; i += BATCH) {
    if (isCancelled()) return sizes;
    const batch = unique.slice(i, i + BATCH);
    const results = await Promise.all(batch.map(loadSize));
    batch.forEach((u, k) => sizes.set(u, results[k]));
    done += batch.length;
    onProgress?.(done, unique.length);
  }
  return sizes;
}

/**
 * Lays out the whole book. Returns { catalogue: pages[], index: pages[], skipped: names[], pictures }.
 * Each catalogue page is a list of { x, y, w, h, url, textY, caption } in mm.
 */
export async function layoutClassicBook(items, { allPictures = true, onProgress, isCancelled = () => false } = {}) {
  const blocks = [];
  const skipped = [];
  for (const s of items) {
    const pics = (s.images || []).filter(Boolean);
    if (!pics.length) {
      skipped.push(s.name || 'Untitled');
      continue;
    }
    (allPictures ? pics.slice(0, 4) : pics.slice(0, 1)).forEach((url, k) => blocks.push({ s, url, extra: k > 0 }));
  }

  const sizes = await loadSizes(blocks.map((b) => b.url), onProgress, isCancelled);

  const pages = [];
  let page = [];
  let col = 0;
  let y = null; // null = top of a fresh column
  const firstPageOf = new Map();
  let pictures = 0;

  const newColumn = () => {
    if (col === 0) {
      col = 1;
    } else {
      pages.push(page);
      page = [];
      col = 0;
    }
    y = null;
  };

  for (const block of blocks) {
    const size = sizes.get(block.url);
    if (!size) {
      if (!block.extra) skipped.push(block.s.name || 'Untitled');
      continue;
    }
    const portrait = size.h > size.w;
    const baseW = portrait ? (PICTURE * size.w) / size.h : PICTURE;
    const baseH = portrait ? PICTURE : (PICTURE * size.h) / size.w;
    const caption = captionFor(block.s, block.extra);
    const textH = captionHeight(caption);

    let placed = null;
    for (let attempt = 0; attempt < 3 && !placed; attempt += 1) {
      const imgTop = y == null ? TOP : y + 5;
      let w = baseW;
      let h = baseH;
      const over = imgTop + h + 2 + textH - BOTTOM;
      if (over > 0) {
        const fresh = y == null;
        if (over < REDUCE && h - over > 15) {
          const scale = (h - over) / h;
          w *= scale;
          h -= over;
        } else if (!fresh) {
          newColumn();
          continue;
        } else {
          // Even an empty column is too short (very long caption): shrink as far as needed.
          const room = Math.max(20, BOTTOM - imgTop - 2 - textH);
          const scale = Math.min(1, room / h);
          w *= scale;
          h *= scale;
        }
      }
      placed = { x: COLS[col], y: imgTop, w, h, textY: imgTop + h + 2, url: block.url, caption };
    }
    if (!placed) continue;
    page.push(placed);
    pictures += 1;
    y = placed.textY + textH;
    const name = block.s.name || '';
    if (!firstPageOf.has(block.s.id)) firstPageOf.set(block.s.id, { name, page: FIRST_CATALOGUE_PAGE + pages.length });
  }
  if (page.length) pages.push(page);

  // Index: one line per name, in book order, with the page it starts on.
  const rows = [];
  let lastName = null;
  for (const entry of firstPageOf.values()) {
    if (entry.name === lastName) continue;
    lastName = entry.name;
    rows.push(entry);
  }
  const perPage = INDEX_ROWS * INDEX_COLS.length;
  const index = [];
  for (let i = 0; i < rows.length; i += perPage) {
    const slice = rows.slice(i, i + perPage);
    index.push(
      slice.map((row, k) => {
        const prev = k === 0 ? rows[i - 1] : slice[k - 1];
        return {
          ...row,
          x: INDEX_COLS[Math.floor(k / INDEX_ROWS)],
          y: INDEX_TOP + (k % INDEX_ROWS) * INDEX_ROW_H,
          rule: !!prev && prev.page !== row.page,
        };
      })
    );
  }

  return { catalogue: pages, index, skipped, pictures };
}
