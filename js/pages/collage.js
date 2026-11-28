/**
 * PixelForge Collage Maker (#/collage)
 * - Isolated collage photo pool & slot state (separate from Editor photo)
 * - 2 to 9 photos, 16 layouts (2x2, 3x3, Mosaic, Film Strip, Heart, Bento, etc.)
 * - GSAP Flip smooth layout transitions
 * - Spacing, border, corner radius, solid/gradient background
 * - Photo swap + drag/pan + zoom inside cell + HD download
 */
import { store, fileToCanvas, showToast, syncRangeFill, updateSegmentedIndicator } from '../store.js';
import { openExportModal } from '../export.js';

let cleanupLocal = [];

export const COLLAGE_RATIOS = [
  { id: '1:1', label: '1:1', css: '1 / 1', w: 1800, h: 1800 },
  { id: '4:5', label: '4:5', css: '4 / 5', w: 1600, h: 2000 },
  { id: '3:4', label: '3:4', css: '3 / 4', w: 1500, h: 2000 },
  { id: '16:9', label: '16:9', css: '16 / 9', w: 1920, h: 1080 },
  { id: '9:16', label: '9:16', css: '9 / 16', w: 1080, h: 1920 },
  { id: '3:2', label: '3:2', css: '3 / 2', w: 1800, h: 1200 }
];

// Each layout defines normalized cells: [x, y, w, h] in 0..1 coordinates
export const COLLAGE_LAYOUTS = [
  { id: '2-split-v', name: '2 Split V', count: 2, cells: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] },
  { id: '2-split-h', name: '2 Split H', count: 2, cells: [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]] },
  { id: '3-cols', name: 'Film Strip V', count: 3, cells: [[0, 0, 0.3333, 1], [0.3333, 0, 0.3333, 1], [0.6666, 0, 0.3334, 1]] },
  { id: '3-rows', name: 'Film Strip H', count: 3, cells: [[0, 0, 1, 0.3333], [0, 0.3333, 1, 0.3333], [0, 0.6666, 1, 0.3334]] },
  { id: '1-plus-2', name: '1 + 2 Hero', count: 3, cells: [[0, 0, 0.58, 1], [0.58, 0, 0.42, 0.5], [0.58, 0.5, 0.42, 0.5]] },
  { id: '2-plus-1', name: '2 + 1 Wide', count: 3, cells: [[0, 0, 0.5, 0.52], [0.5, 0, 0.5, 0.52], [0, 0.52, 1, 0.48]] },
  { id: '2x2', name: '2×2 Grid', count: 4, cells: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]] },
  { id: 'mosaic-4', name: 'Mosaic 4', count: 4, cells: [[0, 0, 0.62, 0.62], [0.62, 0, 0.38, 0.42], [0.62, 0.42, 0.38, 0.58], [0, 0.62, 0.62, 0.38]] },
  { id: '4-strip', name: '4 Film Strip', count: 4, cells: [[0, 0, 0.25, 1], [0.25, 0, 0.25, 1], [0.5, 0, 0.25, 1], [0.75, 0, 0.25, 1]] },
  { id: 'bento-5', name: 'Bento 5', count: 5, cells: [[0, 0, 0.5, 0.55], [0.5, 0, 0.5, 0.35], [0.5, 0.35, 0.5, 0.35], [0, 0.55, 0.5, 0.45], [0.5, 0.7, 0.5, 0.3]] },
  { id: 'center-5', name: 'Center Focus', count: 5, cells: [[0, 0, 0.32, 0.5], [0, 0.5, 0.32, 0.5], [0.32, 0, 0.36, 1], [0.68, 0, 0.32, 0.5], [0.68, 0.5, 0.32, 0.5]] },
  { id: '2x3', name: '2×3 Grid', count: 6, cells: [[0, 0, 0.5, 0.333], [0.5, 0, 0.5, 0.333], [0, 0.333, 0.5, 0.334], [0.5, 0.333, 0.5, 0.334], [0, 0.667, 0.5, 0.333], [0.5, 0.667, 0.5, 0.333]] },
  { id: '3x2', name: '3×2 Grid', count: 6, cells: [[0, 0, 0.333, 0.5], [0.333, 0, 0.334, 0.5], [0.667, 0, 0.333, 0.5], [0, 0.5, 0.333, 0.5], [0.333, 0.5, 0.334, 0.5], [0.667, 0.5, 0.333, 0.5]] },
  { id: 'mosaic-7', name: 'Editorial 7', count: 7, cells: [[0, 0, 0.4, 0.5], [0.4, 0, 0.3, 0.33], [0.7, 0, 0.3, 0.33], [0.4, 0.33, 0.6, 0.34], [0, 0.5, 0.4, 0.5], [0.4, 0.67, 0.3, 0.33], [0.7, 0.67, 0.3, 0.33]] },
  {
    id: 'heart-8',
    name: 'Heart Shape',
    count: 8,
    cells: [
      [0.14, 0.08, 0.32, 0.28],
      [0.54, 0.08, 0.32, 0.28],
      [0.04, 0.32, 0.24, 0.26],
      [0.28, 0.32, 0.44, 0.3],
      [0.72, 0.32, 0.24, 0.26],
      [0.16, 0.58, 0.32, 0.24],
      [0.52, 0.58, 0.32, 0.24],
      [0.34, 0.78, 0.32, 0.2]
    ]
  },
  {
    id: '3x3',
    name: '3×3 Grid',
    count: 9,
    cells: [
      [0, 0, 0.333, 0.333], [0.333, 0, 0.334, 0.333], [0.667, 0, 0.333, 0.333],
      [0, 0.333, 0.333, 0.334], [0.333, 0.333, 0.334, 0.334], [0.667, 0.333, 0.333, 0.334],
      [0, 0.667, 0.333, 0.333], [0.333, 0.667, 0.334, 0.333], [0.667, 0.667, 0.333, 0.333]
    ]
  }
];

