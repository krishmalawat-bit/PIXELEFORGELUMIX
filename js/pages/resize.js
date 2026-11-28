/**
 * PixelForge Resize & Target-Size Compressor (#/resize)
 * - Resize by Width, Height, or Percentage (with Aspect Ratio Lock)
 * - Compress to Target File Size (e.g. under 50 KB) via binary search over quality
 * - Live final size, dimensions & quality readout + instant download
 */
import { store, fileToCanvas, showToast, syncRangeFill, updateSegmentedIndicator } from '../store.js';
import { renderEditorPipeline, resizeCanvas, compressToTargetSize, canvasToBlob, formatBytes, downloadBlob } from '../export.js';

let cleanupLocal = [];

export async function mount(root, { onCleanup }) {
  cleanupLocal = [];

  root.innerHTML = `
    <section class="workspace-page">
      <div class="mini-hero stagger-in">
        <div class="mini-hero-title-group">
          <div class="mini-hero-icon"><iconify-icon icon="solar:maximize-square-3-bold-duotone"></iconify-icon></div>
          <div>
            <h1>Resize &amp; Target KB Compressor</h1>
            <p>Resize pixels or percentage and binary-search auto-compress to an exact KB target with live preview.</p>
          </div>
        </div>
        <div class="mini-hero-actions">
          <label class="pf-btn pf-btn-sm" style="cursor:pointer;">
            <iconify-icon icon="solar:upload-minimalistic-bold-duotone"></iconify-icon> Upload
            <input id="rs-file-input" type="file" accept="image/*" hidden />
          </label>
          <button id="rs-download-btn" class="pf-btn pf-btn-primary pf-btn-sm" type="button">
            <iconify-icon icon="solar:download-minimalistic-bold-duotone"></iconify-icon> Download Result
          </button>
        </div>
      </div>

      <div class="studio-grid">
        <div class="studio-stage stagger-in" style="gap:16px;">
          <canvas id="rs-preview-canvas" style="max-height:470px;border-radius:var(--radius-md);box-shadow:0 20px 50px -18px rgba(0,0,0,0.75);"></canvas>
          <div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:center;width:100%;">
            <div class="glass-card" style="padding:12px 18px;border-radius:14px;">
              <div style="font-size:0.72rem;color:var(--text-muted);">Original Size</div>
              <strong id="rs-orig-stats" style="font-size:0.92rem;">—</strong>
            </div>
            <div class="glass-card" style="padding:12px 18px;border-radius:14px;">
              <div style="font-size:0.72rem;color:var(--text-muted);">Final Compressed Size</div>
              <strong id="rs-final-stats" style="font-size:0.95rem;color:var(--gold);">Calculating...</strong>
            </div>
            <div class="glass-card" style="padding:12px 18px;border-radius:14px;">
              <div style="font-size:0.72rem;color:var(--text-muted);">Auto Quality</div>
              <strong id="rs-qual-stats" style="font-size:0.92rem;color:var(--soft-gold);">—</strong>
            </div>
          </div>
        </div>

        <aside class="studio-panel stagger-in">
          <h3 style="margin:0;font-family:var(--font-heading);font-size:0.9rem;letter-spacing:0.1em;text-transform:uppercase;">Dimensions</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="font-size:0.75rem;color:var(--text-secondary);">Width (px)</label>
              <input id="rs-width" class="pf-input" type="number" min="16" max="8000" />
            </div>
            <div>
              <label style="font-size:0.75rem;color:var(--text-secondary);">Height (px)</label>
              <input id="rs-height" class="pf-input" type="number" min="16" max="8000" />
            </div>
          </div>
          <label class="pf-switch">
            <input id="rs-lock" type="checkbox" checked />
            <span>Lock Aspect Ratio</span>
          </label>
          <div class="slider-field">
            <div class="slider-header"><span>Scale Percentage</span><span class="slider-val" id="rs-pct-val">100%</span></div>
            <input id="rs-pct" class="pf-range" type="range" min="10" max="200" value="100" />
          </div>

          <hr class="soft-divider" />

          <h3 style="margin:0;font-family:var(--font-heading);font-size:0.9rem;letter-spacing:0.1em;text-transform:uppercase;">Format &amp; Target Size</h3>
          <div class="segmented-group" id="rs-fmt-group">
            <div class="seg-indicator"></div>
            <button class="seg-btn is-active" data-fmt="image/jpeg" type="button">JPG</button>
            <button class="seg-btn" data-fmt="image/webp" type="button">WebP</button>
            <button class="seg-btn" data-fmt="image/png" type="button">PNG</button>
          </div>

          <label class="pf-switch">
            <input id="rs-target-enabled" type="checkbox" checked />
            <span>Compress to Target Size (Binary Search)</span>
          </label>

          <div class="chip-row">
            <button class="pf-chip rs-preset" data-kb="20" type="button">&lt; 20 KB</button>
            <button class="pf-chip rs-preset is-active" data-kb="50" type="button">&lt; 50 KB</button>
            <button class="pf-chip rs-preset" data-kb="100" type="button">&lt; 100 KB</button>
            <button class="pf-chip rs-preset" data-kb="250" type="button">&lt; 250 KB</button>
          </div>

          <div style="display:flex;align-items:center;gap:10px;">
            <label style="font-size:0.78rem;color:var(--text-secondary);white-space:nowrap;">Target (KB):</label>
            <input id="rs-target-kb" class="pf-input" type="number" min="5" max="10000" value="50" />
          </div>

          <div class="slider-field" id="rs-manual-qual-wrap" style="opacity:0.45;">
            <div class="slider-header"><span>Manual Quality</span><span class="slider-val" id="rs-manual-qual-val">90%</span></div>
            <input id="rs-manual-qual" class="pf-range" type="range" min="10" max="100" value="90" disabled />
          </div>
        </aside>
      </div>
    </section>
  `;

  const previewCanvas = root.querySelector('#rs-preview-canvas');
  const origStats = root.querySelector('#rs-orig-stats');
  const finalStats = root.querySelector('#rs-final-stats');
  const qualStats = root.querySelector('#rs-qual-stats');
  const wInput = root.querySelector('#rs-width');
  const hInput = root.querySelector('#rs-height');
  const lockEl = root.querySelector('#rs-lock');
  const pctEl = root.querySelector('#rs-pct');
  const pctVal = root.querySelector('#rs-pct-val');
  const fmtGroup = root.querySelector('#rs-fmt-group');
  const targetToggle = root.querySelector('#rs-target-enabled');
  const targetKbInput = root.querySelector('#rs-target-kb');
  const manualQualWrap = root.querySelector('#rs-manual-qual-wrap');
  const manualQualEl = root.querySelector('#rs-manual-qual');
  const manualQualVal = root.querySelector('#rs-manual-qual-val');

  let baseRendered = null;
  let format = 'image/jpeg';
  let resultBlob = null;
  let computeToken = 0;

  const initBase = async () => {
    baseRendered = renderEditorPipeline(store.state.editor, { includeEdits: true, includeOverlays: true });
    if (!baseRendered) return;
    wInput.value = baseRendered.width;
    hInput.value = baseRendered.height;
    pctEl.value = 100;
    pctVal.textContent = '100%';
    syncRangeFill(pctEl);
    syncRangeFill(manualQualEl);
    recompute();
    const origBlob = await canvasToBlob(baseRendered, 'image/png');
    if (origBlob) {
      origStats.textContent = `${baseRendered.width}×${baseRendered.height} • ${formatBytes(origBlob.size)}`;
    }
  };

  const recompute = async () => {
    if (!baseRendered) return;
    const myToken = ++computeToken;
    finalStats.textContent = 'Optimizing...';

    const targetW = Math.max(16, Math.min(8000, Number(wInput.value) || baseRendered.width));
    const targetH = Math.max(16, Math.min(8000, Number(hInput.value) || baseRendered.height));
    const resized = resizeCanvas(baseRendered, targetW, targetH);

    if (targetToggle.checked) {
      const targetBytes = Math.max(5, Number(targetKbInput.value) || 50) * 1024;
      const res = await compressToTargetSize(resized, format, targetBytes);
      if (myToken !== computeToken) return;
      resultBlob = res.blob;
      finalStats.textContent = `${res.width}×${res.height} • ${formatBytes(res.sizeBytes)}`;
      qualStats.textContent = format === 'image/png' ? 'Lossless PNG' : `${Math.round(res.quality * 100)}%`;

      // Render actual compressed bytes back to preview canvas so user sees exact output
      const img = new Image();
      const url = URL.createObjectURL(res.blob);
      img.onload = () => {
        URL.revokeObjectURL(url);
        if (myToken !== computeToken) return;
        previewCanvas.width = img.width;
        previewCanvas.height = img.height;
        previewCanvas.getContext('2d').drawImage(img, 0, 0);
      };
      img.src = url;
    } else {
      const q = Number(manualQualEl.value) / 100;
      const blob = await canvasToBlob(resized, format, q);
      if (myToken !== computeToken) return;
      resultBlob = blob;
      finalStats.textContent = `${resized.width}×${resized.height} • ${formatBytes(blob.size)}`;
      qualStats.textContent = format === 'image/png' ? 'Lossless PNG' : `${manualQualEl.value}%`;
      previewCanvas.width = resized.width;
      previewCanvas.height = resized.height;
      previewCanvas.getContext('2d').drawImage(resized, 0, 0);
    }
  };

  wInput.addEventListener('input', () => {
    if (!baseRendered) return;
    const w = Math.max(16, Number(wInput.value) || 16);
    if (lockEl.checked) {
      hInput.value = Math.max(16, Math.round(w * (baseRendered.height / baseRendered.width)));
    }
    const pct = Math.round((w / baseRendered.width) * 100);
    pctEl.value = Math.min(200, Math.max(10, pct));
    pctVal.textContent = `${pct}%`;
    syncRangeFill(pctEl);
    recompute();
  });

  hInput.addEventListener('input', () => {
    if (!baseRendered) return;
    const h = Math.max(16, Number(hInput.value) || 16);
    if (lockEl.checked) {
      wInput.value = Math.max(16, Math.round(h * (baseRendered.width / baseRendered.height)));
    }
    recompute();
  });

  pctEl.addEventListener('input', () => {
    if (!baseRendered) return;
    const pct = Number(pctEl.value);
    pctVal.textContent = `${pct}%`;
    syncRangeFill(pctEl);
    wInput.value = Math.max(16, Math.round(baseRendered.width * (pct / 100)));
    hInput.value = Math.max(16, Math.round(baseRendered.height * (pct / 100)));
    recompute();
  });

  fmtGroup.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      fmtGroup.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      format = btn.dataset.fmt;
      updateSegmentedIndicator(fmtGroup);
      recompute();
    });
  });

  targetToggle.addEventListener('change', () => {
    const auto = targetToggle.checked;
    manualQualEl.disabled = auto;
    manualQualWrap.style.opacity = auto ? '0.45' : '1';
    recompute();
  });

  root.querySelectorAll('.rs-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('.rs-preset').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      targetKbInput.value = btn.dataset.kb;
      if (!targetToggle.checked) {
        targetToggle.checked = true;
        manualQualEl.disabled = true;
        manualQualWrap.style.opacity = '0.45';
      }
      recompute();
    });
  });

  targetKbInput.addEventListener('input', () => {
    root.querySelectorAll('.rs-preset').forEach(b => b.classList.toggle('is-active', b.dataset.kb === targetKbInput.value));
    recompute();
  });

  manualQualEl.addEventListener('input', () => {
    manualQualVal.textContent = `${manualQualEl.value}%`;
    syncRangeFill(manualQualEl);
    recompute();
  });

  root.querySelector('#rs-file-input').addEventListener('change', async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    const c = await fileToCanvas(f);
    store.loadEditorImage(c, f.name, true);
    initBase();
  });

  const doDownload = () => {
    if (!resultBlob) return;
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
    const base = store.state.editor.fileName.replace(/\.[^.]+$/, '') || 'pixelforge';
    downloadBlob(resultBlob, `${base}-optimized.${ext}`);
    showToast(`Downloaded ${base}-optimized.${ext} (${formatBytes(resultBlob.size)})`);
  };
  root.querySelector('#rs-download-btn').addEventListener('click', doDownload);
  window.addEventListener('pf:quick-save', doDownload);

  const onResize = () => updateSegmentedIndicator(fmtGroup);
  window.addEventListener('resize', onResize);

  cleanupLocal.push(
    () => window.removeEventListener('pf:quick-save', doDownload),
    () => window.removeEventListener('resize', onResize)
  );
  onCleanup(destroy);

  requestAnimationFrame(() => updateSegmentedIndicator(fmtGroup));
  initBase();
}

export function destroy() {
  cleanupLocal.forEach(fn => { try { fn(); } catch {} });
  cleanupLocal = [];
}
