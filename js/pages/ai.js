/**
 * PixelForge AI Studio (#/ai)
 * - Background Remover + Transparent / White / Colored / Gradient backdrops
 * - One-click Histogram Auto Enhance
 * - Face Retouch (Skin smooth, Dark circles, Auto + Interactive Blemish Heal Brush with brush cursor)
 * - Photo Upscaler HD (2x / 4x Lanczos + Unsharp Mask + optional API hook with consent popup)
 * - Auto Crop via Face Detection
 * - Model progress bar + graceful fallback status
 */
import { store, fileToCanvas, showToast, syncRangeFill } from '../store.js';
import { renderEditorPipeline, openExportModal } from '../export.js';
import { removeBackground, compositeBackground } from '../ai/bg-remove.js';
import { autoEnhanceCanvas } from '../ai/enhance.js';
import { detectFaces } from '../ai/face-detect.js';
import { applyFaceRetouch, healSpotOnCanvas } from '../ai/retouch.js';
import { upscalePhoto } from '../ai/upscale.js';
import { runPromptEdit, PROMPT_SUGGESTIONS, getSavedGeminiKey, saveGeminiKey } from '../ai/prompt-edit.js';

let cleanupLocal = [];

export async function mount(root, { onCleanup }) {
  cleanupLocal = [];
  let workingCutout = null;
  let blemishBrushActive = false;
  let brushSize = 18;
  let cachedFaceDet = null;

  root.innerHTML = `
    <section class="workspace-page">
      <div class="mini-hero stagger-in">
        <div class="mini-hero-title-group">
          <div class="mini-hero-icon"><iconify-icon icon="solar:magic-stick-3-bold-duotone"></iconify-icon></div>
          <div>
            <h1>AI Studio</h1>
            <p>Browser-native background removal, face retouch, histogram auto-enhance, and HD 2x/4x upscaling.</p>
          </div>
        </div>
        <div class="mini-hero-actions">
          <button id="ai-undo" class="pf-btn pf-btn-sm" type="button">Undo</button>
          <label class="pf-btn pf-btn-sm" style="cursor:pointer;">
            <iconify-icon icon="solar:upload-minimalistic-bold-duotone"></iconify-icon> Upload
            <input id="ai-file-input" type="file" accept="image/*" hidden />
          </label>
          <button id="ai-export" class="pf-btn pf-btn-primary pf-btn-sm" type="button">
            <iconify-icon icon="solar:download-minimalistic-bold-duotone"></iconify-icon> Export
          </button>
        </div>
      </div>

      <div class="studio-grid">
        <div class="studio-stage stagger-in" style="gap:14px;">
          <!-- AI Prompt Bar (Local Browser AI + Optional Gemini Generative Image Editing) -->
          <div class="glass-card" style="width:100%;padding:14px 16px;border-radius:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap;">
              <span style="font-family:var(--font-heading);font-size:0.8rem;letter-spacing:0.1em;text-transform:uppercase;color:var(--soft-gold);">
                <iconify-icon icon="solar:chat-round-dots-bold-duotone" style="vertical-align:-2px;color:var(--gold);"></iconify-icon> AI Prompt Photo Editor
              </span>
              <div class="chip-row" id="ai-prompt-engine-chips">
                <button class="pf-chip is-active" data-pmode="local" type="button" style="font-size:0.72rem;padding:4px 10px;">Local Browser AI (Free)</button>
                <button class="pf-chip" data-pmode="gemini" type="button" style="font-size:0.72rem;padding:4px 10px;">Gemini Generative Edit (BYO Key)</button>
              </div>
            </div>
            <div id="ai-gemini-key-bar" style="display:none;gap:8px;margin-bottom:9px;align-items:center;flex-wrap:wrap;">
              <input id="ai-gemini-key" class="pf-input" type="password" placeholder="Paste your Google AI Studio Gemini API key (saved locally in browser)..." style="flex:1 1 240px;font-size:0.78rem;padding:7px 10px;" />
              <select id="ai-gemini-model" class="pf-select" style="width:210px;font-size:0.76rem;padding:7px 10px;">
                <option value="gemini-2.5-flash-image">gemini-2.5-flash-image</option>
                <option value="gemini-2.0-flash-exp-image-generation">gemini-2.0-flash-exp-image-generation</option>
              </select>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input id="ai-prompt-input" class="pf-input" type="text" placeholder="Describe your edit... e.g. 'Change shirt to black suit in Tokyo night' (Gemini) or 'Cinematic teal & orange + bokeh' (Local)" style="flex:1 1 260px;" />
              <button id="ai-prompt-run" class="pf-btn pf-btn-primary pf-btn-sm" type="button">
                <iconify-icon icon="solar:magic-stick-3-bold-duotone"></iconify-icon> Apply Prompt
              </button>
            </div>
            <div class="chip-row" id="ai-prompt-chips" style="margin-top:9px;">
              ${PROMPT_SUGGESTIONS.map((s, idx) => `
                <button class="pf-chip ai-prompt-chip" data-pidx="${idx}" type="button" style="font-size:0.72rem;padding:5px 10px;">${s.label}</button>
              `).join('')}
            </div>
            <div id="ai-prompt-applied" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;"></div>
          </div>

          <div id="ai-progress-box" class="pf-progress-wrap" style="max-width:540px;display:none;">
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;">
              <span id="ai-progress-label">Preparing browser model...</span>
              <strong id="ai-progress-pct" style="color:var(--gold);">0%</strong>
            </div>
            <div class="pf-progress-track"><div id="ai-progress-bar" class="pf-progress-bar"></div></div>
          </div>

          <div style="position:relative;border-radius:var(--radius-md);overflow:hidden;background:repeating-conic-gradient(#1b1520 0% 25%, #120d16 0% 50%) 50% / 20px 20px;">
            <canvas id="ai-canvas" class="cursor-canvas-crosshair" style="max-height:510px;display:block;"></canvas>
          </div>

          <div id="ai-status-msg" style="font-size:0.8rem;color:var(--text-secondary);">Ready — runs locally inside your browser without uploading photos.</div>
        </div>

        <aside class="studio-panel stagger-in">
          <h3 style="margin:0;font-family:var(--font-heading);font-size:0.88rem;letter-spacing:0.1em;text-transform:uppercase;">One-Click AI</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button id="ai-auto-enhance" class="pf-btn pf-btn-primary pf-btn-sm" type="button">
              <iconify-icon icon="solar:stars-minimalistic-bold-duotone"></iconify-icon> Auto Enhance
            </button>
            <button id="ai-auto-crop" class="pf-btn pf-btn-sm" type="button">
              <iconify-icon icon="solar:crop-bold-duotone"></iconify-icon> Auto Crop (Face)
            </button>
          </div>

          <hr class="soft-divider" />

          <h3 style="margin:0;font-family:var(--font-heading);font-size:0.88rem;letter-spacing:0.1em;text-transform:uppercase;">Background Remover</h3>
          <button id="ai-bg-remove" class="pf-btn pf-btn-gold pf-btn-sm" type="button">
            <iconify-icon icon="solar:scissors-square-bold-duotone"></iconify-icon> Remove Background
          </button>
          <div class="chip-row" id="ai-bg-modes">
            <button class="pf-chip is-active" data-bg="transparent" type="button">Transparent</button>
            <button class="pf-chip" data-bg="white" type="button">White</button>
            <button class="pf-chip" data-bg="color" type="button">Custom Color</button>
            <button class="pf-chip" data-bg="gradient" type="button">Royal Gradient</button>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <label style="font-size:0.78rem;color:var(--text-secondary);">Bg Color:</label>
            <input id="ai-bg-color" type="color" value="#240b36" style="width:42px;height:28px;border:0;background:none;cursor:pointer;" />
          </div>

          <hr class="soft-divider" />

          <h3 style="margin:0;font-family:var(--font-heading);font-size:0.88rem;letter-spacing:0.1em;text-transform:uppercase;">Face Retouch</h3>
          <div class="slider-field">
            <div class="slider-header"><span>Skin Smoothing</span><span class="slider-val" id="ai-sm-v">45%</span></div>
            <input id="ai-smooth" class="pf-range" type="range" min="0" max="100" value="45" />
          </div>
          <div class="slider-field">
            <div class="slider-header"><span>Dark Circles Brighten</span><span class="slider-val" id="ai-dc-v">35%</span></div>
            <input id="ai-dark" class="pf-range" type="range" min="0" max="100" value="35" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button id="ai-apply-retouch" class="pf-btn pf-btn-sm" type="button">Apply Retouch</button>
            <button id="ai-blemish-brush" class="pf-btn pf-btn-sm" type="button">Blemish Brush: Off</button>
          </div>
          <div class="slider-field" id="ai-brush-size-wrap" style="display:none;">
            <div class="slider-header"><span>Brush Size</span><span class="slider-val" id="ai-bs-v">18px</span></div>
            <input id="ai-brush-size" class="pf-range" type="range" min="8" max="48" value="18" />
          </div>

          <hr class="soft-divider" />

          <h3 style="margin:0;font-family:var(--font-heading);font-size:0.88rem;letter-spacing:0.1em;text-transform:uppercase;">HD Upscaler</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button id="ai-up-2x" class="pf-btn pf-btn-sm" type="button">Upscale 2x HD</button>
            <button id="ai-up-4x" class="pf-btn pf-btn-sm" type="button">Upscale 4x Ultra</button>
          </div>
        </aside>
      </div>
    </section>
  `;

  const canvas = root.querySelector('#ai-canvas');
  const progressBox = root.querySelector('#ai-progress-box');
  const progressLabel = root.querySelector('#ai-progress-label');
  const progressPct = root.querySelector('#ai-progress-pct');
  const progressBar = root.querySelector('#ai-progress-bar');
  const statusMsg = root.querySelector('#ai-status-msg');
  const brushCursor = document.getElementById('pf-brush-cursor');
  const promptInput = root.querySelector('#ai-prompt-input');
  const promptRunBtn = root.querySelector('#ai-prompt-run');
  const promptAppliedEl = root.querySelector('#ai-prompt-applied');
  const geminiBar = root.querySelector('#ai-gemini-key-bar');
  const geminiKeyInput = root.querySelector('#ai-gemini-key');
  const geminiModelSelect = root.querySelector('#ai-gemini-model');
  let promptMode = 'local';

  geminiKeyInput.value = getSavedGeminiKey();
  geminiKeyInput.addEventListener('input', () => saveGeminiKey(geminiKeyInput.value));

  root.querySelectorAll('#ai-prompt-engine-chips .pf-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('#ai-prompt-engine-chips .pf-chip').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      promptMode = btn.dataset.pmode;
      geminiBar.style.display = promptMode === 'gemini' ? 'flex' : 'none';
    });
  });

  root.querySelectorAll('.pf-range').forEach(syncRangeFill);

  const setProgress = (pct, label) => {
    progressBox.style.display = 'flex';
    progressPct.textContent = `${Math.round(pct)}%`;
    progressBar.style.width = `${Math.round(pct)}%`;
    progressLabel.textContent = label;
    if (pct >= 100) {
      setTimeout(() => { progressBox.style.display = 'none'; }, 1200);
    }
  };

  const renderPreview = () => {
    const out = renderEditorPipeline(store.state.editor, { maxEdge: 920, includeEdits: true, includeOverlays: true });
    if (!out) return;
    canvas.width = out.width;
    canvas.height = out.height;
    canvas.getContext('2d').drawImage(out, 0, 0);
  };

  const executePrompt = async customText => {
    const val = (customText ?? promptInput.value).trim();
    if (!val) {
      showToast('Type an edit prompt first', 'solar:danger-triangle-bold');
      return;
    }
    promptRunBtn.disabled = true;
    try {
      const res = await runPromptEdit(val, setProgress, {
        mode: promptMode,
        apiKey: geminiKeyInput.value,
        modelId: geminiModelSelect.value
      });
      promptAppliedEl.innerHTML = res.actions.map(a => `
        <span class="pf-chip is-active" style="font-size:0.7rem;padding:4px 9px;cursor:default;">✓ ${a}</span>
      `).join('');
      statusMsg.textContent = `Prompt applied (${res.actions.join(' • ')})`;
      showToast(`Applied ${res.actions.length} AI prompt edits!`);
    } catch (err) {
      showToast(err.message || 'Prompt failed', 'solar:danger-triangle-bold');
    } finally {
      promptRunBtn.disabled = false;
    }
  };

  promptRunBtn.addEventListener('click', () => executePrompt());
  promptInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      executePrompt();
    }
  });
  root.querySelectorAll('.ai-prompt-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = PROMPT_SUGGESTIONS[Number(btn.dataset.pidx)];
      if (!item) return;
      promptInput.value = item.prompt;
      executePrompt(item.prompt);
    });
  });

  // Auto Enhance
  root.querySelector('#ai-auto-enhance').addEventListener('click', () => {
    setProgress(40, 'Analyzing luminance histogram...');
    const enhanced = autoEnhanceCanvas(store.state.editor.sourceCanvas);
    store.loadEditorImage(enhanced, store.state.editor.fileName, false);
    setProgress(100, 'Histogram Auto Enhance applied');
    statusMsg.textContent = 'Histogram Auto Enhance & white balance applied locally.';
    showToast('Auto Enhance applied');
  });

  // Auto Crop (Face Detection)
  root.querySelector('#ai-auto-crop').addEventListener('click', async () => {
    const det = await detectFaces(store.state.editor.sourceCanvas, setProgress);
    cachedFaceDet = det;
    const f = det.faces[0];
    if (!f) return;
    const padX = f.width * 0.65;
    const padY = f.height * 0.55;
    const x = Math.max(0, f.x - padX * 0.5);
    const y = Math.max(0, f.y - padY * 0.4);
    const w = Math.min(1 - x, f.width + padX);
    const h = Math.min(1 - y, f.height + padY);
    store.updateEditor(ed => {
      ed.cropTransform.cropRect = { x, y, w, h };
      ed.cropTransform.aspect = 'free';
    }, 'AI Auto Crop (Face)');
    statusMsg.textContent = `Auto cropped around detected face (${det.source}).`;
    showToast('Face auto-crop applied');
  });

  // Background Remover
  let bgMode = 'transparent';
  const applyBgComposite = () => {
    if (!workingCutout) return;
    const comp = compositeBackground(workingCutout, {
      mode: bgMode,
      color: root.querySelector('#ai-bg-color').value,
      grad1: '#4A0E4E',
      grad2: '#D4AF37'
    });
    store.loadEditorImage(comp, store.state.editor.fileName, false);
  };

  root.querySelector('#ai-bg-remove').addEventListener('click', async () => {
    const res = await removeBackground(store.state.editor.sourceCanvas, setProgress);
    workingCutout = res.canvas;
    applyBgComposite();
    statusMsg.textContent = res.message;
    showToast(res.usedFallback ? 'BG removed (Local Fallback)' : 'BG removed (Browser AI)');
  });

  root.querySelectorAll('#ai-bg-modes .pf-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('#ai-bg-modes .pf-chip').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      bgMode = btn.dataset.bg;
      if (workingCutout) applyBgComposite();
    });
  });
  root.querySelector('#ai-bg-color').addEventListener('input', () => {
    if (workingCutout && bgMode === 'color') applyBgComposite();
  });

  // Face Retouch
  const smoothEl = root.querySelector('#ai-smooth');
  const darkEl = root.querySelector('#ai-dark');
  smoothEl.addEventListener('input', () => {
    root.querySelector('#ai-sm-v').textContent = `${smoothEl.value}%`;
    syncRangeFill(smoothEl);
  });
  darkEl.addEventListener('input', () => {
    root.querySelector('#ai-dc-v').textContent = `${darkEl.value}%`;
    syncRangeFill(darkEl);
  });

  root.querySelector('#ai-apply-retouch').addEventListener('click', async () => {
    setProgress(25, 'Detecting facial skin & eye regions...');
    const det = cachedFaceDet || await detectFaces(store.state.editor.sourceCanvas);
    cachedFaceDet = det;
    setProgress(65, 'Applying bilateral skin smoothing & under-eye brighten...');
    const res = await applyFaceRetouch(store.state.editor.sourceCanvas, {
      smooth: Number(smoothEl.value),
      darkCircles: Number(darkEl.value),
      autoBlemish: true,
      facesData: det
    });
    store.loadEditorImage(res.canvas, store.state.editor.fileName, false);
    setProgress(100, 'Face retouch complete');
    statusMsg.textContent = `Face retouch applied (${det.source}).`;
    showToast('Face retouch applied');
  });

  // Interactive Blemish Brush + Brush-Size Cursor
  const brushBtn = root.querySelector('#ai-blemish-brush');
  const brushWrap = root.querySelector('#ai-brush-size-wrap');
  const brushSizeEl = root.querySelector('#ai-brush-size');

  const updateBrushState = active => {
    blemishBrushActive = active;
    brushBtn.textContent = active ? 'Blemish Brush: ON' : 'Blemish Brush: Off';
    brushBtn.classList.toggle('pf-btn-primary', active);
    brushWrap.style.display = active ? 'flex' : 'none';
    canvas.classList.toggle('cursor-brush-hidden', active);
    canvas.classList.toggle('cursor-canvas-crosshair', !active);
    if (!active && brushCursor) brushCursor.style.display = 'none';
  };

  brushBtn.addEventListener('click', () => updateBrushState(!blemishBrushActive));
  brushSizeEl.addEventListener('input', () => {
    brushSize = Number(brushSizeEl.value);
    root.querySelector('#ai-bs-v').textContent = `${brushSize}px`;
    syncRangeFill(brushSizeEl);
    if (brushCursor) {
      brushCursor.style.width = `${brushSize * 2}px`;
      brushCursor.style.height = `${brushSize * 2}px`;
    }
  });

  const onCanvasMove = e => {
    if (!blemishBrushActive || !brushCursor) return;
    brushCursor.style.display = 'block';
    brushCursor.style.left = `${e.clientX}px`;
    brushCursor.style.top = `${e.clientY}px`;
    brushCursor.style.width = `${brushSize * 2}px`;
    brushCursor.style.height = `${brushSize * 2}px`;
  };
  const onCanvasLeave = () => {
    if (brushCursor) brushCursor.style.display = 'none';
  };
  const onCanvasClick = e => {
    if (!blemishBrushActive) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const copy = document.createElement('canvas');
    copy.width = store.state.editor.sourceCanvas.width;
    copy.height = store.state.editor.sourceCanvas.height;
    copy.getContext('2d').drawImage(store.state.editor.sourceCanvas, 0, 0);
    healSpotOnCanvas(copy, nx, ny, brushSize * (copy.width / rect.width));
    store.loadEditorImage(copy, store.state.editor.fileName, false);
    statusMsg.textContent = 'Blemish healed at tapped spot.';
  };

  canvas.addEventListener('mousemove', onCanvasMove);
  canvas.addEventListener('mouseleave', onCanvasLeave);
  canvas.addEventListener('click', onCanvasClick);

  // HD Upscaler 2x / 4x
  const runUpscale = async scale => {
    const res = await upscalePhoto(store.state.editor.sourceCanvas, scale, setProgress);
    store.loadEditorImage(res.canvas, store.state.editor.fileName, false);
    statusMsg.textContent = `Upscaled ${scale}x to ${res.canvas.width}×${res.canvas.height}px (${res.usedApi ? 'Server API' : 'Browser Lanczos HD'}).`;
    showToast(`Upscaled ${scale}x HD!`);
  };
  root.querySelector('#ai-up-2x').addEventListener('click', () => runUpscale(2));
  root.querySelector('#ai-up-4x').addEventListener('click', () => runUpscale(4));

  root.querySelector('#ai-undo').addEventListener('click', () => {
    if (store.undoEditor()) showToast('Undid last AI edit');
  });

  root.querySelector('#ai-file-input').addEventListener('change', async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    workingCutout = null;
    cachedFaceDet = null;
    const c = await fileToCanvas(f);
    store.loadEditorImage(c, f.name, true);
    showToast(`Loaded ${f.name}`);
  });

  const triggerExport = () => {
    const full = renderEditorPipeline(store.state.editor, { includeEdits: true, includeOverlays: true });
    openExportModal(full, store.state.editor.fileName);
  };
  root.querySelector('#ai-export').addEventListener('click', triggerExport);
  window.addEventListener('pf:quick-save', triggerExport);

  const unsub = store.subscribe((_, topic) => {
    if (topic === 'editor' || topic === 'all') renderPreview();
  });

  cleanupLocal.push(
    () => { if (brushCursor) brushCursor.style.display = 'none'; },
    () => window.removeEventListener('pf:quick-save', triggerExport),
    unsub
  );
  onCleanup(destroy);

  renderPreview();
}

export function destroy() {
  cleanupLocal.forEach(fn => { try { fn(); } catch {} });
  cleanupLocal = [];
}
