/**
 * PixelForge 110+ Filters Studio (#/filters)
 * - 8 categories + All + Favorites (localStorage)
 * - Live preview thumbnails rendered on downscaled user photo
 * - 0-100% intensity slider, search bar, export
 */
import { store, fileToCanvas, showToast, syncRangeFill } from '../store.js';
import { editorHistory } from '../history.js';
import { FILTERS, FILTER_CATEGORIES, applyAdjustmentsAndFilter } from '../filters.js';
import { renderEditorPipeline, openExportModal } from '../export.js';

let cleanupLocal = [];

export async function mount(root, { onCleanup }) {
  cleanupLocal = [];
  let activeCategory = 'All';
  let searchQuery = '';
  let cancelThumbRun = false;

  root.innerHTML = `
    <section class="workspace-page">
      <div class="mini-hero stagger-in">
        <div class="mini-hero-title-group">
          <div class="mini-hero-icon"><iconify-icon icon="solar:pallete-2-bold-duotone"></iconify-icon></div>
          <div>
            <h1>110+ Filter Studio</h1>
            <p>Live thumbnails generated on your own photo across 8 studio collections — 100% client-side.</p>
          </div>
        </div>
        <div class="mini-hero-actions">
          <button id="flt-clear-btn" class="pf-btn pf-btn-sm" type="button">Original</button>
          <label class="pf-btn pf-btn-sm" style="cursor:pointer;">
            <iconify-icon icon="solar:upload-minimalistic-bold-duotone"></iconify-icon> Upload
            <input id="flt-file-input" type="file" accept="image/*" hidden />
          </label>
          <button id="flt-export-btn" class="pf-btn pf-btn-primary pf-btn-sm" type="button">
            <iconify-icon icon="solar:download-minimalistic-bold-duotone"></iconify-icon> Export
          </button>
        </div>
      </div>

      <div class="studio-grid">
        <div class="studio-stage stagger-in" style="justify-content:flex-start;gap:16px;">
          <canvas id="flt-main-canvas" style="max-height:460px;border-radius:var(--radius-md);box-shadow:0 20px 50px -18px rgba(0,0,0,0.75);"></canvas>
          <div style="width:100%;max-width:520px;" class="slider-field">
            <div class="slider-header">
              <span>Filter Intensity (<strong id="flt-active-name" style="color:var(--gold);">None</strong>)</span>
              <span class="slider-val" id="flt-int-val">100%</span>
            </div>
            <input id="flt-intensity" class="pf-range" type="range" min="0" max="100" value="100" />
          </div>
        </div>

        <aside class="studio-panel stagger-in" style="max-height:760px;">
          <input id="flt-search" class="pf-input" type="search" placeholder="Search 110 filters (e.g., Haldi Glow, Noir, Teal)..." />
          <div class="chip-row" id="flt-cats" style="max-height:110px;overflow-y:auto;"></div>
          <hr class="soft-divider" style="margin:4px 0;" />
          <div id="flt-count-bar" style="font-size:0.76rem;color:var(--text-secondary);">Showing 110 filters</div>
          <div id="flt-grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;overflow-y:auto;max-height:470px;padding-right:4px;"></div>
        </aside>
      </div>
    </section>
  `;

  const mainCanvas = root.querySelector('#flt-main-canvas');
  const intensityEl = root.querySelector('#flt-intensity');
  const intValEl = root.querySelector('#flt-int-val');
  const activeNameEl = root.querySelector('#flt-active-name');
  const searchEl = root.querySelector('#flt-search');
  const catsEl = root.querySelector('#flt-cats');
  const gridEl = root.querySelector('#flt-grid');
  const countBar = root.querySelector('#flt-count-bar');

  const thumbCache = new Map();
  let thumbSourceKey = null;

  const getDownscaledThumbBase = () => {
    const ed = store.state.editor;
    const base = renderEditorPipeline(ed, { maxEdge: 120, includeEdits: false, includeOverlays: false });
    return base;
  };

  const renderMainPreview = () => {
    const ed = store.state.editor;
    const out = renderEditorPipeline(ed, { maxEdge: 880, includeEdits: true, includeOverlays: true });
    if (!out) return;
    mainCanvas.width = out.width;
    mainCanvas.height = out.height;
    mainCanvas.getContext('2d').drawImage(out, 0, 0);

    const activeId = ed.activeFilter.id;
    const fObj = FILTERS.find(f => f.id === activeId);
    activeNameEl.textContent = fObj ? fObj.name : 'Original';
    intensityEl.value = ed.activeFilter.intensity ?? 100;
    intValEl.textContent = `${intensityEl.value}%`;
    syncRangeFill(intensityEl);

    gridEl.querySelectorAll('.flt-card').forEach(card => {
      card.classList.toggle('is-active-filter', card.dataset.id === activeId);
      card.style.borderColor = card.dataset.id === activeId ? 'var(--gold)' : 'var(--border-soft)';
      card.style.boxShadow = card.dataset.id === activeId ? '0 0 18px var(--glow-gold)' : 'none';
    });
  };

  const renderCategories = () => {
    const favCount = store.state.favorites.length;
    catsEl.innerHTML = FILTER_CATEGORIES.map(cat => {
      const count = cat === 'All' ? FILTERS.length : cat === 'Favorites' ? favCount : FILTERS.filter(f => f.category === cat).length;
      return `<button class="pf-chip ${cat === activeCategory ? 'is-active' : ''}" data-cat="${cat}" type="button">${cat} (${count})</button>`;
    }).join('');
    catsEl.querySelectorAll('.pf-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat;
        renderCategories();
        renderFilterGrid();
      });
    });
  };

  const getFilteredList = () => {
    const favs = new Set(store.state.favorites);
    const q = searchQuery.trim().toLowerCase();
    return FILTERS.filter(f => {
      if (activeCategory === 'Favorites' && !favs.has(f.id)) return false;
      if (activeCategory !== 'All' && activeCategory !== 'Favorites' && f.category !== activeCategory) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.category.toLowerCase().includes(q)) return false;
      return true;
    });
  };

  const renderFilterGrid = () => {
    cancelThumbRun = true;
    const list = getFilteredList();
    const favs = new Set(store.state.favorites);
    const activeId = store.state.editor.activeFilter.id;
    countBar.textContent = `Showing ${list.length} of ${FILTERS.length} studio filters`;

    gridEl.innerHTML = list.map(f => {
      const isFav = favs.has(f.id);
      const isAct = f.id === activeId;
      return `
        <div class="flt-card" data-id="${f.id}" style="position:relative;border-radius:12px;overflow:hidden;border:1.5px solid ${isAct ? 'var(--gold)' : 'var(--border-soft)'};background:var(--surface-1);cursor:pointer;transition:transform 0.2s ease,border-color 0.2s ease;">
          <canvas class="flt-thumb" data-thumb-id="${f.id}" width="110" height="82" style="width:100%;height:78px;object-fit:cover;display:block;"></canvas>
          <div style="padding:6px 8px;display:flex;align-items:center;justify-content:space-between;gap:4px;">
            <span style="font-size:0.74rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${f.name}</span>
            <button class="flt-fav-btn" data-fav-id="${f.id}" type="button" title="Toggle Favorite" style="background:none;border:0;padding:2px;cursor:pointer;color:${isFav ? 'var(--gold)' : 'var(--text-muted)'};font-size:0.95rem;">
              <iconify-icon icon="${isFav ? 'solar:star-bold' : 'solar:star-line-duotone'}"></iconify-icon>
            </button>
          </div>
        </div>
      `;
    }).join('');

    gridEl.querySelectorAll('.flt-card').forEach(card => {
      card.addEventListener('click', e => {
        if (e.target.closest('.flt-fav-btn')) return;
        const id = card.dataset.id;
        store.updateEditor(ed => {
          ed.activeFilter.id = id;
        }, `Filter: ${id}`);
      });
    });

    gridEl.querySelectorAll('.flt-fav-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        store.toggleFavoriteFilter(btn.dataset.favId);
        renderCategories();
        renderFilterGrid();
      });
    });

    // Progressive batch thumbnail rendering on user's downscaled photo
    const baseThumb = getDownscaledThumbBase();
    const curKey = `${store.state.editor.fileName}_${store.state.editor.sourceCanvas.width}_${store.state.editor.sourceCanvas.height}`;
    if (thumbSourceKey !== curKey) {
      thumbCache.clear();
      thumbSourceKey = curKey;
    }

    cancelThumbRun = false;
    const canvases = Array.from(gridEl.querySelectorAll('.flt-thumb'));
    let idx = 0;

    const processBatch = () => {
      if (cancelThumbRun || idx >= canvases.length) return;
      const end = Math.min(canvases.length, idx + 8);
      for (; idx < end; idx++) {
        const cv = canvases[idx];
        const fid = cv.dataset.thumbId;
        if (!baseThumb) continue;
        cv.width = baseThumb.width;
        cv.height = baseThumb.height;
        const cctx = cv.getContext('2d');
        if (thumbCache.has(fid)) {
          cctx.putImageData(thumbCache.get(fid), 0, 0);
        } else {
          cctx.drawImage(baseThumb, 0, 0);
          applyAdjustmentsAndFilter(cv, null, { id: fid, intensity: 100 });
          try {
            thumbCache.set(fid, cctx.getImageData(0, 0, cv.width, cv.height));
          } catch {}
        }
      }
      if (idx < canvases.length) {
        requestAnimationFrame(processBatch);
      }
    };
    requestAnimationFrame(processBatch);
  };

  intensityEl.addEventListener('input', () => {
    store.state.editor.activeFilter.intensity = Number(intensityEl.value);
    intValEl.textContent = `${intensityEl.value}%`;
    syncRangeFill(intensityEl);
    renderMainPreview();
  });
  intensityEl.addEventListener('change', () => {
    editorHistory.push(store.state.editor, 'Filter Intensity');
  });

  searchEl.addEventListener('input', () => {
    searchQuery = searchEl.value;
    renderFilterGrid();
  });

  root.querySelector('#flt-clear-btn').addEventListener('click', () => {
    store.updateEditor(ed => {
      ed.activeFilter = { id: 'none', intensity: 100 };
    }, 'Clear Filter');
    showToast('Filter cleared');
  });

  root.querySelector('#flt-file-input').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const c = await fileToCanvas(file);
    store.loadEditorImage(c, file.name, true);
    thumbCache.clear();
    renderFilterGrid();
    showToast(`Loaded ${file.name}`);
  });

  const triggerExport = () => {
    const full = renderEditorPipeline(store.state.editor, { includeEdits: true, includeOverlays: true });
    openExportModal(full, store.state.editor.fileName);
  };
  root.querySelector('#flt-export-btn').addEventListener('click', triggerExport);
  window.addEventListener('pf:quick-save', triggerExport);

  const unsub = store.subscribe((_, topic) => {
    if (topic === 'editor' || topic === 'all') renderMainPreview();
  });

  cleanupLocal.push(
    () => { cancelThumbRun = true; },
    () => window.removeEventListener('pf:quick-save', triggerExport),
    unsub
  );
  onCleanup(destroy);

  renderCategories();
  renderMainPreview();
  renderFilterGrid();
}

export function destroy() {
  cleanupLocal.forEach(fn => { try { fn(); } catch {} });
  cleanupLocal = [];
}
