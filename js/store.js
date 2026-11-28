/**
 * PixelForge Central Store
 * - Shared Editor photo state across /editor, /grading, /filters, /ai, /text, /resize
 * - Isolated Collage state for /collage
 * - Studio Options persisted in localStorage
 */
import { editorHistory } from './history.js';
import { createDefaultGrading, createDefaultCinematicFx } from './grading.js';

const THEME_KEY = 'pixelforge_theme';
const FAV_KEY = 'pixelforge_fav_filters';
const OPT_KEY = 'pixelforge_studio_options';

function loadSaved(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Generates crisp procedural sample photos on offscreen canvases (zero external URLs).
 */
export function generateSampleCanvas(kind = 'portrait', width = 960, height = 720) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (kind === 'portrait') {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#1e1026');
    bg.addColorStop(0.55, '#3b1838');
    bg.addColorStop(1, '#120b18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const bokeh = [
      [width * 0.2, height * 0.25, 110, 'rgba(212,175,55,0.26)'],
      [width * 0.82, height * 0.22, 130, 'rgba(255,0,168,0.18)'],
      [width * 0.74, height * 0.72, 150, 'rgba(112,0,255,0.22)'],
      [width * 0.16, height * 0.76, 95, 'rgba(249,226,175,0.18)']
    ];
    bokeh.forEach(([x, y, r, col]) => {
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });

    const cx = width * 0.5;
    const cy = height * 0.41;
    const coat = ctx.createLinearGradient(cx - 180, cy + 120, cx + 180, height);
    coat.addColorStop(0, '#2c1e34');
    coat.addColorStop(0.5, '#191121');
    coat.addColorStop(1, '#0d0912');
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(cx, height * 0.92, 230, 210, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 72, height * 0.63);
    ctx.quadraticCurveTo(cx, height * 0.76, cx + 72, height * 0.63);
    ctx.stroke();

    const skin = ctx.createLinearGradient(cx - 50, cy, cx + 60, cy + 160);
    skin.addColorStop(0, '#f3c6a5');
    skin.addColorStop(0.5, '#df9f79');
    skin.addColorStop(1, '#b87250');
    ctx.fillStyle = skin;
    ctx.fillRect(cx - 42, cy + 88, 84, 110);

    ctx.fillStyle = '#181018';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 10, 128, 154, 0, 0, Math.PI * 2);
    ctx.fill();

    const faceGrad = ctx.createRadialGradient(cx - 20, cy - 24, 18, cx, cy, 130);
    faceGrad.addColorStop(0, '#fbd6b8');
    faceGrad.addColorStop(0.6, '#e2a37d');
    faceGrad.addColorStop(1, '#be7956');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 98, 122, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(224, 110, 105, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx - 48, cy + 28, 26, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 48, cy + 28, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#24161e';
    ctx.beginPath();
    ctx.ellipse(cx - 36, cy - 6, 14, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 36, cy - 6, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 32, cy - 8, 3, 0, Math.PI * 2);
    ctx.arc(cx + 40, cy - 8, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#24161e';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy - 26);
    ctx.quadraticCurveTo(cx - 36, cy - 34, cx - 16, cy - 24);
    ctx.moveTo(cx + 16, cy - 24);
    ctx.quadraticCurveTo(cx + 36, cy - 34, cx + 56, cy - 26);
    ctx.stroke();

    ctx.fillStyle = '#b9535c';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 56, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#181018';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 92, 106, 48, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(249,226,175,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 8, 122, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (kind === 'sunset') {
    const sky = ctx.createLinearGradient(0, 0, 0, height * 0.68);
    sky.addColorStop(0, '#1d0d2e');
    sky.addColorStop(0.45, '#7a1f5c');
    sky.addColorStop(0.82, '#e47c3c');
    sky.addColorStop(1, '#f9e2af');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const sunG = ctx.createRadialGradient(width * 0.5, height * 0.56, 8, width * 0.5, height * 0.56, 150);
    sunG.addColorStop(0, '#fff7d6');
    sunG.addColorStop(0.35, '#f9d26b');
    sunG.addColorStop(1, 'rgba(249,210,107,0)');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.56, 150, 0, Math.PI * 2);
    ctx.fill();

    const drawRange = (yBase, amp, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, yBase);
      for (let x = 0; x <= width; x += 60) {
        const y = yBase - Math.sin(x * 0.008 + yBase) * amp - Math.cos(x * 0.019) * (amp * 0.5);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    };
    drawRange(height * 0.62, 55, '#3b1b3d');
    drawRange(height * 0.71, 45, '#210e28');

    const lake = ctx.createLinearGradient(0, height * 0.72, 0, height);
    lake.addColorStop(0, '#401c3a');
    lake.addColorStop(0.5, '#1e0e26');
    lake.addColorStop(1, '#09060d');
    ctx.fillStyle = lake;
    ctx.fillRect(0, height * 0.72, width, height * 0.28);
    ctx.fillStyle = 'rgba(249, 226, 175, 0.35)';
    for (let i = 0; i < 12; i++) {
      const rw = 160 - i * 10;
      ctx.fillRect(width * 0.5 - rw / 2, height * 0.74 + i * 14, rw, 4);
    }
  } else if (kind === 'product') {
    const bg = ctx.createRadialGradient(width * 0.5, height * 0.45, 40, width * 0.5, height * 0.5, width * 0.65);
    bg.addColorStop(0, '#2f2036');
    bg.addColorStop(0.55, '#140d18');
    bg.addColorStop(1, '#060508');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const ped = ctx.createLinearGradient(0, height * 0.72, 0, height);
    ped.addColorStop(0, '#2a2230');
    ped.addColorStop(1, '#0e0b12');
    ctx.fillStyle = ped;
    ctx.fillRect(width * 0.24, height * 0.74, width * 0.52, height * 0.26);

    const bx = width * 0.5 - 110;
    const by = height * 0.28;
    const glass = ctx.createLinearGradient(bx, by, bx + 220, by + 320);
    glass.addColorStop(0, 'rgba(249, 226, 175, 0.92)');
    glass.addColorStop(0.45, 'rgba(212, 175, 55, 0.78)');
    glass.addColorStop(1, 'rgba(112, 0, 255, 0.48)');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.roundRect(bx, by + 65, 220, 260, 26);
    ctx.fill();

    const cap = ctx.createLinearGradient(width * 0.5 - 48, by, width * 0.5 + 48, by + 65);
    cap.addColorStop(0, '#f9e2af');
    cap.addColorStop(0.5, '#d4af37');
    cap.addColorStop(1, '#856414');
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.roundRect(width * 0.5 - 46, by, 92, 66, 10);
    ctx.fill();

    ctx.fillStyle = '#0d0912';
    ctx.fillRect(width * 0.5 - 70, by + 135, 140, 110);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(width * 0.5 - 64, by + 141, 128, 98);
    ctx.fillStyle = '#f9e2af';
    ctx.font = 'bold 20px Montserrat, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AURELIA', width * 0.5, by + 195);
  } else {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#2a1c17');
    bg.addColorStop(1, '#140d0b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.5;
    ctx.fillStyle = '#f4efe6';
    ctx.beginPath();
    ctx.arc(cx, cy, 225, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5dccb';
    ctx.beginPath();
    ctx.arc(cx, cy, 195, 0, Math.PI * 2);
    ctx.fill();

    const items = [
      [cx - 65, cy - 45, 58, '#e85d35'],
      [cx + 68, cy - 38, 56, '#4c9f4c'],
      [cx - 32, cy + 62, 62, '#f2b738'],
      [cx + 58, cy + 54, 48, '#a63446'],
      [cx, cy, 42, '#f9e2af']
    ];
    items.forEach(([x, y, r, c]) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  return canvas;
}

export function createDefaultAdjustments() {
  return {
    exposure: 0,     // -100 .. 100
    brightness: 0,   // -100 .. 100
    contrast: 0,     // -100 .. 100
    highlights: 0,   // -100 .. 100
    shadows: 0,      // -100 .. 100
    whites: 0,       // -100 .. 100
    blacks: 0,       // -100 .. 100
    vibrance: 0,     // -100 .. 100
    saturation: 0,   // -100 .. 100
    warmth: 0,       // -100 .. 100
    tint: 0,         // -100 .. 100
    dehaze: 0,       // -100 .. 100
    clarity: 0,      // -50 .. 100
    sharpness: 0,    // 0 .. 100
    fade: 0,         // 0 .. 100
    grain: 0,        // 0 .. 100
    vignette: 0      // -100 .. 100
  };
}

export function createDefaultCropTransform() {
  return {
    rotate: 0,
    flipH: false,
    flipV: false,
    aspect: 'free',
    cropRect: null
  };
}

class PixelForgeStore {
  constructor() {
    this.listeners = new Set();

    const defaultSample = generateSampleCanvas('portrait', 960, 720);
    const savedOpts = loadSaved(OPT_KEY, {});

    this.state = {
      theme: loadSaved(THEME_KEY, 'dark') || 'dark',
      favorites: loadSaved(FAV_KEY, ['bw', 'teal-orange', 'golden-hour', 'haldi-glow']),
      studioOptions: {
        showHistogram: savedOpts.showHistogram ?? true,
        showGrid: savedOpts.showGrid ?? false,
        previewEdge: savedOpts.previewEdge ?? 900,
        defaultFormat: savedOpts.defaultFormat ?? 'image/jpeg'
      },

      // Shared Editor State
      editor: {
        fileName: 'studio-portrait-sample.png',
        sourceCanvas: defaultSample,
        adjustments: createDefaultAdjustments(),
        grading: createDefaultGrading(),
        cinematicFx: createDefaultCinematicFx(),
        cropTransform: createDefaultCropTransform(),
        activeFilter: { id: 'none', intensity: 100 },
        overlays: []
      },

      // Completely Isolated Collage State
      collage: {
        layoutId: '2x2',
        aspectRatio: '1:1',
        spacing: 14,
        borderWidth: 2,
        borderColor: '#d4af37',
        radius: 18,
        bgMode: 'gradient',
        bgSolid: '#0b0810',
        bgGrad1: '#1a0a24',
        bgGrad2: '#4a0e4e',
        photos: [
          { id: 'c1', name: 'Portrait', canvas: generateSampleCanvas('portrait', 720, 720) },
          { id: 'c2', name: 'Sunset', canvas: generateSampleCanvas('sunset', 720, 720) },
          { id: 'c3', name: 'Luxury', canvas: generateSampleCanvas('product', 720, 720) },
          { id: 'c4', name: 'Artisan', canvas: generateSampleCanvas('food', 720, 720) }
        ],
        slots: Array.from({ length: 9 }, (_, i) => ({
          photoIndex: i % 4,
          panX: 0,
          panY: 0,
          zoom: 1
        }))
      }
    };

    editorHistory.reset(this.state.editor, 'Sample Loaded');
    this.applyTheme(this.state.theme);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(topic = 'all') {
    this.listeners.forEach(fn => fn(this.state, topic));
  }

  applyTheme(theme) {
    this.state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', this.state.theme);
    try { localStorage.setItem(THEME_KEY, JSON.stringify(this.state.theme)); } catch {}
    this.emit('theme');
  }

  toggleTheme() {
    this.applyTheme(this.state.theme === 'dark' ? 'light' : 'dark');
  }

  updateStudioOptions(patch) {
    Object.assign(this.state.studioOptions, patch);
    try { localStorage.setItem(OPT_KEY, JSON.stringify(this.state.studioOptions)); } catch {}
    this.emit('options');
    this.emit('editor');
  }

  toggleFavoriteFilter(filterId) {
    const favs = new Set(this.state.favorites);
    if (favs.has(filterId)) favs.delete(filterId);
    else favs.add(filterId);
    this.state.favorites = Array.from(favs);
    try { localStorage.setItem(FAV_KEY, JSON.stringify(this.state.favorites)); } catch {}
    this.emit('favorites');
  }

  loadEditorImage(canvas, fileName = 'edited-photo.png', resetEdits = true) {
    const ed = this.state.editor;
    ed.sourceCanvas = canvas;
    ed.fileName = fileName;
    if (resetEdits) {
      ed.adjustments = createDefaultAdjustments();
      ed.grading = createDefaultGrading();
      ed.cinematicFx = createDefaultCinematicFx();
      ed.cropTransform = createDefaultCropTransform();
      ed.activeFilter = { id: 'none', intensity: 100 };
      ed.overlays = [];
      editorHistory.reset(ed, 'Load Photo');
    } else {
      editorHistory.push(ed, 'AI / Image Update', true);
    }
    this.emit('editor');
  }

  loadSampleToEditor(kind) {
    const c = generateSampleCanvas(kind, 960, 720);
    this.loadEditorImage(c, `${kind}-sample.png`, true);
  }

  updateEditor(patchFn, historyLabel = null, cloneBitmap = false) {
    patchFn(this.state.editor);
    if (historyLabel) {
      editorHistory.push(this.state.editor, historyLabel, cloneBitmap);
    }
    this.emit('editor');
  }

  undoEditor() {
    const snap = editorHistory.undo();
    if (!snap) return false;
    Object.assign(this.state.editor, snap);
    this.emit('editor');
    return true;
  }

  redoEditor() {
    const snap = editorHistory.redo();
    if (!snap) return false;
    Object.assign(this.state.editor, snap);
    this.emit('editor');
    return true;
  }

  resetEditorAdjustments() {
    this.updateEditor(ed => {
      ed.adjustments = createDefaultAdjustments();
    }, 'Reset Adjustments');
  }

  resetEditorGrading() {
    this.updateEditor(ed => {
      ed.grading = createDefaultGrading();
    }, 'Reset Color Grading');
  }

  resetAllEditorEdits() {
    this.updateEditor(ed => {
      ed.adjustments = createDefaultAdjustments();
      ed.grading = createDefaultGrading();
      ed.cinematicFx = createDefaultCinematicFx();
      ed.cropTransform = createDefaultCropTransform();
      ed.activeFilter = { id: 'none', intensity: 100 };
      ed.overlays = [];
    }, 'Reset All Edits');
  }

  updateCollage(patchFn) {
    patchFn(this.state.collage);
    this.emit('collage');
  }
}

export const store = new PixelForgeStore();

export function fileToCanvas(file, maxEdge = 2400) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (Math.max(w, h) > maxEdge) {
        const s = maxEdge / Math.max(w, h);
        w = Math.round(w * s);
        h = Math.round(h * s);
      }
      const c = document.createElement('canvas');
      c.width = Math.max(1, w);
      c.height = Math.max(1, h);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image file.'));
    };
    img.src = url;
  });
}

export function showToast(message, icon = 'solar:check-circle-bold-duotone', duration = 2600) {
  const container = document.getElementById('pf-toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'pf-toast';
  el.innerHTML = `<iconify-icon icon="${icon}" style="color: var(--gold); font-size: 1.15rem;"></iconify-icon><span></span>`;
  el.querySelector('span').textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-8px)';
    el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, duration);
}

export function syncRangeFill(input) {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const val = Number(input.value || 0);
  const pct = max === min ? 0 : ((val - min) / (max - min)) * 100;
  input.style.setProperty('--slider-pct', `${pct.toFixed(1)}%`);
}

export function updateSegmentedIndicator(groupEl) {
  if (!groupEl) return;
  const indicator = groupEl.querySelector('.seg-indicator');
  const active = groupEl.querySelector('.seg-btn.is-active');
  if (!indicator || !active) return;
  indicator.style.width = `${active.offsetWidth}px`;
  indicator.style.height = `${active.offsetHeight}px`;
  indicator.style.transform = `translate3d(${active.offsetLeft - 4}px, ${active.offsetTop - 4}px, 0)`;
}
