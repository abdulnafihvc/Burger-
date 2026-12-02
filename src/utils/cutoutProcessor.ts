import {
  BURGER_LAYER_SHEETS,
  FLOATING_BURGER_IMAGES,
  HERO_PLATE_IMAGE,
  type IngredientSpriteId,
  type ShowcaseBurgerId,
} from '../data/shopData';

export interface ProcessedBurgerAssets {
  heroUrl: string;
  plateUrl: string;
  burgers: Partial<Record<ShowcaseBurgerId, string>>;
  layers: Partial<Record<IngredientSpriteId, string>>;
  dispose: () => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && 'requestAnimationFrame' in window) {
      window.requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Finds the darkest horizontal row near the vertical midpoint (36%..64%)
 * so dual-subject vertical sheets split cleanly with zero clipping.
 */
function findCleanHorizontalSplit(
  img: HTMLImageElement,
  workWidth: number,
): number {
  const scale = Math.min(1, workWidth / img.naturalWidth);
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const yStart = Math.floor(h * 0.36);
  const yEnd = Math.floor(h * 0.64);
  let bestY = Math.floor(h * 0.5);
  let bestScore = Infinity;

  for (let y = yStart; y <= yEnd; y++) {
    let rowSum = 0;
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x += 2) {
      const idx = rowOff + x * 4;
      const lum = Math.max(data[idx], data[idx + 1], data[idx + 2]);
      rowSum += lum;
    }
    const centerBias = Math.abs(y - h * 0.5) * 0.08;
    const score = rowSum + centerBias;
    if (score < bestScore) {
      bestScore = score;
      bestY = y;
    }
  }

  return Math.round(bestY / scale);
}

interface CutoutOptions {
  mode: 'flood' | 'global';
  maxWidth: number;
  edgeFadeX?: number;
  blackThreshold?: number;
  featherMax?: number;
}