function drawCoverImage(ctx, imgCanvas, dx, dy, dw, dh, panX, panY, zoom) {
  const imgRatio = imgCanvas.width / Math.max(1, imgCanvas.height);
  const boxRatio = dw / Math.max(1, dh);
  let drawW, drawH;
  if (imgRatio > boxRatio) {
    drawH = dh * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = dw * zoom;
    drawH = drawW / imgRatio;
  }
  const offsetX = dx + (dw - drawW) / 2 + panX * dw * 0.4;
  const offsetY = dy + (dh - drawH) / 2 + panY * dh * 0.4;
  ctx.drawImage(imgCanvas, offsetX, offsetY, drawW, drawH);
}

export async function mount(root, { onCleanup }) {
  cleanupLocal = [];
  let selectedSlot = 0;
  let swapSourceSlot = null;

  root.innerHTML = `
    <section class="workspace-page">
      <div class="mini-hero stagger-in">
        <div class="mini-hero-title-group">
          <div class="mini-hero-icon"><iconify-icon icon="solar:gallery-wide-bold-duotone"></iconify-icon></div>
          <div>
            <h1>Collage Maker</h1>
            <p>16 layouts for 2–9 photos. Drag inside cells to pan, swap photos, and export in crisp HD.</p>
          </div>
        </div>
        <div class="mini-hero-actions">
          <label class="pf-btn pf-btn-sm" style="cursor:pointer;">
            <iconify-icon icon="solar:add-square-bold-duotone"></iconify-icon> Add Photos (2–9)
            <input id="col-add-photos" type="file" accept="image/*" multiple hidden />
          </label>
          <button id="col-swap-mode" class="pf-btn pf-btn-sm" type="button">Swap Mode: Off</button>
          <button id="col-export-hd" class="pf-btn pf-btn-primary pf-btn-sm" type="button">
            <iconify-icon icon="solar:download-minimalistic-bold-duotone"></iconify-icon> HD Download
          </button>
        </div>
      </div>

      <div class="studio-grid">
        <div class="studio-stage stagger-in" style="gap:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;width:100%;font-size:0.78rem;color:var(--text-secondary);">
            <span>Canvas Aspect Ratio: <strong id="col-ratio-badge" style="color:var(--soft-gold);">1:1 • 1800×1800px HD</strong></span>
          </div>
          <div id="col-board-wrap" style="position:relative;width:min(540px,100%);aspect-ratio:1/1;border-radius:20px;overflow:hidden;box-shadow:0 24px 60px -18px rgba(0,0,0,0.8);">
            <div id="col-board" style="position:relative;width:100%;height:100%;"></div>
          </div>
          <div style="font-size:0.78rem;color:var(--text-secondary);">
            Tip: Click a cell to select • Drag inside cell to pan • Drop another photo or use Swap Mode to exchange cells.
          </div>
        </div>

        <aside class="studio-panel stagger-in">
          <h3 style="margin:0;font-family:var(--font-heading);font-size:0.88rem;letter-spacing:0.1em;text-transform:uppercase;">Aspect Ratio</h3>
          <div class="segmented-group" id="col-ratio-group">
            <div class="seg-indicator"></div>
            ${COLLAGE_RATIOS.map(r => `
              <button class="seg-btn" data-ratio="${r.id}" type="button">${r.label}</button>
            `).join('')}
          </div>

          <hr class="soft-divider" style="margin:2px 0;" />

          <h3 style="margin:0;font-family:var(--font-heading);font-size:0.88rem;letter-spacing:0.1em;text-transform:uppercase;">16 Layouts</h3>
          <div id="col-layouts" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;max-height:175px;overflow-y:auto;"></div>

          <hr class="soft-divider" style="margin:2px 0;" />

          <h3 style="margin:0;font-family:var(--font-heading);font-size:0.88rem;letter-spacing:0.1em;text-transform:uppercase;">Collage Photos (<span id="col-photo-count">4</span>/9)</h3>
          <div id="col-photo-tray" style="display:flex;flex-wrap:wrap;gap:6px;"></div>

          <hr class="soft-divider" style="margin:2px 0;" />

          <div class="slider-field">
            <div class="slider-header"><span>Selected Cell Zoom</span><span class="slider-val" id="col-zoom-v">1.0x</span></div>
            <input id="col-cell-zoom" class="pf-range" type="range" min="100" max="260" value="100" />
          </div>
          <div class="slider-field">
            <div class="slider-header"><span>Spacing</span><span class="slider-val" id="col-sp-v">14px</span></div>
            <input id="col-spacing" class="pf-range" type="range" min="0" max="40" value="14" />
          </div>
          <div class="slider-field">
            <div class="slider-header"><span>Corner Radius</span><span class="slider-val" id="col-rad-v">18px</span></div>
            <input id="col-radius" class="pf-range" type="range" min="0" max="48" value="18" />
          </div>
          <div class="slider-field">
            <div class="slider-header"><span>Border Width</span><span class="slider-val" id="col-bw-v">2px</span></div>
            <input id="col-border" class="pf-range" type="range" min="0" max="14" value="2" />
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <label style="font-size:0.78rem;">Border <input id="col-border-color" type="color" value="#d4af37" style="width:32px;height:24px;border:0;background:none;vertical-align:middle;" /></label>
            <label style="font-size:0.78rem;">Bg 1 <input id="col-bg1" type="color" value="#1a0a24" style="width:32px;height:24px;border:0;background:none;vertical-align:middle;" /></label>
            <label style="font-size:0.78rem;">Bg 2 <input id="col-bg2" type="color" value="#4a0e4e" style="width:32px;height:24px;border:0;background:none;vertical-align:middle;" /></label>
            <label class="pf-switch"><input id="col-bg-grad" type="checkbox" checked /><span>Gradient</span></label>
          </div>
        </aside>
      </div>
    </section>
  `;

  const boardWrap = root.querySelector('#col-board-wrap');
  const board = root.querySelector('#col-board');
  const ratioGroup = root.querySelector('#col-ratio-group');
  const ratioBadge = root.querySelector('#col-ratio-badge');
  const layoutsEl = root.querySelector('#col-layouts');
  const trayEl = root.querySelector('#col-photo-tray');
  const countEl = root.querySelector('#col-photo-count');
  const swapBtn = root.querySelector('#col-swap-mode');
  const zoomEl = root.querySelector('#col-cell-zoom');
  const spacingEl = root.querySelector('#col-spacing');
  const radiusEl = root.querySelector('#col-radius');
  const borderEl = root.querySelector('#col-border');

  let swapMode = false;

  const renderTray = () => {
    const col = store.state.collage;
    countEl.textContent = String(col.photos.length);
    trayEl.innerHTML = col.photos.map((p, idx) => `
      <div class="col-tray-item" data-idx="${idx}" draggable="true" style="position:relative;width:48px;height:48px;border-radius:10px;overflow:hidden;border:1.5px solid var(--border-gold);cursor:pointer;">
        <canvas width="48" height="48" style="width:100%;height:100%;display:block;"></canvas>
        ${col.photos.length > 2 ? `<button class="col-rem-photo" data-rem="${idx}" type="button" style="position:absolute;top:1px;right:1px;width:16px;height:16px;border-radius:50%;border:0;background:rgba(0,0,0,0.75);color:#fff;font-size:10px;line-height:1;cursor:pointer;">×</button>` : ''}
      </div>
    `).join('');

    trayEl.querySelectorAll('.col-tray-item').forEach((item, idx) => {
      const cv = item.querySelector('canvas');
      cv.getContext('2d').drawImage(col.photos[idx].canvas, 0, 0, 48, 48);
      item.addEventListener('click', e => {
        if (e.target.closest('.col-rem-photo')) return;
        col.slots[selectedSlot].photoIndex = idx;
        renderBoard();
      });
      item.addEventListener('dragstart', e => {
        e.dataTransfer.setData('text/plain', `photo:${idx}`);
      });
    });

    trayEl.querySelectorAll('.col-rem-photo').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const rIdx = Number(btn.dataset.rem);
        if (col.photos.length <= 2) return;
        col.photos.splice(rIdx, 1);
        col.slots.forEach(s => { s.photoIndex = s.photoIndex % col.photos.length; });
        renderTray();
        renderBoard();
      });
    });
  };

  const renderLayoutButtons = () => {
    const col = store.state.collage;
    layoutsEl.innerHTML = COLLAGE_LAYOUTS.map(l => `
      <button class="pf-chip ${l.id === col.layoutId ? 'is-active' : ''}" data-layout="${l.id}" type="button" style="padding:6px 4px;font-size:0.7rem;text-align:center;">
        ${l.name}
      </button>
    `).join('');

    layoutsEl.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        const flipState = window.Flip ? window.Flip.getState(board.querySelectorAll('.col-cell')) : null;
        col.layoutId = btn.dataset.layout;
        selectedSlot = 0;
        renderLayoutButtons();
        renderBoard();
        if (flipState && window.Flip) {
          window.Flip.from(flipState, { duration: 0.45, ease: 'power3.out', stagger: 0.025 });
        }
      });
    });
  };

  const syncSliders = () => {
    const col = store.state.collage;
    const slot = col.slots[selectedSlot] || col.slots[0];
    zoomEl.value = Math.round((slot.zoom || 1) * 100);
    root.querySelector('#col-zoom-v').textContent = `${(slot.zoom || 1).toFixed(1)}x`;
    spacingEl.value = col.spacing;
    root.querySelector('#col-sp-v').textContent = `${col.spacing}px`;
    radiusEl.value = col.radius;
    root.querySelector('#col-rad-v').textContent = `${col.radius}px`;
    borderEl.value = col.borderWidth;
    root.querySelector('#col-bw-v').textContent = `${col.borderWidth}px`;
    root.querySelectorAll('.pf-range').forEach(syncRangeFill);
  };

  const renderRatioButtons = () => {
    const activeId = store.state.collage.aspectRatio || '1:1';
    ratioGroup.querySelectorAll('.seg-btn').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.ratio === activeId);
    });
    updateSegmentedIndicator(ratioGroup);
  };

  ratioGroup.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const flipState = window.Flip ? window.Flip.getState(board.querySelectorAll('.col-cell')) : null;
      store.state.collage.aspectRatio = btn.dataset.ratio;
      renderRatioButtons();
      renderBoard();
      if (flipState && window.Flip) {
        window.Flip.from(flipState, { duration: 0.42, ease: 'power3.out', stagger: 0.02 });
      }
    });
  });

  const renderBoard = () => {
    const col = store.state.collage;
    const layout = COLLAGE_LAYOUTS.find(l => l.id === col.layoutId) || COLLAGE_LAYOUTS[6];
    const ratioObj = COLLAGE_RATIOS.find(r => r.id === col.aspectRatio) || COLLAGE_RATIOS[0];

    boardWrap.style.aspectRatio = ratioObj.css;
    if (ratioObj.w >= ratioObj.h) {
      boardWrap.style.width = 'min(560px, 100%)';
    } else {
      const fittedW = Math.round(520 * (ratioObj.w / ratioObj.h));
      boardWrap.style.width = `min(${fittedW}px, 100%)`;
    }
    if (ratioBadge) {
      ratioBadge.textContent = `${ratioObj.label} • ${ratioObj.w}×${ratioObj.h}px HD`;
    }

    board.style.background = col.bgMode === 'gradient'
      ? `linear-gradient(135deg, ${col.bgGrad1}, ${col.bgGrad2})`
      : col.bgGrad1;

    const pad = col.spacing;
    board.innerHTML = layout.cells.map((cell, idx) => {
      const [nx, ny, nw, nh] = cell;
      const slot = col.slots[idx] || { photoIndex: idx % col.photos.length, panX: 0, panY: 0, zoom: 1 };
      const isSel = idx === selectedSlot;
      const isSwapSrc = idx === swapSourceSlot;
      return `
        <div class="col-cell cursor-grab" data-slot="${idx}" data-flip-id="cell-${idx}" style="
          position:absolute;
          left:calc(${nx * 100}% + ${pad / 2}px);
          top:calc(${ny * 100}% + ${pad / 2}px);
          width:calc(${nw * 100}% - ${pad}px);
          height:calc(${nh * 100}% - ${pad}px);
          border-radius:${col.radius}px;
          border:${col.borderWidth}px solid ${isSwapSrc ? '#FF00A8' : isSel ? '#F9E2AF' : col.borderColor};
          overflow:hidden;
          box-shadow:${isSel ? '0 0 0 2px var(--gold), 0 10px 24px rgba(0,0,0,0.45)' : '0 8px 20px rgba(0,0,0,0.35)'};
          touch-action:none;
        ">
          <canvas class="col-cell-canvas" style="width:100%;height:100%;display:block;pointer-events:none;"></canvas>
        </div>
      `;
    }).join('');

    // Paint each cell canvas
    board.querySelectorAll('.col-cell').forEach((cellEl, idx) => {
      const cv = cellEl.querySelector('canvas');
      const rect = cellEl.getBoundingClientRect();
      const w = Math.max(120, Math.round(rect.width || 240));
      const h = Math.max(120, Math.round(rect.height || 240));
      cv.width = w;
      cv.height = h;
      const slot = col.slots[idx];
      const photo = col.photos[slot.photoIndex % col.photos.length];
      if (photo) {
        drawCoverImage(cv.getContext('2d'), photo.canvas, 0, 0, w, h, slot.panX, slot.panY, slot.zoom);
      }

      // Pan inside cell or Swap Mode
      let dragging = false;
      let startX = 0, startY = 0, startPanX = 0, startPanY = 0;

      cellEl.addEventListener('pointerdown', e => {
        if (swapMode) {
          if (swapSourceSlot === null) {
            swapSourceSlot = idx;
            showToast(`Select target cell to swap with Cell #${idx + 1}`, 'solar:refresh-bold-duotone', 1500);
          } else {
            const tmp = col.slots[swapSourceSlot].photoIndex;
            col.slots[swapSourceSlot].photoIndex = col.slots[idx].photoIndex;
            col.slots[idx].photoIndex = tmp;
            swapSourceSlot = null;
            showToast('Photos swapped!');
          }
          renderBoard();
          return;
        }
        selectedSlot = idx;
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        startPanX = slot.panX;
        startPanY = slot.panY;
        cellEl.classList.remove('cursor-grab');
        cellEl.classList.add('cursor-grabbing');
        cellEl.setPointerCapture(e.pointerId);
        syncSliders();
        board.querySelectorAll('.col-cell').forEach((c, ci) => {
          c.style.borderColor = ci === idx ? '#F9E2AF' : col.borderColor;
        });
      });

      cellEl.addEventListener('pointermove', e => {
        if (!dragging) return;
        const dx = (e.clientX - startX) / Math.max(80, cellEl.clientWidth);
        const dy = (e.clientY - startY) / Math.max(80, cellEl.clientHeight);
        slot.panX = Math.max(-1, Math.min(1, startPanX + dx));
        slot.panY = Math.max(-1, Math.min(1, startPanY + dy));
        const ctx = cv.getContext('2d');
        ctx.clearRect(0, 0, cv.width, cv.height);
        drawCoverImage(ctx, photo.canvas, 0, 0, cv.width, cv.height, slot.panX, slot.panY, slot.zoom);
      });

      cellEl.addEventListener('pointerup', () => {
        dragging = false;
        cellEl.classList.remove('cursor-grabbing');
        cellEl.classList.add('cursor-grab');
      });

      // Drag photo from tray onto cell
      cellEl.addEventListener('dragover', e => e.preventDefault());
      cellEl.addEventListener('drop', e => {
        e.preventDefault();
        const raw = e.dataTransfer.getData('text/plain');
        if (raw.startsWith('photo:')) {
          slot.photoIndex = Number(raw.split(':')[1]) % col.photos.length;
          renderBoard();
        }
      });
    });

    syncSliders();
  };

  // Controls listeners
  zoomEl.addEventListener('input', () => {
    const slot = store.state.collage.slots[selectedSlot];
    if (!slot) return;
    slot.zoom = Number(zoomEl.value) / 100;
    syncRangeFill(zoomEl);
    renderBoard();
  });
  spacingEl.addEventListener('input', () => {
    store.state.collage.spacing = Number(spacingEl.value);
    syncRangeFill(spacingEl);
    renderBoard();
  });
  radiusEl.addEventListener('input', () => {
    store.state.collage.radius = Number(radiusEl.value);
    syncRangeFill(radiusEl);
    renderBoard();
  });
  borderEl.addEventListener('input', () => {
    store.state.collage.borderWidth = Number(borderEl.value);
    syncRangeFill(borderEl);
    renderBoard();
  });

  root.querySelector('#col-border-color').addEventListener('input', e => {
    store.state.collage.borderColor = e.target.value;
    renderBoard();
  });
  root.querySelector('#col-bg1').addEventListener('input', e => {
    store.state.collage.bgGrad1 = e.target.value;
    renderBoard();
  });
  root.querySelector('#col-bg2').addEventListener('input', e => {
    store.state.collage.bgGrad2 = e.target.value;
    renderBoard();
  });
  root.querySelector('#col-bg-grad').addEventListener('change', e => {
    store.state.collage.bgMode = e.target.checked ? 'gradient' : 'solid';
    renderBoard();
  });

  swapBtn.addEventListener('click', () => {
    swapMode = !swapMode;
    swapSourceSlot = null;
    swapBtn.textContent = swapMode ? 'Swap Mode: ON (Click 2 cells)' : 'Swap Mode: Off';
    swapBtn.classList.toggle('pf-btn-primary', swapMode);
    renderBoard();
  });

  root.querySelector('#col-add-photos').addEventListener('change', async e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const col = store.state.collage;
    for (const f of files) {
      if (col.photos.length >= 9) break;
      const c = await fileToCanvas(f, 1400);
      col.photos.push({ id: `u_${Date.now()}_${Math.random()}`, name: f.name, canvas: c });
    }
    showToast(`Collage now has ${col.photos.length} photos`);
    renderTray();
    renderBoard();
  });

  // HD Collage Export (respects chosen Aspect Ratio)
  const exportCollageHD = () => {
    const col = store.state.collage;
    const layout = COLLAGE_LAYOUTS.find(l => l.id === col.layoutId) || COLLAGE_LAYOUTS[6];
    const ratioObj = COLLAGE_RATIOS.find(r => r.id === col.aspectRatio) || COLLAGE_RATIOS[0];
    const outW = ratioObj.w;
    const outH = ratioObj.h;
    const scale = Math.min(outW, outH) / 540;
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext('2d');

    if (col.bgMode === 'gradient') {
      const g = ctx.createLinearGradient(0, 0, outW, outH);
      g.addColorStop(0, col.bgGrad1);
      g.addColorStop(1, col.bgGrad2);
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = col.bgGrad1;
    }
    ctx.fillRect(0, 0, outW, outH);

    const pad = col.spacing * scale;
    const rad = col.radius * scale;
    const bw = col.borderWidth * scale;

    layout.cells.forEach(([nx, ny, nw, nh], idx) => {
      const dx = nx * outW + pad / 2;
      const dy = ny * outH + pad / 2;
      const dw = nw * outW - pad;
      const dh = nh * outH - pad;
      const slot = col.slots[idx] || { photoIndex: idx % col.photos.length, panX: 0, panY: 0, zoom: 1 };
      const photo = col.photos[slot.photoIndex % col.photos.length];
      if (!photo) return;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(dx, dy, dw, dh, rad);
      ctx.clip();
      drawCoverImage(ctx, photo.canvas, dx, dy, dw, dh, slot.panX, slot.panY, slot.zoom);
      ctx.restore();

      if (bw > 0) {
        ctx.save();
        ctx.strokeStyle = col.borderColor;
        ctx.lineWidth = bw;
        ctx.beginPath();
        ctx.roundRect(dx, dy, dw, dh, rad);
        ctx.stroke();
        ctx.restore();
      }
    });

    openExportModal(out, `pixelforge-collage-${col.layoutId}-${ratioObj.id.replace(':', 'x')}`);
  };

  root.querySelector('#col-export-hd').addEventListener('click', exportCollageHD);
  window.addEventListener('pf:quick-save', exportCollageHD);

  const onResize = () => {
    updateSegmentedIndicator(ratioGroup);
    renderBoard();
  };
  window.addEventListener('resize', onResize);

  cleanupLocal.push(
    () => window.removeEventListener('pf:quick-save', exportCollageHD),
    () => window.removeEventListener('resize', onResize)
  );
  onCleanup(destroy);

  renderTray();
  renderLayoutButtons();
  requestAnimationFrame(() => {
    renderRatioButtons();
    renderBoard();
  });
}

export function destroy() {
  cleanupLocal.forEach(fn => { try { fn(); } catch {} });
  cleanupLocal = [];
}
