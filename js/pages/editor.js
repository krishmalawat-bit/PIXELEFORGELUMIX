/**
 * PixelForge Pro Studio Editor Page (#/editor)
 * Organized with dedicated option tabs:
 *   - Light (Exposure, Brightness, Contrast, Highlights, Shadows, Whites, Blacks)
 *   - Color (Vibrance, Saturation, Temperature/Warmth, Tint, Dehaze)
 *   - Detail (Clarity, Sharpness, Fade/Matte, Film Grain, Optical Vignette)
 *   - Cinema FX (Anamorphic 2.39:1/1.85:1 Bars, Halation, Bloom, Chromatic Aberration, Film Light Leaks)
 *   - Crop (Rotate, Flip, Aspect Ratios: Free, 1:1, 4:5, 16:9, Passport + Rule-of-Thirds Grid)
 * Plus Live RGB Histogram, Before/After Compare Slider, Undo/Redo, Drag/Drop/Paste, Export.
 */
import { store, fileToCanvas, showToast, syncRangeFill, updateSegmentedIndicator } from '../store.js';
import { editorHistory } from '../history.js';
import { renderEditorPipeline, openExportModal } from '../export.js';
import { drawHistogram, CINEMA_LUTS, createDefaultCinematicFx } from '../grading.js';

let cleanupLocal = [];

function computeAspectCrop(srcW, srcH, aspectKey) {
  if (aspectKey === 'free') return null;
  const ratios = {
    '1:1': 1,
    '4:5': 4 / 5,
    '16:9': 16 / 9,
    'passport': 35 / 45
  };
  const target = ratios[aspectKey];
  if (!target) return null;
  const current = srcW / srcH;
  if (current > target) {
    const w = (srcH * target) / srcW;
    return { x: (1 - w) / 2, y: 0, w, h: 1 };
  }
  const h = (srcW / target) / srcH;
  return { x: 0, y: (1 - h) / 2, w: 1, h };
}

const ADJUSTMENT_TABS = {
  light: [
    ['exposure', 'Exposure', -100, 100],
    ['brightness', 'Brightness', -100, 100],
    ['contrast', 'Contrast', -100, 100],
    ['highlights', 'Highlights', -100, 100],
    ['shadows', 'Shadows', -100, 100],
    ['whites', 'Whites', -100, 100],
    ['blacks', 'Blacks', -100, 100]
  ],
  color: [
    ['vibrance', 'Vibrance', -100, 100],
    ['saturation', 'Saturation', -100, 100],
    ['warmth', 'Temperature / Warmth', -100, 100],
    ['tint', 'Tint (Green ↔ Magenta)', -100, 100],
    ['dehaze', 'Dehaze', -100, 100]
  ],
  detail: [
    ['clarity', 'Clarity / Micro-Contrast', -50, 100],
    ['sharpness', 'Sharpness', 0, 100],
    ['fade', 'Matte Fade', 0, 100],
    ['grain', '35mm Film Grain', 0, 100],
    ['vignette', 'Optical Vignette', -100, 100]
  ]
};