async function extractTransparentCutout(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  options: CutoutOptions,
): Promise<string> {
  const scale = Math.min(1, options.maxWidth / sw);
  const w = Math.max(2, Math.round(sw * scale));
  const h = Math.max(2, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;

  const blackThr = options.blackThreshold ?? 22;
  const featherMax = options.featherMax ?? 46;

  if (options.mode === 'flood') {
    const bgMask = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const trySeed = (x: number, y: number) => {
      const p = y * w + x;
      if (bgMask[p]) return;
      const idx = p * 4;
      const maxC = Math.max(data[idx], data[idx + 1], data[idx + 2]);
      if (maxC <= blackThr) {
        bgMask[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < w; x++) {
      trySeed(x, 0);
      trySeed(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      trySeed(0, y);
      trySeed(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      const y = (p - x) / w;

      if (x > 0) trySeed(x - 1, y);
      if (x < w - 1) trySeed(x + 1, y);
      if (y > 0) trySeed(x, y - 1);
      if (y < h - 1) trySeed(x, y + 1);
    }

    for (let p = 0; p < total; p++) {
      if (bgMask[p] === 1) {
        data[p * 4 + 3] = 0;
      }
    }

    const fringe = new Uint8Array(total);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (
          bgMask[p] === 0 &&
          (bgMask[p - 1] || bgMask[p + 1] || bgMask[p - w] || bgMask[p + w])
        ) {
          fringe[p] = 1;
        }
      }
    }

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (
          fringe[p] === 1 ||
          (bgMask[p] === 0 &&
            (fringe[p - 1] || fringe[p + 1] || fringe[p - w] || fringe[p + w]))
        ) {
          const idx = p * 4;
          const maxC = Math.max(data[idx], data[idx + 1], data[idx + 2]);
          if (maxC < featherMax) {
            const a = smoothstep(blackThr * 0.65, featherMax, maxC);
            data[idx + 3] = Math.round(data[idx + 3] * a);
          }
        }
      }
    }
  } else {
    for (let p = 0; p < total; p++) {
      const idx = p * 4;
      const maxC = Math.max(data[idx], data[idx + 1], data[idx + 2]);
      if (maxC <= blackThr) {
        data[idx + 3] = 0;
      } else if (maxC < featherMax) {
        const a = smoothstep(blackThr, featherMax, maxC);
        data[idx + 3] = Math.round(255 * a);
      }
    }
  }

  if (options.edgeFadeX && options.edgeFadeX > 0) {
    const fadePx = Math.max(4, Math.round(w * options.edgeFadeX));
    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      for (let x = 0; x < fadePx; x++) {
        const factor = smoothstep(0, fadePx, x);
        const lIdx = (rowOff + x) * 4 + 3;
        const rIdx = (rowOff + (w - 1 - x)) * 4 + 3;
        data[lIdx] = Math.round(data[lIdx] * factor);
        data[rIdx] = Math.round(data[rIdx] * factor);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Auto-trim transparent borders so every item & ingredient centers accurately
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  let outCanvas = canvas;
  if (maxX > minX && maxY > minY) {
    const pad = 6;
    const cx = Math.max(0, minX - pad);
    const cy = Math.max(0, minY - pad);
    const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
    const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

    outCanvas = document.createElement('canvas');
    outCanvas.width = cw;
    outCanvas.height = ch;
    const outCtx = outCanvas.getContext('2d')!;
    outCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    outCanvas.toBlob(resolve, 'image/png'),
  );
  if (blob) {
    return URL.createObjectURL(blob);
  }
  return outCanvas.toDataURL('image/png');
}

/**
 * Progressively processes studio photographs into transparent PNG cutouts:
 * - Phase 1 (Immediate): Hero burger & stoneware plate so Act I is crisp right away.
 * - Phase 2 (Yielded): Remaining 5 carousel items so scrolling stays 60fps.
 * - Phase 3 (Yielded): All 15 exploded ingredient layers for Act III.
 */
export async function buildTransparentBurgerAssets(
  onProgress?: (partial: ProcessedBurgerAssets) => void,
  isCancelled?: () => boolean,
): Promise<ProcessedBurgerAssets> {
  const createdUrls: string[] = [];
  const track = (url: string) => {
    createdUrls.push(url);
    return url;
  };

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    createdUrls.forEach((url) => {
      if (url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    });
  };

  const burgers: Partial<Record<ShowcaseBurgerId, string>> = {};
  const layers: Partial<Record<IngredientSpriteId, string>> = {};

  const emitSnapshot = (heroUrl: string, plateUrl: string): ProcessedBurgerAssets => {
    const snapshot: ProcessedBurgerAssets = {
      heroUrl,
      plateUrl,
      burgers: { ...burgers },
      layers: { ...layers },
      dispose,
    };
    onProgress?.(snapshot);
    return snapshot;
  };

  // Phase 1: Hero burger + stoneware plate first for immediate above-the-fold crispness
  const [classicImg, plateImg] = await Promise.all([
    loadImage(FLOATING_BURGER_IMAGES['ember-classic']),
    loadImage(HERO_PLATE_IMAGE),
  ]);
  if (isCancelled?.()) {
    dispose();
    return emitSnapshot('', '');
  }

  const classicUrl = track(
    await extractTransparentCutout(
      classicImg,
      0,
      0,
      classicImg.naturalWidth,
      classicImg.naturalHeight,
      { mode: 'flood', maxWidth: 920, blackThreshold: 20, featherMax: 44 },
    ),
  );
  await yieldToBrowser();

  const plateUrl = track(
    await extractTransparentCutout(
      plateImg,
      0,
      0,
      plateImg.naturalWidth,
      plateImg.naturalHeight,
      { mode: 'flood', maxWidth: 980, blackThreshold: 12, featherMax: 26 },
    ),
  );

  burgers['ember-classic'] = classicUrl;
  if (isCancelled?.()) {
    dispose();
    return emitSnapshot(classicUrl, plateUrl);
  }
  emitSnapshot(classicUrl, plateUrl);

  // Phase 2: Remaining 5 floating showcase items (yield between each to prevent frame drops)
  const carouselSpecs: Array<{
    id: ShowcaseBurgerId;
    options: CutoutOptions;
  }> = [
    {
      id: 'truffle-smoke',
      options: { mode: 'flood', maxWidth: 780, blackThreshold: 20, featherMax: 44 },
    },
    {
      id: 'inferno-crunch',
      options: { mode: 'flood', maxWidth: 780, blackThreshold: 20, featherMax: 44 },
    },
    {
      id: 'maple-oak-bacon',
      options: { mode: 'flood', maxWidth: 780, blackThreshold: 20, featherMax: 44 },
    },
    {
      id: 'ember-hand-cut-fries',
      options: { mode: 'flood', maxWidth: 780, blackThreshold: 14, featherMax: 28 },
    },
    {
      id: 'toasted-marshmallow-shake',
      options: { mode: 'flood', maxWidth: 780, blackThreshold: 14, featherMax: 30 },
    },
  ];

  const carouselImgs = await Promise.all(
    carouselSpecs.map((spec) => loadImage(FLOATING_BURGER_IMAGES[spec.id])),
  );

  for (let i = 0; i < carouselSpecs.length; i++) {
    if (isCancelled?.()) {
      dispose();
      return emitSnapshot(classicUrl, plateUrl);
    }
    await yieldToBrowser();
    const img = carouselImgs[i];
    const spec = carouselSpecs[i];
    burgers[spec.id] = track(
      await extractTransparentCutout(
        img,
        0,
        0,
        img.naturalWidth,
        img.naturalHeight,
        spec.options,
      ),
    );
  }
  emitSnapshot(classicUrl, plateUrl);

  // Phase 3: Exploded ingredient layers (yield between sheets for smooth 60fps interaction)
  const [
    sesameImg,
    bunsImg,
    greensTomImg,
    cheesePattyImg,
    onionsSauceImg,
    baconPicklesImg,
    mushroomsJalapenosImg,
    gruyereAioliImg,
  ] = await Promise.all([
    loadImage(BURGER_LAYER_SHEETS.sesame),
    loadImage(BURGER_LAYER_SHEETS.buns),
    loadImage(BURGER_LAYER_SHEETS.greensTomato),
    loadImage(BURGER_LAYER_SHEETS.cheesePatty),
    loadImage(BURGER_LAYER_SHEETS.onionsSauce),
    loadImage(BURGER_LAYER_SHEETS.baconPickles),
    loadImage(BURGER_LAYER_SHEETS.mushroomsJalapenos),
    loadImage(BURGER_LAYER_SHEETS.gruyereTruffleAioli),
  ]);

  const processLayer = async (
    id: IngredientSpriteId,
    img: HTMLImageElement,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    options: CutoutOptions,
  ) => {
    if (isCancelled?.()) return;
    await yieldToBrowser();
    layers[id] = track(
      await extractTransparentCutout(img, sx, sy, sw, sh, options),
    );
  };

  await processLayer(
    'sesame',
    sesameImg,
    0,
    0,
    sesameImg.naturalWidth,
    sesameImg.naturalHeight,
    {
      mode: 'global',
      maxWidth: 780,
      blackThreshold: 14,
      featherMax: 30,
      edgeFadeX: 0.08,
    },
  );

  const bunsSplit = findCleanHorizontalSplit(bunsImg, 256);
  await processLayer('topBun', bunsImg, 0, 0, bunsImg.naturalWidth, bunsSplit, {
    mode: 'flood',
    maxWidth: 740,
    blackThreshold: 22,
    featherMax: 44,
  });
  await processLayer(
    'bottomBun',
    bunsImg,
    0,
    bunsSplit,
    bunsImg.naturalWidth,
    bunsImg.naturalHeight - bunsSplit,
    { mode: 'flood', maxWidth: 740, blackThreshold: 22, featherMax: 44 },
  );

  const greensSplit = findCleanHorizontalSplit(greensTomImg, 256);
  await processLayer(
    'lettuce',
    greensTomImg,
    0,
    0,
    greensTomImg.naturalWidth,
    greensSplit,
    { mode: 'flood', maxWidth: 740, blackThreshold: 22, featherMax: 46 },
  );
  await processLayer(
    'tomato',
    greensTomImg,
    0,
    greensSplit,
    greensTomImg.naturalWidth,
    greensTomImg.naturalHeight - greensSplit,
    { mode: 'flood', maxWidth: 740, blackThreshold: 22, featherMax: 44 },
  );

  const cheeseSplit = findCleanHorizontalSplit(cheesePattyImg, 256);
  await processLayer(
    'cheese',
    cheesePattyImg,
    0,
    0,
    cheesePattyImg.naturalWidth,
    cheeseSplit,
    { mode: 'flood', maxWidth: 740, blackThreshold: 22, featherMax: 44 },
  );
  await processLayer(
    'patty',
    cheesePattyImg,
    0,
    cheeseSplit,
    cheesePattyImg.naturalWidth,
    cheesePattyImg.naturalHeight - cheeseSplit,
    { mode: 'flood', maxWidth: 760, blackThreshold: 18, featherMax: 40 },
  );

  const onionsSplit = findCleanHorizontalSplit(onionsSauceImg, 256);
  await processLayer(
    'onions',
    onionsSauceImg,
    0,
    0,
    onionsSauceImg.naturalWidth,
    onionsSplit,
    {
      mode: 'global',
      maxWidth: 740,
      blackThreshold: 18,
      featherMax: 38,
      edgeFadeX: 0.09,
    },
  );
  await processLayer(
    'sauce',
    onionsSauceImg,
    0,
    onionsSplit,
    onionsSauceImg.naturalWidth,
    onionsSauceImg.naturalHeight - onionsSplit,
    {
      mode: 'flood',
      maxWidth: 740,
      blackThreshold: 22,
      featherMax: 44,
      edgeFadeX: 0.05,
    },
  );

  const baconSplit = findCleanHorizontalSplit(baconPicklesImg, 256);
  await processLayer(
    'bacon',
    baconPicklesImg,
    0,
    0,
    baconPicklesImg.naturalWidth,
    baconSplit,
    { mode: 'flood', maxWidth: 740, blackThreshold: 20, featherMax: 42 },
  );
  await processLayer(
    'pickles',
    baconPicklesImg,
    0,
    baconSplit,
    baconPicklesImg.naturalWidth,
    baconPicklesImg.naturalHeight - baconSplit,
    { mode: 'flood', maxWidth: 740, blackThreshold: 22, featherMax: 44 },
  );

  const mushSplit = findCleanHorizontalSplit(mushroomsJalapenosImg, 256);
  await processLayer(
    'mushrooms',
    mushroomsJalapenosImg,
    0,
    0,
    mushroomsJalapenosImg.naturalWidth,
    mushSplit,
    { mode: 'global', maxWidth: 740, blackThreshold: 14, featherMax: 32 },
  );
  await processLayer(
    'jalapenos',
    mushroomsJalapenosImg,
    0,
    mushSplit,
    mushroomsJalapenosImg.naturalWidth,
    mushroomsJalapenosImg.naturalHeight - mushSplit,
    { mode: 'global', maxWidth: 740, blackThreshold: 16, featherMax: 34 },
  );

  const gruyereSplit = findCleanHorizontalSplit(gruyereAioliImg, 256);
  await processLayer(
    'gruyere',
    gruyereAioliImg,
    0,
    0,
    gruyereAioliImg.naturalWidth,
    gruyereSplit,
    { mode: 'flood', maxWidth: 740, blackThreshold: 20, featherMax: 42 },
  );
  await processLayer(
    'truffleAioli',
    gruyereAioliImg,
    0,
    gruyereSplit,
    gruyereAioliImg.naturalWidth,
    gruyereAioliImg.naturalHeight - gruyereSplit,
    { mode: 'flood', maxWidth: 740, blackThreshold: 20, featherMax: 42 },
  );

  if (isCancelled?.()) {
    dispose();
  }

  return emitSnapshot(classicUrl, plateUrl);
}
