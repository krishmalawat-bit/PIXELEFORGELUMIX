/**
 * PixelForge Text, Stickers & Watermark Studio (#/text)
 * - Text: font, size, color, shadow, drag/resize/rotate on canvas
 * - Stickers: emoji + vector shapes
 * - Watermark: text or custom logo upload + opacity
 */
import { store, fileToCanvas, showToast, syncRangeFill } from '../store.js';
import { editorHistory } from '../history.js';
import { renderEditorPipeline, openExportModal } from '../export.js';

let cleanupLocal = [];

const EMOJIS = ['✨', '🔥', '👑', '💫', '❤️', '🌸', '🎉', '📸', '🦋', '☀️', '💎', '🏆'];
const SHAPES = [
  ['star', 'Star'],
  ['circle', 'Circle'],
  ['diamond', 'Diamond'],
  ['heart', 'Heart'],
  ['badge', 'Badge']
];

export async function mount(root, { onCleanup }) {
  cleanupLocal = [];
  let selectedIdx = store.state.editor.overlays.length ? 0 : -1;

  root.innerHTML = `
    <section class="workspace-page">
      <div class="mini-hero stagger-in">
        <div class="mini-hero-title-group">
          <div class="mini-hero-icon"><iconify-icon icon="solar:text-field-focus-bold-duotone"></iconify-icon></div>
          <div>
            <h1>Text, Stickers &amp; Watermark</h1>
            <p>Drag layers directly on the canvas, resize, rotate, and brand with custom watermarks.</p>
          </div>
        </div>
        <div class="mini-hero-actions">
          <button id="tx-undo" class="pf-btn pf-btn-sm" type="button">Undo</button>
          <button id="tx-clear" class="pf-btn pf-btn-sm" type="button">Clear Layers</button>
          <button id="tx-export" class="pf-btn pf-btn-primary pf-btn-sm" type="button">
            <iconify-icon icon="solar:download-minimalistic-bold-duotone"></iconify-icon> Export
          </button>
        </div>
      </div>

      <div class="studio-grid">
        <div class="studio-stage stagger-in" style="gap:10px;">
          <div style="font-size:0.78rem;color:var(--text-secondary);">Click a layer to select • Drag on canvas to reposition • Use sliders to scale &amp; rotate</div>
          <canvas id="tx-canvas" class="cursor-grab" style="max-height:540px;border-radius:var(--radius-md);box-shadow:0 20px 50px -18px rgba(0,0,0,0.75);touch-action:none;"></canvas>
        </div>

        <aside class="studio-panel stagger-in">
          <h3 style="margin:0;font-family:var(--font-heading);font-size:0.88rem;letter-spacing:0.1em;text-transform:uppercase;">Add Text</h3>
          <div style="display:flex;gap:8px;">
            <input id="tx-new-text" class="pf-input" type="text" value="Aurelia Studio" placeholder="Enter text..." />
            <button id="tx-add-text" class="pf-btn pf-btn-primary pf-btn-sm" type="button">Add</button>
          </div>

          <h3 style="margin:4px 0 0;font-family:var(--font-heading);font-size:0.88rem;letter-spacing:0.1em;text-transform:uppercase;">Stickers</h3>
          <div class="chip-row">
            ${EMOJIS.map(em => `<button class="pf-chip tx-emoji-btn" data-emoji="${em}" type="button" style="font-size:1.05rem;padding:5px 9px;">${em}</button>`).join('')}
          </div>
          <div class="chip-row">
            ${SHAPES.map(([id, label]) => `<button class="pf-chip tx-shape-btn" data-shape="${id}" type="button">${label}</button>`).join('')}
          </div>

          <hr class="soft-divider" />

          <h3 style="margin:0;font-family:var(--font-heading);font-size:0.88rem;letter-spacing:0.1em;text-transform:uppercase;">Watermark</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="tx-add-wm-text" class="pf-btn pf-btn-sm" type="button">© Text Watermark</button>
            <label class="pf-btn pf-btn-sm" style="cursor:pointer;">
              Logo PNG
              <input id="tx-wm-logo-input" type="file" accept="image/*" hidden />
            </label>
          </div>

          <hr class="soft-divider" />

          <div id="tx-inspector" style="display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:0.82rem;color:var(--text-muted);">Select or add a layer to edit font, size, color, shadow &amp; rotation.</div>
          </div>
        </aside>
      </div>
    </section>
  `;

  const canvas = root.querySelector('#tx-canvas');
  const inspector = root.querySelector('#tx-inspector');
  let baseCanvas = null;

  const refreshBase = () => {
    baseCanvas = renderEditorPipeline(store.state.editor, { maxEdge: 900, includeEdits: true, includeOverlays: false });
  };

  const renderStage = () => {
    if (!baseCanvas) refreshBase();
    if (!baseCanvas) return;
    canvas.width = baseCanvas.width;
    canvas.height = baseCanvas.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(baseCanvas, 0, 0);

    const overlays = store.state.editor.overlays;
    // Draw overlays using export helper via renderEditorPipeline on base? Better: draw directly so selection box shows!
    import('../export.js').then(({ drawOverlays }) => {
      ctx.drawImage(baseCanvas, 0, 0);
      drawOverlays(ctx, canvas.width, canvas.height, overlays);

      if (selectedIdx >= 0 && overlays[selectedIdx]) {
        const item = overlays[selectedIdx];
        const px = item.x * canvas.width;
        const py = item.y * canvas.height;
        ctx.save();
        ctx.translate(px, py);
        if (item.rotation) ctx.rotate((item.rotation * Math.PI) / 180);
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        const boxW = item.type === 'sticker' ? (item.size || 0.14) * canvas.height * 1.2 : Math.max(120, canvas.width * 0.28);
        const boxH = item.type === 'sticker' ? (item.size || 0.14) * canvas.height * 1.2 : Math.max(46, (item.fontSize || 0.06) * canvas.height * 1.6);
        ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
        ctx.restore();
      }
    });
  };

  const renderInspector = () => {
    const overlays = store.state.editor.overlays;
    const item = overlays[selectedIdx];
    if (!item) {
      inspector.innerHTML = `<div style="font-size:0.82rem;color:var(--text-muted);">No layer selected. Add text, sticker, or watermark above.</div>`;
      return;
    }
    const isText = item.type === 'text' || item.type === 'watermark-text';
    inspector.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:0.82rem;color:var(--soft-gold);">Selected Layer #${selectedIdx + 1}</strong>
        <button id="tx-del-layer" class="pf-btn pf-btn-sm" type="button" style="color:#ff7b9c;">Delete</button>
      </div>
      ${isText ? `
        <input id="tx-edit-str" class="pf-input" type="text" value="${(item.text || '').replace(/"/g, '&quot;')}" />
        <select id="tx-edit-font" class="pf-select">
          ${[
            ['Plus Jakarta Sans, sans-serif', 'Plus Jakarta Sans'],
            ['Playfair Display, serif', 'Playfair Display'],
            ['Montserrat, sans-serif', 'Montserrat'],
            ['Georgia, serif', 'Georgia Serif'],
            ['Courier New, monospace', 'Monospace']
          ].map(([val, lbl]) => `<option value="${val}" ${item.fontFamily === val ? 'selected' : ''}>${lbl}</option>`).join('')}
        </select>
        <div style="display:flex;align-items:center;gap:10px;">
          <label style="font-size:0.78rem;">Color</label>
          <input id="tx-edit-color" type="color" value="${item.color || '#F9E2AF'}" style="width:40px;height:30px;border:0;background:none;cursor:pointer;" />
          <label class="pf-switch" style="margin-left:auto;">
            <input id="tx-edit-shadow" type="checkbox" ${item.shadow ? 'checked' : ''} />
            <span>Shadow</span>
          </label>
        </div>
      ` : ''}
      <div class="slider-field">
        <div class="slider-header"><span>Size</span><span class="slider-val" id="tx-sz-v">${Math.round((isText ? item.fontSize : item.size) * 100)}%</span></div>
        <input id="tx-edit-size" class="pf-range" type="range" min="3" max="35" value="${Math.round((isText ? item.fontSize : item.size) * 100)}" />
      </div>
      <div class="slider-field">
        <div class="slider-header"><span>Rotate</span><span class="slider-val" id="tx-rot-v">${item.rotation || 0}°</span></div>
        <input id="tx-edit-rot" class="pf-range" type="range" min="-180" max="180" value="${item.rotation || 0}" />
      </div>
      <div class="slider-field">
        <div class="slider-header"><span>Opacity</span><span class="slider-val" id="tx-op-v">${Math.round((item.opacity ?? 1) * 100)}%</span></div>
        <input id="tx-edit-op" class="pf-range" type="range" min="10" max="100" value="${Math.round((item.opacity ?? 1) * 100)}" />
      </div>
    `;

    inspector.querySelectorAll('.pf-range').forEach(syncRangeFill);

    inspector.querySelector('#tx-del-layer').addEventListener('click', () => {
      store.updateEditor(ed => {
        ed.overlays.splice(selectedIdx, 1);
      }, 'Delete Layer');
      selectedIdx = store.state.editor.overlays.length - 1;
      renderInspector();
      renderStage();
    });

    if (isText) {
      inspector.querySelector('#tx-edit-str').addEventListener('input', e => {
        item.text = e.target.value;
        renderStage();
      });
      inspector.querySelector('#tx-edit-font').addEventListener('change', e => {
        item.fontFamily = e.target.value;
        editorHistory.push(store.state.editor, 'Change Font');
        renderStage();
      });
      inspector.querySelector('#tx-edit-color').addEventListener('input', e => {
        item.color = e.target.value;
        renderStage();
      });
      inspector.querySelector('#tx-edit-shadow').addEventListener('change', e => {
        item.shadow = e.target.checked;
        editorHistory.push(store.state.editor, 'Toggle Shadow');
        renderStage();
      });
    }

    inspector.querySelector('#tx-edit-size').addEventListener('input', e => {
      const v = Number(e.target.value) / 100;
      if (isText) item.fontSize = v;
      else item.size = v;
      inspector.querySelector('#tx-sz-v').textContent = `${e.target.value}%`;
      syncRangeFill(e.target);
      renderStage();
    });
    inspector.querySelector('#tx-edit-rot').addEventListener('input', e => {
      item.rotation = Number(e.target.value);
      inspector.querySelector('#tx-rot-v').textContent = `${e.target.value}°`;
      syncRangeFill(e.target);
      renderStage();
    });
    inspector.querySelector('#tx-edit-op').addEventListener('input', e => {
      item.opacity = Number(e.target.value) / 100;
      inspector.querySelector('#tx-op-v').textContent = `${e.target.value}%`;
      syncRangeFill(e.target);
      renderStage();
    });
  };

  // Add Text
  root.querySelector('#tx-add-text').addEventListener('click', () => {
    const val = root.querySelector('#tx-new-text').value.trim() || 'PixelForge';
    store.updateEditor(ed => {
      ed.overlays.push({
        type: 'text',
        text: val,
        x: 0.5,
        y: 0.5,
        fontSize: 0.08,
        fontFamily: 'Playfair Display, serif',
        color: '#F9E2AF',
        shadow: true,
        bold: true,
        italic: true,
        rotation: 0,
        opacity: 1
      });
    }, 'Add Text');
    selectedIdx = store.state.editor.overlays.length - 1;
    renderInspector();
    renderStage();
  });

  // Add Stickers
  root.querySelectorAll('.tx-emoji-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      store.updateEditor(ed => {
        ed.overlays.push({
          type: 'sticker',
          kind: 'emoji',
          symbol: btn.dataset.emoji,
          x: 0.5,
          y: 0.45,
          size: 0.14,
          rotation: 0,
          opacity: 1
        });
      }, 'Add Sticker');
      selectedIdx = store.state.editor.overlays.length - 1;
      renderInspector();
      renderStage();
    });
  });

  root.querySelectorAll('.tx-shape-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      store.updateEditor(ed => {
        ed.overlays.push({
          type: 'sticker',
          kind: 'shape',
          symbol: btn.dataset.shape,
          color: '#D4AF37',
          x: 0.5,
          y: 0.5,
          size: 0.16,
          rotation: 0,
          opacity: 0.9
        });
      }, 'Add Shape');
      selectedIdx = store.state.editor.overlays.length - 1;
      renderInspector();
      renderStage();
    });
  });

  // Watermark Text / Logo
  root.querySelector('#tx-add-wm-text').addEventListener('click', () => {
    store.updateEditor(ed => {
      ed.overlays.push({
        type: 'watermark-text',
        text: '© PixelForge Studio',
        x: 0.78,
        y: 0.9,
        fontSize: 0.04,
        fontFamily: 'Montserrat, sans-serif',
        color: '#FFFFFF',
        shadow: true,
        bold: true,
        rotation: 0,
        opacity: 0.55
      });
    }, 'Add Text Watermark');
    selectedIdx = store.state.editor.overlays.length - 1;
    renderInspector();
    renderStage();
  });

  root.querySelector('#tx-wm-logo-input').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const logoCanvas = await fileToCanvas(file, 480);
    store.updateEditor(ed => {
      ed.overlays.push({
        type: 'watermark-logo',
        imageCanvas: logoCanvas,
        x: 0.82,
        y: 0.86,
        size: 0.18,
        rotation: 0,
        opacity: 0.7
      });
    }, 'Add Logo Watermark');
    selectedIdx = store.state.editor.overlays.length - 1;
    renderInspector();
    renderStage();
  });

  // Dragging Layers on Canvas
  let dragging = false;
  const getNormCoords = e => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0.02, Math.min(0.98, (e.clientY - rect.top) / rect.height))
    };
  };

  canvas.addEventListener('pointerdown', e => {
    const overlays = store.state.editor.overlays;
    if (!overlays.length) return;
    const pt = getNormCoords(e);
    // Find nearest overlay within threshold
    let best = -1;
    let bestDist = 0.22;
    overlays.forEach((ov, idx) => {
      const d = Math.hypot(ov.x - pt.x, ov.y - pt.y);
      if (d < bestDist) {
        bestDist = d;
        best = idx;
      }
    });
    if (best >= 0) {
      selectedIdx = best;
      dragging = true;
      canvas.classList.add('cursor-grabbing');
      renderInspector();
      renderStage();
    }
  });

  const onMove = e => {
    if (!dragging || selectedIdx < 0) return;
    const ov = store.state.editor.overlays[selectedIdx];
    if (!ov) return;
    const pt = getNormCoords(e);
    ov.x = pt.x;
    ov.y = pt.y;
    renderStage();
  };

  const onUp = () => {
    if (dragging) {
      dragging = false;
      canvas.classList.remove('cursor-grabbing');
      editorHistory.push(store.state.editor, 'Move Layer');
    }
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  root.querySelector('#tx-undo').addEventListener('click', () => {
    if (store.undoEditor()) {
      selectedIdx = Math.min(selectedIdx, store.state.editor.overlays.length - 1);
      renderInspector();
      renderStage();
    }
  });

  root.querySelector('#tx-clear').addEventListener('click', () => {
    store.updateEditor(ed => { ed.overlays = []; }, 'Clear Overlays');
    selectedIdx = -1;
    renderInspector();
    renderStage();
    showToast('All text & sticker layers cleared');
  });

  const triggerExport = () => {
    const full = renderEditorPipeline(store.state.editor, { includeEdits: true, includeOverlays: true });
    openExportModal(full, store.state.editor.fileName);
  };
  root.querySelector('#tx-export').addEventListener('click', triggerExport);
  window.addEventListener('pf:quick-save', triggerExport);

  cleanupLocal.push(
    () => window.removeEventListener('pointermove', onMove),
    () => window.removeEventListener('pointerup', onUp),
    () => window.removeEventListener('pf:quick-save', triggerExport)
  );
  onCleanup(destroy);

  refreshBase();
  renderInspector();
  renderStage();
}

export function destroy() {
  cleanupLocal.forEach(fn => { try { fn(); } catch {} });
  cleanupLocal = [];
}
