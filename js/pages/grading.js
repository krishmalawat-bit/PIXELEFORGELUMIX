/**
 * PixelForge Max-Level Color Grading Lab (#/grading)
 * DaVinci Resolve / Lightroom Pro Color Workspace:
 * - Interactive 3-Way Color Wheels (Shadows / Lift, Midtones / Gamma, Highlights / Gain)
 * - Interactive Master + R / G / B Spline Tone Curves Canvas
 * - 8-Band HSL Color Mixer (Hue, Saturation, Luminance per color band)
 * - Split Toning (Shadow Hue/Sat, Highlight Hue/Sat, Balance)
 * - Cinema Film LUT Presets (Kodak 2383, Blade Amber, Fuji Eterna, Cyberpunk, Dune Gold, Moonlight, Noir)
 * - Live RGB + Luma Histogram, Before/After Compare, Undo/Redo & Export
 */
import { store, fileToCanvas, showToast, syncRangeFill, updateSegmentedIndicator } from '../store.js';
import { editorHistory } from '../history.js';
import { renderEditorPipeline, openExportModal } from '../export.js';
import { CINEMA_LUTS, HSL_BANDS, createDefaultGrading, drawHistogram } from '../grading.js';

let cleanupLocal = [];

function drawColorWheelCanvas(cv, angleDeg, intensity) {
  const ctx = cv.getContext('2d');
  const size = cv.width;
  const r = size / 2 - 4;
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  // Hue ring + radial saturation gradient
  for (let a = 0; a < 360; a += 2) {
    const start = ((a - 1.5) * Math.PI) / 180;
    const end = ((a + 1.5) * Math.PI) / 180;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    grad.addColorStop(0, '#221c28');
    grad.addColorStop(1, `hsl(${a}, 92%, 56%)`);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, end);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }

  // Subtle crosshairs
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
  ctx.stroke();

  // Outer gold ring
  ctx.strokeStyle = 'rgba(212,175,55,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  // Draggable Puck
  const rad = (angleDeg * Math.PI) / 180;
  const dist = Math.min(1, Math.max(0, intensity)) * (r - 6);
  const px = cx + Math.cos(rad) * dist;
  const py = cy + Math.sin(rad) * dist;

  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(px, py);
  ctx.stroke();

  ctx.fillStyle = '#F9E2AF';
  ctx.strokeStyle = '#09060b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawCurveCanvas(cv, points, channel) {
  const ctx = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  ctx.clearRect(0, 0, w, h);

  // Grid
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const gx = (w / 4) * i;
    const gy = (h / 4) * i;
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
  }
  // Baseline diagonal
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w, 0); ctx.stroke();
  ctx.setLineDash([]);

  const colors = { master: '#F9E2AF', r: '#ff5268', g: '#38e882', b: '#4fa3ff' };
  const strokeCol = colors[channel] || '#F9E2AF';

  // Smooth curve polyline
  const pts = [...points].sort((a, b) => a[0] - b[0]);
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let px = 0; px <= w; px += 3) {
    const x = (px / w) * 255;
    let idx = 0;
    while (idx < pts.length - 1 && x > pts[idx + 1][0]) idx++;
    const p0 = pts[Math.max(0, idx - 1)];
    const p1 = pts[idx];
    const p2 = pts[Math.min(pts.length - 1, idx + 1)];
    const p3 = pts[Math.min(pts.length - 1, idx + 2)];
    const span = Math.max(1, p2[0] - p1[0]);
    const t = Math.max(0, Math.min(1, (x - p1[0]) / span));
    const t2 = t * t, t3 = t2 * t;
    const yVal = pts.length <= 2
      ? p1[1] + (p2[1] - p1[1]) * t
      : 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
    const py = h - (Math.max(0, Math.min(255, yVal)) / 255) * h;
    if (px === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Control nodes
  pts.forEach(([x, y]) => {
    const cx = (x / 255) * w;
    const cy = h - (y / 255) * h;
    ctx.fillStyle = strokeCol;
    ctx.strokeStyle = '#0a070d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

export async function mount(root, { onCleanup }) {
  cleanupLocal = [];
  let activeToolTab = 'wheels';
  let activeCurveChannel = 'master';
  let activeHslBand = 'red';
  let compareMode = false;

  root.innerHTML = `
    <section class="workspace-page">
      <div class="mini-hero stagger-in">
        <div class="mini-hero-title-group">
          <div class="mini-hero-icon"><iconify-icon icon="solar:stars-minimalistic-bold-duotone"></iconify-icon></div>
          <div>
            <h1>Max-Level Color Grading Lab</h1>
            <p>3-Way Color Wheels (Lift / Gamma / Gain), Master + RGB Tone Curves, 8-Band HSL Mixer &amp; Cinema LUTs.</p>
          </div>
        </div>
        <div class="mini-hero-actions">
          <button id="gr-undo" class="pf-btn pf-btn-sm" type="button">Undo</button>
          <button id="gr-redo" class="pf-btn pf-btn-sm" type="button">Redo</button>
          <button id="gr-reset" class="pf-btn pf-btn-sm" type="button">Reset Grade</button>
          <label class="pf-btn pf-btn-sm" style="cursor:pointer;">
            Upload <input id="gr-file-input" type="file" accept="image/*" hidden />
          </label>
          <button id="gr-export" class="pf-btn pf-btn-primary pf-btn-sm" type="button">
            <iconify-icon icon="solar:download-minimalistic-bold-duotone"></iconify-icon> Export
          </button>
        </div>
      </div>

      <div class="studio-grid" style="grid-template-columns:minmax(0,1fr) 410px;">
        <!-- Preview + Cinema LUT Bar -->
        <div class="studio-stage stagger-in" style="gap:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;width:100%;flex-wrap:wrap;gap:10px;">
            <span style="font-size:0.78rem;color:var(--text-secondary);">Live 32-bit Color Pipeline Preview</span>
            <label class="pf-switch">
              <input id="gr-before-toggle" type="checkbox" />
              <span>Hold / Toggle Raw Original</span>
            </label>
          </div>

          <canvas id="gr-canvas" style="max-height:480px;border-radius:var(--radius-md);box-shadow:0 22px 58px -18px rgba(0,0,0,0.8);"></canvas>

          <div style="width:100%;">
            <div style="font-size:0.75rem;color:var(--soft-gold);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:8px;">Hollywood Cinema Look LUTs</div>
            <div class="chip-row" id="gr-lut-chips">
              ${CINEMA_LUTS.map(l => `<button class="pf-chip" data-lut="${l.id}" type="button" title="${l.desc}">${l.name}</button>`).join('')}
            </div>
          </div>
        </div>

        <!-- Pro Grading Console -->
        <aside class="studio-panel stagger-in">
          <div style="border-radius:12px;padding:10px;background:color-mix(in srgb,var(--bg) 78%,var(--purple) 14%);border:1px solid var(--border-soft);">
            <div style="display:flex;justify-content:space-between;font-size:0.72rem;color:var(--text-muted);margin-bottom:4px;">
              <span>RGB PARADE / HISTOGRAM</span>
              <span id="gr-active-lut-lbl" style="color:var(--gold);">Neutral Raw</span>
            </div>
            <canvas id="gr-histogram" width="340" height="64" style="width:100%;height:58px;display:block;"></canvas>
          </div>

          <div class="segmented-group" id="gr-tab-group">
            <div class="seg-indicator"></div>
            <button class="seg-btn is-active" data-gtab="wheels" type="button">3-Way Wheels</button>
            <button class="seg-btn" data-gtab="curves" type="button">Curves</button>
            <button class="seg-btn" data-gtab="hsl" type="button">HSL Mixer</button>
            <button class="seg-btn" data-gtab="split" type="button">Split Tone</button>
          </div>

          <div id="gr-panel-body" style="display:flex;flex-direction:column;gap:12px;"></div>
        </aside>
      </div>
    </section>
  `;

  const mainCanvas = root.querySelector('#gr-canvas');
  const histCanvas = root.querySelector('#gr-histogram');
  const lutChips = root.querySelector('#gr-lut-chips');
  const lutLbl = root.querySelector('#gr-active-lut-lbl');
  const tabGroup = root.querySelector('#gr-tab-group');
  const panelBody = root.querySelector('#gr-panel-body');
  const beforeToggle = root.querySelector('#gr-before-toggle');

  let rafId = null;

  const renderPreview = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const ed = store.state.editor;
      const edge = store.state.studioOptions.previewEdge || 900;
      const out = renderEditorPipeline(ed, { maxEdge: edge, includeEdits: !compareMode, includeOverlays: true });
      if (!out) return;
      mainCanvas.width = out.width;
      mainCanvas.height = out.height;
      mainCanvas.getContext('2d').drawImage(out, 0, 0);
      drawHistogram(histCanvas, out);

      const activeLut = ed.grading?.lutId || 'none';
      const lutObj = CINEMA_LUTS.find(l => l.id === activeLut);
      lutLbl.textContent = lutObj ? lutObj.name : 'Custom Grade';
      lutChips.querySelectorAll('.pf-chip').forEach(btn => {
        btn.classList.toggle('is-active', btn.dataset.lut === activeLut);
      });
    });
  };

  const renderToolBody = () => {
    const gr = store.state.editor.grading;

    if (activeToolTab === 'wheels') {
      panelBody.innerHTML = `
        <div style="font-size:0.78rem;color:var(--text-secondary);">Drag inside each wheel to shift color cast; adjust luminance below.</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center;">
          ${[
            ['shadows', 'Lift (Shadows)'],
            ['midtones', 'Gamma (Mids)'],
            ['highlights', 'Gain (Highs)']
          ].map(([key, title]) => `
            <div>
              <div style="font-size:0.74rem;font-weight:700;margin-bottom:6px;">${title}</div>
              <canvas class="gr-wheel-cv" data-wheel="${key}" width="110" height="110" style="width:100%;max-width:110px;margin:0 auto;cursor:crosshair;touch-action:none;"></canvas>
              <div style="margin-top:6px;">
                <input class="pf-range gr-wheel-luma" data-luma="${key}" type="range" min="-45" max="45" value="${gr.wheels[key].luma || 0}" title="Luminance" />
                <div style="font-size:0.68rem;color:var(--text-muted);display:flex;justify-content:space-between;">
                  <span>Luma: <span data-luma-val="${key}">${gr.wheels[key].luma || 0}</span></span>
                  <button class="gr-wheel-rst" data-rst="${key}" type="button" style="background:none;border:0;color:var(--gold);cursor:pointer;font-size:0.68rem;">Reset</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      panelBody.querySelectorAll('.gr-wheel-cv').forEach(cv => {
        const key = cv.dataset.wheel;
        const wState = gr.wheels[key];
        drawColorWheelCanvas(cv, wState.angle, wState.intensity);

        let dragging = false;
        const updateFromPointer = e => {
          const rect = cv.getBoundingClientRect();
          const dx = e.clientX - (rect.left + rect.width / 2);
          const dy = e.clientY - (rect.top + rect.height / 2);
          const maxR = rect.width / 2 - 4;
          const dist = Math.min(1, Math.hypot(dx, dy) / maxR);
          const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
          wState.angle = angle;
          wState.intensity = Number(dist.toFixed(3));
          gr.lutId = 'custom';
          drawColorWheelCanvas(cv, wState.angle, wState.intensity);
          renderPreview();
        };

        cv.addEventListener('pointerdown', e => {
          dragging = true;
          cv.setPointerCapture(e.pointerId);
          updateFromPointer(e);
        });
        cv.addEventListener('pointermove', e => { if (dragging) updateFromPointer(e); });
        cv.addEventListener('pointerup', () => {
          if (dragging) {
            dragging = false;
            editorHistory.push(store.state.editor, `Wheel ${key}`);
          }
        });
      });

      panelBody.querySelectorAll('.gr-wheel-luma').forEach(inp => {
        syncRangeFill(inp);
        inp.addEventListener('input', () => {
          const k = inp.dataset.luma;
          gr.wheels[k].luma = Number(inp.value);
          gr.lutId = 'custom';
          syncRangeFill(inp);
          const v = panelBody.querySelector(`[data-luma-val="${k}"]`);
          if (v) v.textContent = inp.value;
          renderPreview();
        });
        inp.addEventListener('change', () => editorHistory.push(store.state.editor, `Wheel ${inp.dataset.luma} Luma`));
      });

      panelBody.querySelectorAll('.gr-wheel-rst').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.rst;
          gr.wheels[k] = { angle: 0, intensity: 0, luma: 0 };
          editorHistory.push(store.state.editor, `Reset ${k} wheel`);
          renderToolBody();
          renderPreview();
        });
      });
    } else if (activeToolTab === 'curves') {
      panelBody.innerHTML = `
        <div class="chip-row" id="gr-curve-ch">
          ${[['master', 'Master'], ['r', 'Red'], ['g', 'Green'], ['b', 'Blue']].map(([c, lbl]) => `
            <button class="pf-chip ${activeCurveChannel === c ? 'is-active' : ''}" data-ch="${c}" type="button">${lbl}</button>
          `).join('')}
        </div>
        <canvas id="gr-curve-canvas" width="340" height="220" style="width:100%;height:210px;border-radius:12px;background:#0a070d;border:1px solid var(--border-soft);cursor:crosshair;touch-action:none;"></canvas>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.74rem;color:var(--text-muted);">
          <span>Drag curve points vertically to sculpt tone</span>
          <button id="gr-curve-reset" class="pf-btn pf-btn-sm" type="button">Reset Channel</button>
        </div>
      `;

      const cv = panelBody.querySelector('#gr-curve-canvas');
      const pts = gr.curves[activeCurveChannel];
      drawCurveCanvas(cv, pts, activeCurveChannel);

      panelBody.querySelectorAll('#gr-curve-ch .pf-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          activeCurveChannel = btn.dataset.ch;
          renderToolBody();
        });
      });

      panelBody.querySelector('#gr-curve-reset').addEventListener('click', () => {
        gr.curves[activeCurveChannel] = activeCurveChannel === 'master'
          ? [[0, 0], [64, 64], [128, 128], [192, 192], [255, 255]]
          : [[0, 0], [128, 128], [255, 255]];
        editorHistory.push(store.state.editor, `Reset ${activeCurveChannel} curve`);
        renderToolBody();
        renderPreview();
      });

      let dragIdx = -1;
      cv.addEventListener('pointerdown', e => {
        const rect = cv.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 255;
        const y = 255 - ((e.clientY - rect.top) / rect.height) * 255;
        let best = 0, bestDist = 999;
        pts.forEach((pt, i) => {
          const d = Math.hypot(pt[0] - x, pt[1] - y);
          if (d < bestDist) { bestDist = d; best = i; }
        });
        dragIdx = best;
        cv.setPointerCapture(e.pointerId);
      });
      cv.addEventListener('pointermove', e => {
        if (dragIdx < 0) return;
        const rect = cv.getBoundingClientRect();
        const y = Math.max(0, Math.min(255, Math.round(255 - ((e.clientY - rect.top) / rect.height) * 255)));
        pts[dragIdx][1] = y;
        gr.lutId = 'custom';
        drawCurveCanvas(cv, pts, activeCurveChannel);
        renderPreview();
      });
      cv.addEventListener('pointerup', () => {
        if (dragIdx >= 0) {
          dragIdx = -1;
          editorHistory.push(store.state.editor, `Curve ${activeCurveChannel}`);
        }
      });
    } else if (activeToolTab === 'hsl') {
      const bandCfg = gr.hsl[activeHslBand] || { h: 0, s: 0, l: 0 };
      panelBody.innerHTML = `
        <div class="chip-row">
          ${HSL_BANDS.map(b => `
            <button class="pf-chip ${b.id === activeHslBand ? 'is-active' : ''}" data-band="${b.id}" type="button" style="display:inline-flex;align-items:center;gap:6px;">
              <span style="width:9px;height:9px;border-radius:50%;background:${b.color};display:inline-block;"></span>
              ${b.label}
            </button>
          `).join('')}
        </div>
        ${[
          ['h', 'Hue Shift', -100, 100],
          ['s', 'Saturation', -100, 100],
          ['l', 'Luminance', -100, 100]
        ].map(([k, lbl, min, max]) => `
          <div class="slider-field">
            <div class="slider-header"><span>${lbl}</span><span class="slider-val" data-hsl-val="${k}">${bandCfg[k] || 0}</span></div>
            <input class="pf-range gr-hsl-range" data-hsl-k="${k}" type="range" min="${min}" max="${max}" value="${bandCfg[k] || 0}" />
          </div>
        `).join('')}
        <button id="gr-hsl-reset" class="pf-btn pf-btn-sm" type="button">Reset ${activeHslBand} Band</button>
      `;

      panelBody.querySelectorAll('[data-band]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeHslBand = btn.dataset.band;
          renderToolBody();
        });
      });

      panelBody.querySelectorAll('.gr-hsl-range').forEach(inp => {
        syncRangeFill(inp);
        inp.addEventListener('input', () => {
          const k = inp.dataset.hslK;
          gr.hsl[activeHslBand][k] = Number(inp.value);
          gr.lutId = 'custom';
          syncRangeFill(inp);
          panelBody.querySelector(`[data-hsl-val="${k}"]`).textContent = inp.value;
          renderPreview();
        });
        inp.addEventListener('change', () => editorHistory.push(store.state.editor, `HSL ${activeHslBand}`));
      });

      panelBody.querySelector('#gr-hsl-reset').addEventListener('click', () => {
        gr.hsl[activeHslBand] = { h: 0, s: 0, l: 0 };
        editorHistory.push(store.state.editor, `Reset HSL ${activeHslBand}`);
        renderToolBody();
        renderPreview();
      });
    } else if (activeToolTab === 'split') {
      const st = gr.splitTone;
      panelBody.innerHTML = `
        ${[
          ['shadowHue', 'Shadow Hue (°)', 0, 360],
          ['shadowSat', 'Shadow Saturation', 0, 100],
          ['highlightHue', 'Highlight Hue (°)', 0, 360],
          ['highlightSat', 'Highlight Saturation', 0, 100],
          ['balance', 'Balance (Shadows ↔ Highlights)', -100, 100]
        ].map(([k, lbl, min, max]) => `
          <div class="slider-field">
            <div class="slider-header"><span>${lbl}</span><span class="slider-val" data-st-val="${k}">${st[k] ?? 0}</span></div>
            <input class="pf-range gr-st-range" data-st-k="${k}" type="range" min="${min}" max="${max}" value="${st[k] ?? 0}" />
          </div>
        `).join('')}
      `;
      panelBody.querySelectorAll('.gr-st-range').forEach(inp => {
        syncRangeFill(inp);
        inp.addEventListener('input', () => {
          const k = inp.dataset.stK;
          st[k] = Number(inp.value);
          gr.lutId = 'custom';
          syncRangeFill(inp);
          panelBody.querySelector(`[data-st-val="${k}"]`).textContent = inp.value;
          renderPreview();
        });
        inp.addEventListener('change', () => editorHistory.push(store.state.editor, `Split Tone ${inp.dataset.stK}`));
      });
    }
  };

  // Cinema LUT Presets
  lutChips.querySelectorAll('.pf-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const lutId = btn.dataset.lut;
      const lut = CINEMA_LUTS.find(l => l.id === lutId);
      store.updateEditor(ed => {
        const fresh = createDefaultGrading();
        fresh.lutId = lutId;
        if (lut && lut.patch) {
          fresh.wheels = JSON.parse(JSON.stringify(lut.patch.wheels));
          fresh.splitTone = JSON.parse(JSON.stringify(lut.patch.splitTone));
          fresh.curves = JSON.parse(JSON.stringify(lut.patch.curves));
          fresh.desaturate = Boolean(lut.patch.desaturate);
        }
        ed.grading = fresh;
      }, `LUT: ${lut ? lut.name : lutId}`);
      renderToolBody();
      showToast(`Applied ${lut ? lut.name : lutId}`);
    });
  });

  // Tab switch
  tabGroup.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      tabGroup.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      activeToolTab = btn.dataset.gtab;
      updateSegmentedIndicator(tabGroup);
      renderToolBody();
    });
  });

  beforeToggle.addEventListener('change', () => {
    compareMode = beforeToggle.checked;
    renderPreview();
  });

  root.querySelector('#gr-reset').addEventListener('click', () => {
    store.resetEditorGrading();
    renderToolBody();
    showToast('Color grading reset');
  });

  const undoBtn = root.querySelector('#gr-undo');
  const redoBtn = root.querySelector('#gr-redo');
  const unsubHist = editorHistory.subscribe(info => {
    undoBtn.disabled = !info.canUndo;
    redoBtn.disabled = !info.canRedo;
  });
  editorHistory.notify();
  undoBtn.addEventListener('click', () => { if (store.undoEditor()) renderToolBody(); });
  redoBtn.addEventListener('click', () => { if (store.redoEditor()) renderToolBody(); });

  root.querySelector('#gr-file-input').addEventListener('change', async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    const c = await fileToCanvas(f);
    store.loadEditorImage(c, f.name, true);
    renderToolBody();
  });

  const triggerExport = () => {
    const full = renderEditorPipeline(store.state.editor, { includeEdits: true, includeOverlays: true });
    openExportModal(full, store.state.editor.fileName);
  };
  root.querySelector('#gr-export').addEventListener('click', triggerExport);
  window.addEventListener('pf:quick-save', triggerExport);

  const unsubStore = store.subscribe((_, topic) => {
    if (topic === 'editor' || topic === 'options' || topic === 'all') renderPreview();
  });

  const onResize = () => updateSegmentedIndicator(tabGroup);
  window.addEventListener('resize', onResize);

  cleanupLocal.push(
    () => window.removeEventListener('pf:quick-save', triggerExport),
    () => window.removeEventListener('resize', onResize),
    () => { if (rafId) cancelAnimationFrame(rafId); },
    unsubHist,
    unsubStore
  );
  onCleanup(destroy);

  renderToolBody();
  requestAnimationFrame(() => updateSegmentedIndicator(tabGroup));
  renderPreview();
}

export function destroy() {
  cleanupLocal.forEach(fn => { try { fn(); } catch {} });
  cleanupLocal = [];
}
