/**
 * PixelForge Render Pipeline, Resize, Binary-Search Compression & Export Helpers
 */
import { applyAdjustmentsAndFilter } from './filters.js';
import { applyProAdjustmentsAndGrading, applyCinematicFx } from './grading.js';
import { showToast, store } from './store.js';

/**
 * Renders the full editor state:
 * 1. Crop / Rotate / Flip
 * 2. Pro 17-slider Adjustments + Max-Level Color Grading (Wheels, HSL, Curves, Split Tone)
 * 3. Filter Preset (with intensity + sharpness)
 * 4. Cinematic FX (Chromatic Aberration, Halation, Bloom, Light Leaks, Anamorphic Bars)
 * 5. Text / Stickers / Watermark Overlays
 */
export function renderEditorPipeline(editorState, options = {}) {
  const { maxEdge = null, includeOverlays = true, includeEdits = true } = options;
  const src = editorState.sourceCanvas;
  if (!src) return null;

  const ct = editorState.cropTransform || {};
  const cropRect = ct.cropRect || { x: 0, y: 0, w: 1, h: 1 };

  const sx = Math.round(cropRect.x * src.width);
  const sy = Math.round(cropRect.y * src.height);
  const sw = Math.max(1, Math.round(cropRect.w * src.width));
  const sh = Math.max(1, Math.round(cropRect.h * src.height));

  const rot = ((ct.rotate || 0) % 360 + 360) % 360;
  const swapped = rot === 90 || rot === 270;
  let outW = swapped ? sh : sw;
  let outH = swapped ? sw : sh;

  if (maxEdge && Math.max(outW, outH) > maxEdge) {
    const scale = maxEdge / Math.max(outW, outH);
    outW = Math.max(1, Math.round(outW * scale));
    outH = Math.max(1, Math.round(outH * scale));
  }

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d', { willReadFrequently: true });

  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.scale(ct.flipH ? -1 : 1, ct.flipV ? -1 : 1);
  const drawW = swapped ? outH : outW;
  const drawH = swapped ? outW : outH;
  ctx.drawImage(src, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  if (includeEdits) {
    applyProAdjustmentsAndGrading(out, editorState.adjustments, editorState.grading);
    // Apply filter + sharpness pass (basic exposure/bright/sat/warmth already handled above)
    applyAdjustmentsAndFilter(out, { sharpness: editorState.adjustments?.sharpness || 0 }, editorState.activeFilter);
    applyCinematicFx(out, editorState.cinematicFx);
  }

  if (includeOverlays && editorState.overlays && editorState.overlays.length) {
    drawOverlays(ctx, outW, outH, editorState.overlays);
  }

  return out;
}

export function drawOverlays(ctx, width, height, overlays) {
  overlays.forEach(item => {
    ctx.save();
    const px = item.x * width;
    const py = item.y * height;
    ctx.translate(px, py);
    if (item.rotation) ctx.rotate((item.rotation * Math.PI) / 180);
    ctx.globalAlpha = item.opacity != null ? item.opacity : 1;

    if (item.type === 'text' || item.type === 'watermark-text') {
      const fontSize = Math.max(10, Math.round((item.fontSize || 0.06) * height));
      ctx.font = `${item.italic ? 'italic ' : ''}${item.bold ? '800' : '600'} ${fontSize}px ${item.fontFamily || 'Plus Jakarta Sans, sans-serif'}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (item.shadow) {
        ctx.shadowColor = item.shadowColor || 'rgba(0,0,0,0.75)';
        ctx.shadowBlur = Math.max(4, fontSize * 0.22);
        ctx.shadowOffsetY = Math.max(2, fontSize * 0.06);
      }
      ctx.fillStyle = item.color || '#F9E2AF';
      ctx.fillText(item.text || 'PixelForge', 0, 0);
    } else if (item.type === 'sticker') {
      const size = Math.max(16, Math.round((item.size || 0.12) * Math.min(width, height)));
      if (item.kind === 'emoji') {
        ctx.font = `${size}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.symbol || '✨', 0, 0);
      } else {
        drawVectorShape(ctx, item.symbol || 'star', size, item.color || '#D4AF37');
      }
    } else if (item.type === 'watermark-logo' && item.imageCanvas) {
      const w = (item.size || 0.18) * width;
      const ratio = item.imageCanvas.height / Math.max(1, item.imageCanvas.width);
      const h = w * ratio;
      ctx.drawImage(item.imageCanvas, -w / 2, -h / 2, w, h);
    }
    ctx.restore();
  });
}

