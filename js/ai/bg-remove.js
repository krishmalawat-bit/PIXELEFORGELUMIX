/**
 * Browser Background Removal
 * Attempts browser neural segmentation model when reachable, with live progress bar
 * and a fast edge-aware border-saliency + alpha-feathering local fallback.
 */
import { CONFIG } from '../config.js';

let cachedSegmenter = null;

async function tryNeuralSegmenter(canvas, onProgress) {
  if (cachedSegmenter) return cachedSegmenter(canvas);

  onProgress(12, 'Checking browser AI segmentation model...');
  // Race dynamic import with short timeout so offline/slow CDN environments fall back swiftly
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1600);

  try {
    const mod = await Promise.race([
      import(CONFIG.cdn.transformers),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Model CDN timeout')), 1600))
    ]);
    clearTimeout(timer);
    if (!mod || !mod.pipeline) throw new Error('Transformers pipeline unavailable');

    onProgress(35, 'Downloading browser segmentation weights...');
    const pipe = await Promise.race([
      mod.pipeline('image-segmentation', 'Xenova/segformer-b0-finetuned-ade-512-512', {
        progress_callback: info => {
          if (info && typeof info.progress === 'number') {
            onProgress(35 + Math.round(info.progress * 0.5), `Loading model (${Math.round(info.progress)}%)...`);
          }
        }
      }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Model weight timeout')), 4500))
    ]);
    cachedSegmenter = async inputCanvas => {
      const url = inputCanvas.toDataURL('image/png');
      return pipe(url);
    };
    return cachedSegmenter(canvas);
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

/**
 * Local edge-aware foreground segmentation fallback:
 * Samples border perimeter colors, computes RGB + Lab-like perceptual distance + center spatial prior,
 * and applies smooth alpha feathering.
 */
function localSaliencyCutout(srcCanvas, onProgress) {
  onProgress(55, 'Running local edge-aware subject extraction...');
  const w = srcCanvas.width;
  const h = srcCanvas.height;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(srcCanvas, 0, 0);

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  // Sample border ring colors
  const borderSamples = [];
  const stepX = Math.max(1, Math.floor(w / 24));
  const stepY = Math.max(1, Math.floor(h / 24));
  for (let x = 0; x < w; x += stepX) {
    for (const y of [2, Math.max(0, h - 3)]) {
      const i = (y * w + x) * 4;
      borderSamples.push([d[i], d[i + 1], d[i + 2]]);
    }
  }
  for (let y = 0; y < h; y += stepY) {
    for (const x of [2, Math.max(0, w - 3)]) {
      const i = (y * w + x) * 4;
      borderSamples.push([d[i], d[i + 1], d[i + 2]]);
    }
  }

  const alphaMap = new Float32Array(w * h);
  const cx = w * 0.5;
  const cy = h * 0.48;
  const maxDist = Math.hypot(cx, cy);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const pIdx = y * w + x;
      const i = pIdx * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2];

      // Minimum distance to sampled border backdrop colors
      let minColorDist = 9999;
      for (let s = 0; s < borderSamples.length; s++) {
        const sr = borderSamples[s][0];
        const sg = borderSamples[s][1];
        const sb = borderSamples[s][2];
        const dist = Math.abs(r - sr) * 0.34 + Math.abs(g - sg) * 0.44 + Math.abs(b - sb) * 0.22;
        if (dist < minColorDist) minColorDist = dist;
      }

      // Spatial center prior (subjects are typically centered)
      const radial = Math.hypot(x - cx, (y - cy) * 0.85) / maxDist;
      const centerBonus = Math.max(0, 1 - radial * 1.12) * 28;
      const score = minColorDist + centerBonus;

      // Soft threshold mapping
      let a = (score - 24) / 26;
      if (radial > 0.82 && minColorDist < 34) a = 0;
      alphaMap[pIdx] = Math.max(0, Math.min(1, a));
    }
  }

  onProgress(85, 'Feathering edges...');

  // 3x3 alpha smoothing pass for clean anti-aliased edges
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const pIdx = y * w + x;
      const avg = (
        alphaMap[pIdx] * 2 +
        alphaMap[pIdx - 1] +
        alphaMap[pIdx + 1] +
        alphaMap[pIdx - w] +
        alphaMap[pIdx + w]
      ) / 6;
      d[pIdx * 4 + 3] = Math.round(avg * 255);
    }
  }

  ctx.putImageData(img, 0, 0);
  onProgress(100, 'Background removed (Local AI Fallback)');
  return out;
}

export async function removeBackground(srcCanvas, onProgress = () => {}) {
  try {
    const segments = await tryNeuralSegmenter(srcCanvas, onProgress);
    if (Array.isArray(segments) && segments.length) {
      onProgress(90, 'Compositing neural foreground mask...');
      // Look for person/foreground masks, else fallback to local cutout
      const fg = segments.find(s => /person|animal|bottle|car|food|plant/i.test(s.label));
      if (fg && fg.mask) {
        const out = document.createElement('canvas');
        out.width = srcCanvas.width;
        out.height = srcCanvas.height;
        const ctx = out.getContext('2d');
        ctx.drawImage(srcCanvas, 0, 0);
        // If mask is canvas/image compatible, apply destination-in
        if (fg.mask.toCanvas) {
          const mCanvas = fg.mask.toCanvas();
          ctx.globalCompositeOperation = 'destination-in';
          ctx.drawImage(mCanvas, 0, 0, out.width, out.height);
          ctx.globalCompositeOperation = 'source-over';
          onProgress(100, 'Background removed via Browser Neural Model');
          return { canvas: out, usedFallback: false, message: 'Browser neural segmentation applied.' };
        }
      }
    }
  } catch (err) {
    // Graceful fallback
    onProgress(40, `Neural model unavailable (${err.message || 'offline'}), switching to local engine...`);
  }

  const canvas = localSaliencyCutout(srcCanvas, onProgress);
  return {
    canvas,
    usedFallback: true,
    message: 'Model CDN unavailable — completed with local edge-aware cutout fallback.'
  };
}

/**
 * Composites a transparent cutout canvas onto transparent, white, solid color, or gradient background.
 */
export function compositeBackground(cutoutCanvas, bgConfig) {
  const out = document.createElement('canvas');
  out.width = cutoutCanvas.width;
  out.height = cutoutCanvas.height;
  const ctx = out.getContext('2d');

  if (bgConfig.mode === 'white') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
  } else if (bgConfig.mode === 'color') {
    ctx.fillStyle = bgConfig.color || '#1b0d24';
    ctx.fillRect(0, 0, out.width, out.height);
  } else if (bgConfig.mode === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, out.width, out.height);
    g.addColorStop(0, bgConfig.grad1 || '#4A0E4E');
    g.addColorStop(0.55, '#7000FF');
    g.addColorStop(1, bgConfig.grad2 || '#D4AF37');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, out.width, out.height);
  }

  ctx.drawImage(cutoutCanvas, 0, 0);
  return out;
}
