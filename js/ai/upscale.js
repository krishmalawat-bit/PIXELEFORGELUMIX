/**
 * Photo Upscaler HD (2x / 4x)
 * - Browser engine: Separable Lanczos-3 resampling + adaptive Unsharp Mask
 * - Optional API hook in config.js with mandatory consent confirmation popup:
 *   "Photo process hone ke liye server pe bheji jayegi"
 */
import { CONFIG } from '../config.js';
import { applySharpen } from '../filters.js';

function lanczosKernel(x, a = 3) {
  if (x === 0) return 1;
  if (Math.abs(x) >= a) return 0;
  const px = Math.PI * x;
  return (a * Math.sin(px) * Math.sin(px / a)) / (px * px);
}

/**
 * Separable Lanczos-3 upscaling in browser
 */
export function lanczosUpscale(srcCanvas, scale = 2, onProgress = () => {}) {
  const maxDim = 3600; // cap to prevent browser tab OOM on huge photos
  let targetW = Math.round(srcCanvas.width * scale);
  let targetH = Math.round(srcCanvas.height * scale);
  if (Math.max(targetW, targetH) > maxDim) {
    const clamp = maxDim / Math.max(targetW, targetH);
    targetW = Math.round(targetW * clamp);
    targetH = Math.round(targetH * clamp);
  }

  onProgress(20, `Upscaling ${scale}x with Lanczos-3 kernel...`);

  const sw = srcCanvas.width;
  const sh = srcCanvas.height;
  const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  const srcData = sCtx.getImageData(0, 0, sw, sh).data;

  // Horizontal pass -> temp float buffer
  const horiz = new Float32Array(targetW * sh * 4);
  const ratioX = sw / targetW;
  const a = 3;

  for (let x = 0; x < targetW; x++) {
    const cx = (x + 0.5) * ratioX - 0.5;
    const xStart = Math.max(0, Math.floor(cx - a + 1));
    const xEnd = Math.min(sw - 1, Math.floor(cx + a));
    const weights = [];
    let wSum = 0;
    for (let sx = xStart; sx <= xEnd; sx++) {
      const w = lanczosKernel(cx - sx, a);
      weights.push([sx, w]);
      wSum += w;
    }

    for (let y = 0; y < sh; y++) {
      let r = 0, g = 0, b = 0, al = 0;
      for (let k = 0; k < weights.length; k++) {
        const [sx, w] = weights[k];
        const si = (y * sw + sx) * 4;
        r += srcData[si] * w;
        g += srcData[si + 1] * w;
        b += srcData[si + 2] * w;
        al += srcData[si + 3] * w;
      }
      const hi = (y * targetW + x) * 4;
      horiz[hi] = r / wSum;
      horiz[hi + 1] = g / wSum;
      horiz[hi + 2] = b / wSum;
      horiz[hi + 3] = al / wSum;
    }
  }

  onProgress(65, 'Running vertical Lanczos pass & edge reconstruction...');

  const out = document.createElement('canvas');
  out.width = targetW;
  out.height = targetH;
  const oCtx = out.getContext('2d', { willReadFrequently: true });
  const outImg = oCtx.createImageData(targetW, targetH);
  const outData = outImg.data;
  const ratioY = sh / targetH;

  for (let y = 0; y < targetH; y++) {
    const cy = (y + 0.5) * ratioY - 0.5;
    const yStart = Math.max(0, Math.floor(cy - a + 1));
    const yEnd = Math.min(sh - 1, Math.floor(cy + a));
    const weights = [];
    let wSum = 0;
    for (let sy = yStart; sy <= yEnd; sy++) {
      const w = lanczosKernel(cy - sy, a);
      weights.push([sy, w]);
      wSum += w;
    }

    for (let x = 0; x < targetW; x++) {
      let r = 0, g = 0, b = 0, al = 0;
      for (let k = 0; k < weights.length; k++) {
        const [sy, w] = weights[k];
        const hi = (sy * targetW + x) * 4;
        r += horiz[hi] * w;
        g += horiz[hi + 1] * w;
        b += horiz[hi + 2] * w;
        al += horiz[hi + 3] * w;
      }
      const oi = (y * targetW + x) * 4;
      outData[oi] = Math.max(0, Math.min(255, r / wSum));
      outData[oi + 1] = Math.max(0, Math.min(255, g / wSum));
      outData[oi + 2] = Math.max(0, Math.min(255, b / wSum));
      outData[oi + 3] = Math.max(0, Math.min(255, al / wSum));
    }
  }

  onProgress(88, 'Applying adaptive HD unsharp mask...');
  applySharpen(outImg, scale >= 4 ? 42 : 30);
  oCtx.putImageData(outImg, 0, 0);
  onProgress(100, `Upscaled to ${targetW}×${targetH}px`);
  return out;
}

/**
 * Shows mandatory consent popup when optional upscale API is enabled in config.js.
 */
export function askServerUpscaleConsent() {
  return new Promise(resolve => {
    const modalRoot = document.getElementById('pf-modal-root');
    if (!modalRoot) {
      resolve(window.confirm(CONFIG.upscaleApi.consentMessage));
      return;
    }
    modalRoot.innerHTML = `
      <div class="pf-modal-card" role="dialog" aria-modal="true" aria-label="Server Processing Consent">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">
          <iconify-icon icon="solar:shield-warning-bold-duotone" style="font-size:1.6rem;color:var(--gold);"></iconify-icon>
          <h3 style="margin:0;font-family:var(--font-heading);font-size:1rem;">Server Consent Required</h3>
        </div>
        <p style="font-size:0.92rem;color:var(--text-primary);line-height:1.5;margin-bottom:18px;">
          ${CONFIG.upscaleApi.consentMessage}
        </p>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button id="cons-local" class="pf-btn" type="button">Use Browser Local Instead</button>
          <button id="cons-allow" class="pf-btn pf-btn-primary" type="button">Allow &amp; Continue</button>
        </div>
      </div>
    `;
    modalRoot.hidden = false;
    const close = val => {
      modalRoot.hidden = true;
      modalRoot.innerHTML = '';
      resolve(val);
    };
    modalRoot.querySelector('#cons-local').addEventListener('click', () => close(false));
    modalRoot.querySelector('#cons-allow').addEventListener('click', () => close(true));
  });
}

export async function upscalePhoto(srcCanvas, scale = 2, onProgress = () => {}) {
  if (CONFIG.upscaleApi.enabled && CONFIG.upscaleApi.endpoint) {
    const agreed = await askServerUpscaleConsent();
    if (agreed) {
      try {
        onProgress(30, 'Sending photo to configured upscale endpoint...');
        const blob = await new Promise(res => srcCanvas.toBlob(res, 'image/png'));
        const form = new FormData();
        form.append('image', blob);
        form.append('scale', String(scale));
        const headers = CONFIG.upscaleApi.apiKey ? { Authorization: `Bearer ${CONFIG.upscaleApi.apiKey}` } : {};
        const resp = await fetch(CONFIG.upscaleApi.endpoint, { method: 'POST', headers, body: form });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const outBlob = await resp.blob();
        const url = URL.createObjectURL(outBlob);
        const img = new Image();
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
        URL.revokeObjectURL(url);
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        onProgress(100, 'Upscaled via API');
        return { canvas: c, usedApi: true };
      } catch (err) {
        onProgress(40, `API upscale failed (${err.message}), running browser Lanczos fallback...`);
      }
    }
  }

  const canvas = lanczosUpscale(srcCanvas, scale, onProgress);
  return { canvas, usedApi: false };
}