function drawVectorShape(ctx, shape, size, color) {
  const r = size * 0.45;
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = Math.max(2, size * 0.04);

  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === 'heart') {
    ctx.beginPath();
    const s = r * 0.9;
    ctx.moveTo(0, s * 0.8);
    ctx.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 0.7, -s * 1.1, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 0.7, -s * 1.1, s * 1.4, -s * 0.1, 0, s * 0.8);
    ctx.fill();
  } else if (shape === 'badge') {
    ctx.beginPath();
    ctx.roundRect(-r * 1.1, -r * 0.65, r * 2.2, r * 1.3, r * 0.35);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.46;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
}

export function resizeCanvas(srcCanvas, targetW, targetH) {
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(targetW));
  out.height = Math.max(1, Math.round(targetH));
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(srcCanvas, 0, 0, out.width, out.height);
  return out;
}

export function canvasToBlob(canvas, mimeType = 'image/jpeg', quality = 0.92) {
  return new Promise(resolve => {
    canvas.toBlob(blob => resolve(blob), mimeType, quality);
  });
}

export async function compressToTargetSize(srcCanvas, mimeType = 'image/jpeg', targetBytes = 50 * 1024, onProgress = null) {
  if (mimeType === 'image/png') {
    let scale = 1;
    let working = srcCanvas;
    let blob = await canvasToBlob(working, 'image/png');
    while (blob.size > targetBytes && scale > 0.15) {
      scale *= Math.max(0.55, Math.sqrt(targetBytes / blob.size) * 0.92);
      working = resizeCanvas(srcCanvas, srcCanvas.width * scale, srcCanvas.height * scale);
      blob = await canvasToBlob(working, 'image/png');
    }
    return { blob, sizeBytes: blob.size, quality: 1, width: working.width, height: working.height };
  }

  let working = srcCanvas;
  for (let pass = 0; pass < 4; pass++) {
    let low = 0.08;
    let high = 0.98;
    let bestBlob = await canvasToBlob(working, mimeType, low);
    let bestQ = low;

    if (bestBlob.size <= targetBytes) {
      for (let step = 0; step < 9; step++) {
        const mid = (low + high) / 2;
        const probe = await canvasToBlob(working, mimeType, mid);
        if (onProgress) onProgress((step + 1) / 9);
        if (probe.size <= targetBytes) {
          bestBlob = probe;
          bestQ = mid;
          low = mid;
        } else {
          high = mid;
        }
      }
      return {
        blob: bestBlob,
        sizeBytes: bestBlob.size,
        quality: bestQ,
        width: working.width,
        height: working.height
      };
    }

    const ratio = Math.max(0.45, Math.sqrt(targetBytes / bestBlob.size) * 0.9);
    working = resizeCanvas(working, Math.max(32, working.width * ratio), Math.max(32, working.height * ratio));
  }

  const finalBlob = await canvasToBlob(working, mimeType, 0.1);
  return {
    blob: finalBlob,
    sizeBytes: finalBlob.size,
    quality: 0.1,
    width: working.width,
    height: working.height
  };
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function openExportModal(canvas, rawName = 'pixelforge-export') {
  const modalRoot = document.getElementById('pf-modal-root');
  if (!modalRoot || !canvas) return;
  const baseName = rawName.replace(/\.[^.]+$/, '') || 'pixelforge-export';

  let format = store.state.studioOptions?.defaultFormat || 'image/jpeg';
  let quality = 0.92;

  modalRoot.innerHTML = `
    <div class="pf-modal-card" role="dialog" aria-modal="true" aria-label="Export Image">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h3 style="margin:0;font-family:var(--font-heading);letter-spacing:0.08em;text-transform:uppercase;">Export Photo</h3>
        <button id="exp-close" class="icon-pill-btn" type="button" aria-label="Close"><iconify-icon icon="solar:close-circle-bold"></iconify-icon></button>
      </div>
      <div style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:14px;">
        Resolution: <strong style="color:var(--soft-gold)">${canvas.width} × ${canvas.height}px</strong>
      </div>
      <div class="segmented-group" id="exp-fmt-group" style="margin-bottom:14px;">
        <div class="seg-indicator"></div>
        <button class="seg-btn ${format === 'image/jpeg' ? 'is-active' : ''}" data-fmt="image/jpeg" type="button">JPG</button>
        <button class="seg-btn ${format === 'image/png' ? 'is-active' : ''}" data-fmt="image/png" type="button">PNG</button>
        <button class="seg-btn ${format === 'image/webp' ? 'is-active' : ''}" data-fmt="image/webp" type="button">WebP</button>
      </div>
      <div class="slider-field" id="exp-qual-wrap" style="margin-bottom:16px;">
        <div class="slider-header"><span>Quality</span><span class="slider-val" id="exp-qual-val">92%</span></div>
        <input id="exp-qual-range" class="pf-range" type="range" min="10" max="100" value="92" />
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;font-size:0.84rem;">
        <span style="color:var(--text-secondary);">Estimated File Size:</span>
        <strong id="exp-size-readout" style="color:var(--gold);">Calculating...</strong>
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button id="exp-cancel" class="pf-btn" type="button">Cancel</button>
        <button id="exp-download" class="pf-btn pf-btn-primary" type="button">
          <iconify-icon icon="solar:download-minimalistic-bold-duotone"></iconify-icon>
          <span>Download</span>
        </button>
      </div>
    </div>
  `;
  modalRoot.hidden = false;

  const qualInput = modalRoot.querySelector('#exp-qual-range');
  const qualVal = modalRoot.querySelector('#exp-qual-val');
  const qualWrap = modalRoot.querySelector('#exp-qual-wrap');
  const sizeOut = modalRoot.querySelector('#exp-size-readout');
  const fmtGroup = modalRoot.querySelector('#exp-fmt-group');

  let currentBlob = null;

  const updateIndicator = () => {
    const ind = fmtGroup.querySelector('.seg-indicator');
    const act = fmtGroup.querySelector('.seg-btn.is-active');
    if (ind && act) {
      ind.style.width = `${act.offsetWidth}px`;
      ind.style.height = `${act.offsetHeight}px`;
      ind.style.transform = `translate3d(${act.offsetLeft - 4}px, ${act.offsetTop - 4}px, 0)`;
    }
  };

  const refreshSize = async () => {
    qualWrap.style.opacity = format === 'image/png' ? '0.45' : '1';
    qualInput.disabled = format === 'image/png';
    const pct = ((quality * 100 - 10) / 90) * 100;
    qualInput.style.setProperty('--slider-pct', `${pct}%`);
    currentBlob = await canvasToBlob(canvas, format, quality);
    sizeOut.textContent = currentBlob ? formatBytes(currentBlob.size) : '—';
  };

  fmtGroup.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      fmtGroup.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      format = btn.dataset.fmt;
      updateIndicator();
      refreshSize();
    });
  });

  qualInput.addEventListener('input', () => {
    quality = Number(qualInput.value) / 100;
    qualVal.textContent = `${qualInput.value}%`;
    refreshSize();
  });

  const close = () => { modalRoot.hidden = true; modalRoot.innerHTML = ''; };
  modalRoot.querySelector('#exp-close').addEventListener('click', close);
  modalRoot.querySelector('#exp-cancel').addEventListener('click', close);
  modalRoot.addEventListener('click', e => { if (e.target === modalRoot) close(); });

  modalRoot.querySelector('#exp-download').addEventListener('click', async () => {
    const blob = currentBlob || await canvasToBlob(canvas, format, quality);
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
    downloadBlob(blob, `${baseName}.${ext}`);
    showToast(`Exported ${baseName}.${ext} (${formatBytes(blob.size)})`);
    close();
  });

  requestAnimationFrame(() => {
    updateIndicator();
    refreshSize();
  });
}