export async function mount(root, { onCleanup, openOptions }) {
  cleanupLocal = [];
  let activeTab = 'light';

  root.innerHTML = `
    <section class="workspace-page">
      <div class="mini-hero stagger-in">
        <div class="mini-hero-title-group">
          <div class="mini-hero-icon"><iconify-icon icon="solar:tuning-2-bold-duotone"></iconify-icon></div>
          <div>
            <h1>Pro Studio Editor</h1>
            <p>17 pro tone/color sliders, cinematic film FX, live RGB histogram &amp; crop — 100% in browser.</p>
          </div>
        </div>
        <div class="mini-hero-actions">
          <button id="ed-undo" class="pf-btn pf-btn-sm" type="button" title="Undo (Ctrl+Z)">
            <iconify-icon icon="solar:undo-left-round-bold-duotone"></iconify-icon> Undo
          </button>
          <button id="ed-redo" class="pf-btn pf-btn-sm" type="button" title="Redo (Ctrl+Shift+Z)">
            <iconify-icon icon="solar:undo-right-round-bold-duotone"></iconify-icon> Redo
          </button>
          <button id="ed-open-options" class="pf-btn pf-btn-sm" type="button">
            <iconify-icon icon="solar:settings-bold-duotone"></iconify-icon> Options
          </button>
          <label class="pf-btn pf-btn-sm" style="cursor:pointer;">
            <iconify-icon icon="solar:upload-minimalistic-bold-duotone"></iconify-icon> Upload
            <input id="ed-file-input" type="file" accept="image/*" hidden />
          </label>
          <button id="ed-export-btn" class="pf-btn pf-btn-primary pf-btn-sm" type="button" title="Export (Ctrl+S)">
            <iconify-icon icon="solar:download-minimalistic-bold-duotone"></iconify-icon> Export
          </button>
        </div>
      </div>

      <div class="studio-grid">
        <!-- Stage -->
        <div class="studio-stage stagger-in" id="ed-stage">
          <div class="drop-zone-pill" id="ed-drop-zone" style="margin-bottom:14px;">
            <span><iconify-icon icon="solar:gallery-send-bold-duotone" style="vertical-align:-2px;color:var(--gold);"></iconify-icon> Drop a photo, paste (<strong>Ctrl+V</strong>), or try a sample:</span>
            <div class="chip-row">
              <button class="pf-chip ed-sample-btn" data-sample="portrait" type="button">Portrait</button>
              <button class="pf-chip ed-sample-btn" data-sample="sunset" type="button">Sunset</button>
              <button class="pf-chip ed-sample-btn" data-sample="product" type="button">Product</button>
              <button class="pf-chip ed-sample-btn" data-sample="food" type="button">Food</button>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;width:100%;margin-bottom:10px;gap:10px;flex-wrap:wrap;">
            <span id="ed-dims-badge" style="font-size:0.78rem;color:var(--text-secondary);"></span>
            <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
              <label class="pf-switch">
                <input id="ed-grid-toggle" type="checkbox" />
                <span>Grid</span>
              </label>
              <label class="pf-switch">
                <input id="ed-compare-toggle" type="checkbox" checked />
                <span>Before / After</span>
              </label>
            </div>
          </div>

          <div class="compare-wrap cursor-canvas-crosshair" id="ed-compare-wrap">
            <canvas id="ed-canvas-after" style="max-height:520px;width:auto;height:auto;"></canvas>
            <div class="compare-after-layer" id="ed-before-layer" style="width:50%;">
              <canvas id="ed-canvas-before" style="max-height:520px;width:auto;height:auto;max-width:none;"></canvas>
            </div>
            <!-- Rule of thirds overlay -->
            <div id="ed-thirds-grid" style="position:absolute;inset:0;pointer-events:none;display:none;background-image:linear-gradient(to right, rgba(249,226,175,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(249,226,175,0.28) 1px, transparent 1px);background-size:33.333% 33.333%;"></div>
            <div class="compare-divider-line" id="ed-compare-line" style="left:50%;"></div>
            <div class="compare-handle" id="ed-compare-handle" style="left:50%;" title="Drag to compare">
              <iconify-icon icon="solar:double-alt-arrow-right-bold" style="font-size:1.1rem;"></iconify-icon>
            </div>
          </div>

          <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;justify-content:center;">
            <a href="#/grading" class="pf-btn pf-btn-gold pf-btn-sm">
              <iconify-icon icon="solar:stars-minimalistic-bold-duotone"></iconify-icon> Open Max Color Grading Lab →
            </a>
            <a href="#/filters" class="pf-btn pf-btn-sm">110+ Filters →</a>
            <a href="#/ai" class="pf-btn pf-btn-sm">AI Studio →</a>
            <a href="#/text" class="pf-btn pf-btn-sm">Text &amp; Stickers →</a>
          </div>
        </div>

        <!-- Pro Organized Option Tabs Panel -->
        <aside class="studio-panel stagger-in">
          <!-- Live RGB Histogram -->
          <div id="ed-hist-box" style="border-radius:12px;padding:10px;background:color-mix(in srgb,var(--bg) 78%,var(--purple) 14%);border:1px solid var(--border-soft);">
            <div style="display:flex;justify-content:space-between;font-size:0.72rem;color:var(--text-muted);margin-bottom:4px;">
              <span>LIVE RGB HISTOGRAM</span>
              <span id="ed-lut-badge" style="color:var(--soft-gold);"></span>
            </div>
            <canvas id="ed-histogram" width="300" height="62" style="width:100%;height:56px;display:block;"></canvas>
          </div>

          <!-- Dedicated Option Tabs -->
          <div class="segmented-group" id="ed-tab-group">
            <div class="seg-indicator"></div>
            <button class="seg-btn is-active" data-tab="light" type="button">Light</button>
            <button class="seg-btn" data-tab="color" type="button">Color</button>
            <button class="seg-btn" data-tab="detail" type="button">Detail</button>
            <button class="seg-btn" data-tab="fx" type="button">Cinema FX</button>
            <button class="seg-btn" data-tab="crop" type="button">Crop</button>
          </div>

          <div id="ed-tab-content" style="display:flex;flex-direction:column;gap:11px;"></div>

          <hr class="soft-divider" style="margin:4px 0;" />

          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <button id="ed-reset-adj" class="pf-btn pf-btn-sm" type="button">Reset Adjustments</button>
            <button id="ed-reset-all" class="pf-btn pf-btn-sm" type="button" style="color:#ff8fa8;">Reset All</button>
          </div>
        </aside>
      </div>
    </section>
  `;

  const afterCanvas = root.querySelector('#ed-canvas-after');
  const beforeCanvas = root.querySelector('#ed-canvas-before');
  const beforeLayer = root.querySelector('#ed-before-layer');
  const compareLine = root.querySelector('#ed-compare-line');
  const compareHandle = root.querySelector('#ed-compare-handle');
  const compareWrap = root.querySelector('#ed-compare-wrap');
  const compareToggle = root.querySelector('#ed-compare-toggle');
  const gridToggle = root.querySelector('#ed-grid-toggle');
  const thirdsGrid = root.querySelector('#ed-thirds-grid');
  const dimsBadge = root.querySelector('#ed-dims-badge');
  const histBox = root.querySelector('#ed-hist-box');
  const histCanvas = root.querySelector('#ed-histogram');
  const lutBadge = root.querySelector('#ed-lut-badge');
  const tabGroup = root.querySelector('#ed-tab-group');
  const tabContent = root.querySelector('#ed-tab-content');

  let comparePct = 50;
  let rafId = null;

  const syncCompareUI = () => {
    const show = compareToggle.checked;
    beforeLayer.style.display = show ? 'block' : 'none';
    compareLine.style.display = show ? 'block' : 'none';
    compareHandle.style.display = show ? 'grid' : 'none';
    if (show) {
      beforeLayer.style.width = `${comparePct}%`;
      compareLine.style.left = `${comparePct}%`;
      compareHandle.style.left = `${comparePct}%`;
      beforeCanvas.style.width = `${afterCanvas.clientWidth}px`;
      beforeCanvas.style.height = `${afterCanvas.clientHeight}px`;
    }
  };

  const renderTabPanel = () => {
    const ed = store.state.editor;

    if (ADJUSTMENT_TABS[activeTab]) {
      const fields = ADJUSTMENT_TABS[activeTab];
      tabContent.innerHTML = fields.map(([key, label, min, max]) => `
        <div class="slider-field">
          <div class="slider-header">
            <span>${label}</span>
            <span class="slider-val" data-val-for="${key}">${ed.adjustments[key] ?? 0}</span>
          </div>
          <input class="pf-range ed-adj-range" data-adj="${key}" type="range" min="${min}" max="${max}" value="${ed.adjustments[key] ?? 0}" />
        </div>
      `).join('');

      tabContent.querySelectorAll('.ed-adj-range').forEach(inp => {
        syncRangeFill(inp);
        inp.addEventListener('input', () => {
          const key = inp.dataset.adj;
          store.state.editor.adjustments[key] = Number(inp.value);
          syncRangeFill(inp);
          const valEl = tabContent.querySelector(`[data-val-for="${key}"]`);
          if (valEl) valEl.textContent = inp.value;
          renderPreview();
        });
        inp.addEventListener('change', () => {
          editorHistory.push(store.state.editor, `Adjust ${inp.dataset.adj}`);
        });
      });
    } else if (activeTab === 'fx') {
      const fx = ed.cinematicFx;
      tabContent.innerHTML = `
        <div style="font-size:0.78rem;color:var(--text-secondary);">Anamorphic Cinema Aspect Bars</div>
        <div class="chip-row" id="fx-ana-row">
          ${['off', '2.39:1', '1.85:1'].map(m => `
            <button class="pf-chip ${fx.anamorphic === m ? 'is-active' : ''}" data-ana="${m}" type="button">${m === 'off' ? 'Off' : `${m} Scope`}</button>
          `).join('')}
        </div>
        ${[
          ['halation', 'Film Halation (Red Highlight Glow)', 0, 100],
          ['bloom', 'Dreamy Highlight Bloom', 0, 100],
          ['chromatic', 'Lens Chromatic Aberration', 0, 100]
        ].map(([k, lbl, min, max]) => `
          <div class="slider-field">
            <div class="slider-header"><span>${lbl}</span><span class="slider-val" data-fx-val="${k}">${fx[k] ?? 0}</span></div>
            <input class="pf-range ed-fx-range" data-fx="${k}" type="range" min="${min}" max="${max}" value="${fx[k] ?? 0}" />
          </div>
        `).join('')}
        <div style="font-size:0.78rem;color:var(--text-secondary);margin-top:4px;">Film Light Leak Overlay</div>
        <div class="chip-row" id="fx-leak-row">
          ${[
            ['none', 'None'],
            ['gold-amber', 'Amber Flare'],
            ['magenta-prism', 'Magenta Prism'],
            ['sunset-flare', 'Sunset Burn']
          ].map(([id, lbl]) => `
            <button class="pf-chip ${fx.lightLeak === id ? 'is-active' : ''}" data-leak="${id}" type="button">${lbl}</button>
          `).join('')}
        </div>
        <div class="slider-field">
          <div class="slider-header"><span>Light Leak Opacity</span><span class="slider-val" data-fx-val="lightLeakOpacity">${fx.lightLeakOpacity ?? 45}%</span></div>
          <input class="pf-range ed-fx-range" data-fx="lightLeakOpacity" type="range" min="5" max="90" value="${fx.lightLeakOpacity ?? 45}" />
        </div>
        <button id="fx-reset-btn" class="pf-btn pf-btn-sm" type="button">Clear Cinema FX</button>
      `;

      tabContent.querySelectorAll('#fx-ana-row .pf-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          store.updateEditor(state => { state.cinematicFx.anamorphic = btn.dataset.ana; }, `Anamorphic ${btn.dataset.ana}`);
          renderTabPanel();
        });
      });
      tabContent.querySelectorAll('#fx-leak-row .pf-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          store.updateEditor(state => { state.cinematicFx.lightLeak = btn.dataset.leak; }, `Light Leak ${btn.dataset.leak}`);
          renderTabPanel();
        });
      });
      tabContent.querySelectorAll('.ed-fx-range').forEach(inp => {
        syncRangeFill(inp);
        inp.addEventListener('input', () => {
          const k = inp.dataset.fx;
          store.state.editor.cinematicFx[k] = Number(inp.value);
          syncRangeFill(inp);
          const v = tabContent.querySelector(`[data-fx-val="${k}"]`);
          if (v) v.textContent = k === 'lightLeakOpacity' ? `${inp.value}%` : inp.value;
          renderPreview();
        });
        inp.addEventListener('change', () => {
          editorHistory.push(store.state.editor, `Cinema FX ${inp.dataset.fx}`);
        });
      });
      tabContent.querySelector('#fx-reset-btn').addEventListener('click', () => {
        store.updateEditor(state => { state.cinematicFx = createDefaultCinematicFx(); }, 'Reset Cinema FX');
        renderTabPanel();
      });
    } else if (activeTab === 'crop') {
      const asp = ed.cropTransform.aspect || 'free';
      tabContent.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
          <button id="ed-rot-left" class="pf-btn pf-btn-sm" type="button">-90°</button>
          <button id="ed-rot-right" class="pf-btn pf-btn-sm" type="button">+90°</button>
          <button id="ed-flip-h" class="pf-btn pf-btn-sm" type="button">Flip H</button>
          <button id="ed-flip-v" class="pf-btn pf-btn-sm" type="button">Flip V</button>
        </div>
        <div style="font-size:0.78rem;color:var(--text-secondary);margin-top:4px;">Aspect Ratio</div>
        <div class="chip-row" id="ed-aspect-chips">
          ${['free', '1:1', '4:5', '16:9', 'passport'].map(a => `
            <button class="pf-chip ${asp === a ? 'is-active' : ''}" data-aspect="${a}" type="button">${a === 'free' ? 'Free' : a === 'passport' ? 'Passport' : a}</button>
          `).join('')}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px;">
          <button id="ed-crop-inset" class="pf-btn pf-btn-sm" type="button">Tighten Crop 5%</button>
          <button id="ed-crop-reset" class="pf-btn pf-btn-sm" type="button">Reset Crop</button>
        </div>
      `;
      tabContent.querySelector('#ed-rot-left').addEventListener('click', () => {
        store.updateEditor(s => { s.cropTransform.rotate = (s.cropTransform.rotate - 90 + 360) % 360; }, 'Rotate -90°');
      });
      tabContent.querySelector('#ed-rot-right').addEventListener('click', () => {
        store.updateEditor(s => { s.cropTransform.rotate = (s.cropTransform.rotate + 90) % 360; }, 'Rotate +90°');
      });
      tabContent.querySelector('#ed-flip-h').addEventListener('click', () => {
        store.updateEditor(s => { s.cropTransform.flipH = !s.cropTransform.flipH; }, 'Flip H');
      });
      tabContent.querySelector('#ed-flip-v').addEventListener('click', () => {
        store.updateEditor(s => { s.cropTransform.flipV = !s.cropTransform.flipV; }, 'Flip V');
      });
      tabContent.querySelectorAll('#ed-aspect-chips .pf-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          const a = btn.dataset.aspect;
          store.updateEditor(s => {
            s.cropTransform.aspect = a;
            s.cropTransform.cropRect = computeAspectCrop(s.sourceCanvas.width, s.sourceCanvas.height, a);
          }, `Aspect ${a}`);
          renderTabPanel();
        });
      });
      tabContent.querySelector('#ed-crop-inset').addEventListener('click', () => {
        store.updateEditor(s => {
          const cur = s.cropTransform.cropRect || { x: 0, y: 0, w: 1, h: 1 };
          const nw = Math.max(0.2, cur.w * 0.9);
          const nh = Math.max(0.2, cur.h * 0.9);
          s.cropTransform.cropRect = { x: cur.x + (cur.w - nw) / 2, y: cur.y + (cur.h - nh) / 2, w: nw, h: nh };
        }, 'Tighten Crop');
      });
      tabContent.querySelector('#ed-crop-reset').addEventListener('click', () => {
        store.updateEditor(s => { s.cropTransform.aspect = 'free'; s.cropTransform.cropRect = null; }, 'Reset Crop');
        renderTabPanel();
      });
    }
  };

  const renderPreview = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const ed = store.state.editor;
      const edge = store.state.studioOptions.previewEdge || 900;
      const previewAfter = renderEditorPipeline(ed, { maxEdge: edge, includeEdits: true, includeOverlays: true });
      const previewBefore = renderEditorPipeline(ed, { maxEdge: edge, includeEdits: false, includeOverlays: false });
      if (!previewAfter || !previewBefore) return;

      afterCanvas.width = previewAfter.width;
      afterCanvas.height = previewAfter.height;
      afterCanvas.getContext('2d').drawImage(previewAfter, 0, 0);

      beforeCanvas.width = previewBefore.width;
      beforeCanvas.height = previewBefore.height;
      beforeCanvas.getContext('2d').drawImage(previewBefore, 0, 0);

      const src = ed.sourceCanvas;
      dimsBadge.textContent = `${ed.fileName} • ${src.width}×${src.height}px`;

      const showHist = store.state.studioOptions.showHistogram;
      histBox.style.display = showHist ? 'block' : 'none';
      if (showHist) drawHistogram(histCanvas, previewAfter);

      const lutObj = CINEMA_LUTS.find(l => l.id === ed.grading?.lutId);
      lutBadge.textContent = lutObj && lutObj.id !== 'none' ? `LUT: ${lutObj.name}` : (ed.activeFilter.id !== 'none' ? `Filter: ${ed.activeFilter.id}` : 'Raw');

      gridToggle.checked = Boolean(store.state.studioOptions.showGrid);
      thirdsGrid.style.display = gridToggle.checked ? 'block' : 'none';

      syncCompareUI();
    });
  };

  // Option tabs switching
  tabGroup.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      tabGroup.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      activeTab = btn.dataset.tab;
      updateSegmentedIndicator(tabGroup);
      renderTabPanel();
    });
  });

  gridToggle.addEventListener('change', () => {
    store.updateStudioOptions({ showGrid: gridToggle.checked });
  });

  root.querySelector('#ed-open-options').addEventListener('click', () => {
    if (openOptions) openOptions();
  });

  // Compare dragging
  let draggingCompare = false;
  const moveCompare = clientX => {
    const rect = compareWrap.getBoundingClientRect();
    if (!rect.width) return;
    comparePct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    syncCompareUI();
  };
  const onPointerDown = e => {
    if (!compareToggle.checked) return;
    draggingCompare = true;
    moveCompare(e.clientX);
  };
  const onPointerMove = e => { if (draggingCompare) moveCompare(e.clientX); };
  const onPointerUp = () => { draggingCompare = false; };
  compareWrap.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  compareToggle.addEventListener('change', syncCompareUI);

  root.querySelector('#ed-reset-adj').addEventListener('click', () => {
    store.resetEditorAdjustments();
    renderTabPanel();
    showToast('Adjustments reset');
  });
  root.querySelector('#ed-reset-all').addEventListener('click', () => {
    store.resetAllEditorEdits();
    renderTabPanel();
    showToast('All edits reset');
  });

  const undoBtn = root.querySelector('#ed-undo');
  const redoBtn = root.querySelector('#ed-redo');
  const syncHistButtons = info => {
    undoBtn.disabled = !info.canUndo;
    redoBtn.disabled = !info.canRedo;
  };
  undoBtn.addEventListener('click', () => { if (store.undoEditor()) renderTabPanel(); });
  redoBtn.addEventListener('click', () => { if (store.redoEditor()) renderTabPanel(); });
  const unsubHist = editorHistory.subscribe(syncHistButtons);
  editorHistory.notify();

  const handleFile = async file => {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file', 'solar:danger-triangle-bold');
      return;
    }
    try {
      const canvas = await fileToCanvas(file);
      store.loadEditorImage(canvas, file.name, true);
      renderTabPanel();
      showToast(`Loaded ${file.name}`);
    } catch (err) {
      showToast(err.message, 'solar:danger-triangle-bold');
    }
  };

  root.querySelector('#ed-file-input').addEventListener('change', e => {
    if (e.target.files?.[0]) handleFile(e.target.files[0]);
  });

  const dropZone = root.querySelector('#ed-drop-zone');
  const stage = root.querySelector('#ed-stage');
  ['dragenter', 'dragover'].forEach(ev => stage.addEventListener(ev, e => { e.preventDefault(); dropZone.classList.add('is-dragover'); }));
  ['dragleave', 'drop'].forEach(ev => stage.addEventListener(ev, e => { e.preventDefault(); dropZone.classList.remove('is-dragover'); }));
  stage.addEventListener('drop', e => {
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  });

  const onPaste = e => {
    const items = e.clipboardData?.items || [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const blob = item.getAsFile();
        if (blob) handleFile(blob);
        break;
      }
    }
  };
  window.addEventListener('paste', onPaste);

  root.querySelectorAll('.ed-sample-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      store.loadSampleToEditor(btn.dataset.sample);
      renderTabPanel();
      showToast(`Loaded ${btn.dataset.sample} sample`);
    });
  });

  const triggerExport = () => {
    const full = renderEditorPipeline(store.state.editor, { includeEdits: true, includeOverlays: true });
    openExportModal(full, store.state.editor.fileName);
  };
  root.querySelector('#ed-export-btn').addEventListener('click', triggerExport);
  window.addEventListener('pf:quick-save', triggerExport);

  const unsubStore = store.subscribe((_, topic) => {
    if (topic === 'editor' || topic === 'options' || topic === 'all') renderPreview();
  });

  const onResize = () => {
    updateSegmentedIndicator(tabGroup);
    syncCompareUI();
  };
  window.addEventListener('resize', onResize);

  cleanupLocal.push(
    () => window.removeEventListener('pointermove', onPointerMove),
    () => window.removeEventListener('pointerup', onPointerUp),
    () => window.removeEventListener('paste', onPaste),
    () => window.removeEventListener('pf:quick-save', triggerExport),
    () => window.removeEventListener('resize', onResize),
    () => { if (rafId) cancelAnimationFrame(rafId); },
    unsubHist,
    unsubStore
  );
  onCleanup(destroy);

  renderTabPanel();
  requestAnimationFrame(() => updateSegmentedIndicator(tabGroup));
  renderPreview();
}

export function destroy() {
  cleanupLocal.forEach(fn => { try { fn(); } catch {} });
  cleanupLocal = [];
}
