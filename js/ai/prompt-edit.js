/**
 * PixelForge Browser AI Prompt Editing Engine
 * Supports TWO engines:
 *  1. Local Browser AI (Default, 100% offline/private, zero API key):
 *     Parses natural-language & Hinglish prompts into multi-step color grading, lighting,
 *     DSLR bokeh background blur, background removal/replacement, face retouch, cinema FX,
 *     filters, upscaling, crops & text overlays.
 *  2. Gemini Generative Image Editing (BYO Free Gemini API Key stored in localStorage):
 *     Sends current canvas + prompt directly to Google Gemini Image Generation/Editing API
 *     after explicit user consent ("Photo process hone ke liye server pe bheji jayegi"),
 *     returning a real Gemini-edited image onto the editor canvas.
 */
import { CONFIG } from '../config.js';
import { store, createDefaultAdjustments } from '../store.js';
import { CINEMA_LUTS, createDefaultGrading } from '../grading.js';
import { removeBackground, compositeBackground } from './bg-remove.js';
import { autoEnhanceCanvas } from './enhance.js';
import { detectFaces } from './face-detect.js';
import { applyFaceRetouch } from './retouch.js';
import { lanczosUpscale, askServerUpscaleConsent } from './upscale.js';

export const GEMINI_KEY_STORAGE = 'pixelforge_gemini_api_key';

export const PROMPT_SUGGESTIONS = [
  {
    label: 'Gemini: Red Tuxedo & Paris Night',
    prompt: 'Change outfit to a tailored crimson velvet tuxedo and place me in Paris at night with warm golden bokeh lights'
  },
  {
    label: 'Cinematic Teal & Orange',
    prompt: 'Make it cinematic teal and orange with warm highlights, subtle halation, vignette, and 2.39:1 cinema bars'
  },
  {
    label: 'DSLR Portrait Bokeh + Retouch',
    prompt: 'Blur background like DSLR bokeh, smooth skin, brighten dark circles, and add warm face glow'
  },
  {
    label: 'White BG Passport Ready',
    prompt: 'Remove background to pure white, auto crop face, passport ratio, and sharpen details'
  },
  {
    label: 'Royal Gold Wedding Glow',
    prompt: 'Apply royal gold wedding glow with warm sunlight flare, soft bloom, and vibrant colors'
  },
  {
    label: 'Vintage 35mm Film',
    prompt: 'Retro vintage 35mm film look with matte fade, warm sepia tone, and organic grain'
  }
];

function applyLutToGrading(lutId) {
  const lut = CINEMA_LUTS.find(l => l.id === lutId);
  const fresh = createDefaultGrading();
  fresh.lutId = lutId;
  if (lut && lut.patch) {
    fresh.wheels = JSON.parse(JSON.stringify(lut.patch.wheels));
    fresh.splitTone = JSON.parse(JSON.stringify(lut.patch.splitTone));
    fresh.curves = JSON.parse(JSON.stringify(lut.patch.curves));
    fresh.desaturate = Boolean(lut.patch.desaturate);
  }
  return fresh;
}

function blurBackgroundWithCutout(srcCanvas, cutoutCanvas, blurPx = 14) {
  const out = document.createElement('canvas');
  out.width = srcCanvas.width;
  out.height = srcCanvas.height;
  const ctx = out.getContext('2d');

  ctx.save();
  ctx.filter = `blur(${blurPx}px)`;
  ctx.drawImage(srcCanvas, -blurPx, -blurPx, out.width + blurPx * 2, out.height + blurPx * 2);
  ctx.restore();

  ctx.drawImage(cutoutCanvas, 0, 0);
  return out;
}

const COLOR_MAP = {
  white: '#ffffff',
  safed: '#ffffff',
  black: '#08070b',
  kala: '#08070b',
  dark: '#120d18',
  purple: '#4A0E4E',
  violet: '#7000FF',
  gold: '#D4AF37',
  blue: '#103466',
  neela: '#103466',
  red: '#781224',
  laal: '#781224',
  pink: '#b52b65',
  green: '#164a32',
  hara: '#164a32',
  gray: '#44464e',
  grey: '#44464e'
};

export function getSavedGeminiKey() {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveGeminiKey(key) {
  try {
    if (key && key.trim()) localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {}
}

/**
 * Gemini Generative Image-to-Image Editing via Google Generative Language API
 */
export async function runGeminiGenerativeEdit(rawPrompt, apiKey, modelId = 'gemini-2.5-flash-image', onProgress = () => {}) {
  const prompt = (rawPrompt || '').trim();
  if (!prompt) throw new Error('Please enter an editing prompt.');
  if (!apiKey || !apiKey.trim()) {
    throw new Error('Gemini API key required for Gemini Generative Edit. Paste a free key from Google AI Studio or switch to Local Browser AI.');
  }

  const agreed = await askServerUpscaleConsent();
  if (!agreed) {
    throw new Error('Cancelled: Photo was not sent to Gemini servers.');
  }

  onProgress(20, 'Preparing current photo for Gemini AI...');
  const srcCanvas = store.state.editor.sourceCanvas;
  // Cap to 1280px max edge for fast API roundtrip
  let sendCanvas = srcCanvas;
  if (Math.max(srcCanvas.width, srcCanvas.height) > 1280) {
    const s = 1280 / Math.max(srcCanvas.width, srcCanvas.height);
    sendCanvas = document.createElement('canvas');
    sendCanvas.width = Math.round(srcCanvas.width * s);
    sendCanvas.height = Math.round(srcCanvas.height * s);
    sendCanvas.getContext('2d').drawImage(srcCanvas, 0, 0, sendCanvas.width, sendCanvas.height);
  }

  const dataUrl = sendCanvas.toDataURL('image/jpeg', 0.9);
  const base64 = dataUrl.split(',')[1];

  const modelsToTry = [modelId, 'gemini-2.0-flash-exp-image-generation'].filter((v, i, a) => v && a.indexOf(v) === i);
  let lastError = null;

  for (const mdl of modelsToTry) {
    onProgress(55, `Sending prompt to ${mdl}...`);
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mdl)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: `Edit this image cleanly as requested by the user. Preserve realism, lighting, and subject identity unless explicitly changed. Instruction: ${prompt}` },
              { inlineData: { mimeType: 'image/jpeg', data: base64 } }
            ]
          }],
          generationConfig: {
            responseModalities: ['TEXT', 'IMAGE']
          }
        })
      });

      const payload = await resp.json();
      if (!resp.ok) {
        const msg = payload?.error?.message || `Gemini HTTP ${resp.status}`;
        throw new Error(msg);
      }

      const parts = payload?.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find(p => p.inlineData && p.inlineData.data);
      const textPart = parts.find(p => p.text);

      if (!imgPart) {
        throw new Error(textPart?.text || 'Gemini returned text without an edited image.');
      }

      onProgress(88, 'Decoding Gemini edited image...');
      const mime = imgPart.inlineData.mimeType || 'image/png';
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Failed to decode returned image.'));
        img.src = `data:${mime};base64,${imgPart.inlineData.data}`;
      });

      const outCanvas = document.createElement('canvas');
      outCanvas.width = img.naturalWidth || img.width;
      outCanvas.height = img.naturalHeight || img.height;
      outCanvas.getContext('2d').drawImage(img, 0, 0);

      store.loadEditorImage(outCanvas, store.state.editor.fileName, false);
      onProgress(100, `Edited with ${mdl}`);
      return {
        actions: [`Gemini (${mdl}) Generative Edit`, ...(textPart?.text ? [textPart.text.slice(0, 70)] : [])],
        usedApi: true
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Gemini edit failed.');
}

export async function runPromptEdit(rawPrompt, onProgress = () => {}, options = {}) {
  const { mode = 'local', apiKey = '', modelId = 'gemini-2.5-flash-image' } = options;
  const text = (rawPrompt || '').trim();
  if (!text) {
    throw new Error('Please enter an editing prompt first.');
  }

  if (mode === 'gemini') {
    return runGeminiGenerativeEdit(text, apiKey, modelId, onProgress);
  }

  // Optional custom server prompt hook if explicitly enabled in config.js
  if (CONFIG.promptEditApi?.enabled && CONFIG.promptEditApi?.endpoint) {
    const agreed = await askServerUpscaleConsent();
    if (agreed) {
      onProgress(35, 'Sending prompt & image to configured AI server...');
      const src = store.state.editor.sourceCanvas;
      const blob = await new Promise(res => src.toBlob(res, 'image/png'));
      const form = new FormData();
      form.append('image', blob);
      form.append('prompt', text);
      const headers = CONFIG.promptEditApi.apiKey ? { Authorization: `Bearer ${CONFIG.promptEditApi.apiKey}` } : {};
      const resp = await fetch(CONFIG.promptEditApi.endpoint, { method: 'POST', headers, body: form });
      if (resp.ok) {
        const outBlob = await resp.blob();
        const url = URL.createObjectURL(outBlob);
        const img = new Image();
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
        URL.revokeObjectURL(url);
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        store.loadEditorImage(c, store.state.editor.fileName, false);
        onProgress(100, 'AI Prompt applied via Server API');
        return { actions: ['Applied via Server Prompt API'], usedApi: true };
      }
    }
  }

  const p = text.toLowerCase();
  const actions = [];

  if (/\b(reset|original|undo all|saaf reset)\b/.test(p)) {
    store.resetAllEditorEdits();
    onProgress(100, 'Reset all edits to original');
    return { actions: ['Reset all edits to original'], usedApi: false };
  }

  onProgress(10, 'Understanding AI prompt instructions locally...');

  let workingCanvas = store.state.editor.sourceCanvas;
  let bitmapChanged = false;

  if (/\b(auto enhance|enhance|fix photo|improve|behtar|auto fix)\b/.test(p)) {
    onProgress(22, 'Running histogram auto-enhance...');
    workingCanvas = autoEnhanceCanvas(workingCanvas);
    bitmapChanged = true;
    actions.push('Histogram Auto Enhance');
  }

  const wantsBlurBg = /\b(blur background|blur bg|bokeh|portrait blur|background blur|piche blur)\b/.test(p);
  const wantsRemoveBg = /\b(remove background|remove bg|bg hatao|background hatao|cutout|transparent bg|transparent background|change background|background)\b/.test(p);

  if (wantsBlurBg) {
    const seg = await removeBackground(workingCanvas, (pct, lbl) => onProgress(25 + pct * 0.25, lbl));
    workingCanvas = blurBackgroundWithCutout(workingCanvas, seg.canvas, 14);
    bitmapChanged = true;
    actions.push('DSLR Bokeh Background Blur');
  } else if (wantsRemoveBg) {
    const seg = await removeBackground(workingCanvas, (pct, lbl) => onProgress(25 + pct * 0.25, lbl));
    let bgCfg = { mode: 'transparent' };
    if (/\bgradient\b/.test(p)) {
      bgCfg = { mode: 'gradient', grad1: '#4A0E4E', grad2: '#D4AF37' };
      actions.push('Background → Royal Gradient');
    } else {
      let matchedColor = null;
      for (const [name, hex] of Object.entries(COLOR_MAP)) {
        if (new RegExp(`\\b${name}\\b`).test(p)) {
          matchedColor = { name, hex };
          break;
        }
      }
      if (matchedColor) {
        bgCfg = matchedColor.name === 'white' || matchedColor.name === 'safed'
          ? { mode: 'white' }
          : { mode: 'color', color: matchedColor.hex };
        actions.push(`Background → ${matchedColor.name}`);
      } else {
        actions.push('Background Removed (Transparent)');
      }
    }
    workingCanvas = compositeBackground(seg.canvas, bgCfg);
    bitmapChanged = true;
  }

  const wantsSmooth = /\b(smooth|skin|beauty|retouch|chehra|glow skin|soft skin|acne|blemish|pimple|dark circle)\b/.test(p);
  if (wantsSmooth) {
    onProgress(58, 'Detecting face & applying skin retouch...');
    const det = await detectFaces(workingCanvas);
    const res = await applyFaceRetouch(workingCanvas, {
      smooth: /\b(smooth|skin|beauty|retouch|chehra)\b/.test(p) ? 62 : 35,
      darkCircles: /\b(dark circle|eye|retouch|beauty)\b/.test(p) ? 55 : 30,
      autoBlemish: true,
      facesData: det
    });
    workingCanvas = res.canvas;
    bitmapChanged = true;
    actions.push('Face Retouch (Skin + Dark Circles + Blemish)');
  }

  if (/\b(upscale|4x|2x|super resolution|hd upscale)\b/.test(p)) {
    const scale = /\b4x\b/.test(p) ? 4 : 2;
    workingCanvas = lanczosUpscale(workingCanvas, scale, (pct, lbl) => onProgress(65 + pct * 0.25, lbl));
    bitmapChanged = true;
    actions.push(`Lanczos ${scale}x HD Upscale`);
  }

  onProgress(88, 'Applying color grading, lighting & cinema FX...');

  const ed = store.state.editor;
  const nextAdj = { ...ed.adjustments };
  let nextGrading = JSON.parse(JSON.stringify(ed.grading));
  const nextFx = { ...ed.cinematicFx };
  const nextCrop = { ...ed.cropTransform };
  let nextFilter = { ...ed.activeFilter };
  const nextOverlays = [...ed.overlays];

  if (/\b(teal and orange|teal & orange|teal orange|blockbuster)\b/.test(p)) {
    nextGrading = applyLutToGrading('blade-amber');
    nextAdj.contrast += 12;
    nextAdj.vibrance += 18;
    actions.push('Blade Amber / Teal & Orange LUT');
  } else if (/\b(cyberpunk|neon|synthwave|vaporwave|purple neon)\b/.test(p)) {
    nextGrading = applyLutToGrading('cyber-violet');
    nextAdj.vibrance += 28;
    nextAdj.contrast += 16;
    nextFilter = { id: 'neon', intensity: 45 };
    actions.push('Cyberpunk Violet LUT + Neon');
  } else if (/\b(royal gold|wedding|haldi|golden|dune)\b/.test(p)) {
    nextGrading = applyLutToGrading('dune-gold');
    nextAdj.warmth += 24;
    nextAdj.vibrance += 18;
    nextFilter = { id: /\bhaldi\b/.test(p) ? 'haldi-glow' : 'royal-gold', intensity: 60 };
    actions.push('Royal Gold Grading');
  } else if (/\b(noir|black and white|b&w|monochrome|grayscale)\b/.test(p)) {
    nextGrading = applyLutToGrading('noir-silver');
    nextAdj.contrast += 22;
    actions.push('Noir Silver Halide B&W');
  } else if (/\b(vintage|retro|polaroid|old film|35mm)\b/.test(p)) {
    nextGrading = applyLutToGrading('fuji-eterna');
    nextAdj.fade = Math.max(nextAdj.fade, 34);
    nextAdj.grain = Math.max(nextAdj.grain, 32);
    nextAdj.warmth += 16;
    nextFilter = { id: /\bpolaroid\b/.test(p) ? 'polaroid' : 'vintage', intensity: 65 };
    actions.push('Vintage 35mm Film Look');
  } else if (/\b(cinematic|movie|film|hollywood|kodak)\b/.test(p)) {
    nextGrading = applyLutToGrading('kodak-2383');
    nextAdj.contrast += 14;
    nextAdj.vignette = Math.max(nextAdj.vignette, 28);
    actions.push('Kodak 2383 Cinema LUT');
  } else if (/\b(moonlight|moody|cold|midnight)\b/.test(p)) {
    nextGrading = applyLutToGrading('moonlight-teal');
    nextAdj.exposure -= 12;
    nextAdj.vignette = Math.max(nextAdj.vignette, 38);
    actions.push('Moonlight Moody LUT');
  }

  if (/\b(bright|brighter|roshni|ujala|lighten|lighter)\b/.test(p)) {
    nextAdj.exposure += 22;
    nextAdj.brightness += 16;
    nextAdj.shadows += 22;
    actions.push('Brightened Exposure & Shadows');
  }
  if (/\b(darker|dim|low key|shadowy)\b/.test(p)) {
    nextAdj.exposure -= 22;
    nextAdj.brightness -= 14;
    actions.push('Darkened Low-Key Tone');
  }
  if (/\b(contrast|punchy|bold)\b/.test(p)) {
    nextAdj.contrast += 24;
    actions.push('Contrast +24');
  }
  if (/\b(warm|sunlight|sunset|golden hour|dhoop)\b/.test(p)) {
    nextAdj.warmth += 28;
    actions.push('Warmth +28');
  }
  if (/\b(cool|icy|arctic|blue tone)\b/.test(p)) {
    nextAdj.warmth -= 28;
    actions.push('Cool Temperature -28');
  }
  if (/\b(vibrant|pop|colorful|vivid|sat|insta)\b/.test(p)) {
    nextAdj.vibrance += 34;
    nextAdj.saturation += 14;
    nextAdj.clarity += 16;
    actions.push('Vibrant Pop Color');
  }
  if (/\b(sharp|crisp|clear|detail|saaf|clarity)\b/.test(p)) {
    nextAdj.sharpness = Math.min(100, nextAdj.sharpness + 42);
    nextAdj.clarity = Math.min(100, nextAdj.clarity + 26);
    actions.push('Sharpness & Clarity Boost');
  }
  if (/\b(dehaze|haze|fog)\b/.test(p)) {
    nextAdj.dehaze += 38;
    actions.push('Dehaze +38');
  }
  if (/\b(dreamy|pastel|soft glow|bloom)\b/.test(p)) {
    nextFx.bloom = Math.max(nextFx.bloom, 42);
    nextAdj.highlights += 12;
    actions.push('Dreamy Highlight Bloom');
  }
  if (/\b(halation)\b/.test(p)) {
    nextFx.halation = Math.max(nextFx.halation, 52);
    actions.push('Film Halation');
  }
  if (/\b(chromatic|aberration|lens fringe)\b/.test(p)) {
    nextFx.chromatic = Math.max(nextFx.chromatic, 40);
    actions.push('Chromatic Aberration');
  }
  if (/\b(light leak|flare|sun flare)\b/.test(p)) {
    nextFx.lightLeak = /\b(magenta|purple|pink|neon)\b/.test(p) ? 'magenta-prism' : 'gold-amber';
    nextFx.lightLeakOpacity = 45;
    actions.push(`Light Leak (${nextFx.lightLeak})`);
  }
  if (/\b(anamorphic|cinema bars|letterbox|widescreen)\b/.test(p)) {
    nextFx.anamorphic = '2.39:1';
    actions.push('Anamorphic 2.39:1 Bars');
  }
  if (/\b(vignette)\b/.test(p)) {
    nextAdj.vignette = Math.max(nextAdj.vignette, 42);
    actions.push('Optical Vignette');
  }
  if (/\b(grain|noise)\b/.test(p)) {
    nextAdj.grain = Math.max(nextAdj.grain, 34);
    actions.push('35mm Film Grain');
  }

  if (/\b(sketch|pencil)\b/.test(p)) {
    nextFilter = { id: 'pencil-sketch', intensity: 95 };
    actions.push('Pencil Sketch Filter');
  } else if (/\b(cartoon|comic|anime)\b/.test(p)) {
    nextFilter = { id: 'cartoon', intensity: 95 };
    actions.push('Cartoon Filter');
  } else if (/\b(glitch)\b/.test(p)) {
    nextFilter = { id: 'glitch', intensity: 85 };
    actions.push('Glitch Filter');
  }

  if (/\b(auto crop|crop face|face crop)\b/.test(p)) {
    const det = await detectFaces(workingCanvas);
    const f = det.faces[0];
    if (f) {
      const padX = f.width * 0.65;
      const padY = f.height * 0.55;
      const x = Math.max(0, f.x - padX * 0.5);
      const y = Math.max(0, f.y - padY * 0.4);
      nextCrop.cropRect = { x, y, w: Math.min(1 - x, f.width + padX), h: Math.min(1 - y, f.height + padY) };
      actions.push('AI Face Auto-Crop');
    }
  }
  if (/\b(passport)\b/.test(p)) {
    const target = 35 / 45;
    const cur = workingCanvas.width / workingCanvas.height;
    if (cur > target) {
      const w = (workingCanvas.height * target) / workingCanvas.width;
      nextCrop.cropRect = { x: (1 - w) / 2, y: 0, w, h: 1 };
    } else {
      const h = (workingCanvas.width / target) / workingCanvas.height;
      nextCrop.cropRect = { x: 0, y: (1 - h) / 2, w: 1, h };
    }
    nextCrop.aspect = 'passport';
    actions.push('Passport 35:45 Crop');
  } else if (/\b(1:1|square)\b/.test(p)) {
    const cur = workingCanvas.width / workingCanvas.height;
    if (cur > 1) {
      const w = workingCanvas.height / workingCanvas.width;
      nextCrop.cropRect = { x: (1 - w) / 2, y: 0, w, h: 1 };
    } else {
      const h = workingCanvas.width / workingCanvas.height;
      nextCrop.cropRect = { x: 0, y: (1 - h) / 2, w: 1, h };
    }
    nextCrop.aspect = '1:1';
    actions.push('1:1 Square Crop');
  }

  const quoteMatch = text.match(/["']([^"']{1,40})["']/);
  if (quoteMatch && /\b(text|title|watermark|caption|likho)\b/.test(p)) {
    const isWm = /\bwatermark\b/.test(p);
    nextOverlays.push({
      type: isWm ? 'watermark-text' : 'text',
      text: quoteMatch[1],
      x: isWm ? 0.78 : 0.5,
      y: isWm ? 0.9 : 0.82,
      fontSize: isWm ? 0.04 : 0.075,
      fontFamily: isWm ? 'Montserrat, sans-serif' : 'Playfair Display, serif',
      color: '#F9E2AF',
      shadow: true,
      bold: true,
      italic: !isWm,
      rotation: 0,
      opacity: isWm ? 0.6 : 1
    });
    actions.push(`Added ${isWm ? 'Watermark' : 'Text'}: "${quoteMatch[1]}"`);
  }

  for (const k of Object.keys(createDefaultAdjustments())) {
    if (typeof nextAdj[k] === 'number') {
      const min = k === 'sharpness' || k === 'fade' || k === 'grain' ? 0 : k === 'clarity' ? -50 : -100;
      nextAdj[k] = Math.max(min, Math.min(100, Math.round(nextAdj[k])));
    }
  }

  if (actions.length === 0) {
    workingCanvas = autoEnhanceCanvas(workingCanvas);
    bitmapChanged = true;
    nextAdj.vibrance += 18;
    nextAdj.clarity += 16;
    nextAdj.contrast += 10;
    actions.push('Smart AI Auto-Balance, Vibrance & Clarity (Tip: Switch to Gemini Generative Mode for scene/outfit/object synthesis)');
  }

  store.updateEditor(state => {
    if (bitmapChanged) state.sourceCanvas = workingCanvas;
    state.adjustments = nextAdj;
    state.grading = nextGrading;
    state.cinematicFx = nextFx;
    state.cropTransform = nextCrop;
    state.activeFilter = nextFilter;
    state.overlays = nextOverlays;
  }, `AI Prompt: ${text.slice(0, 28)}`, bitmapChanged);

  onProgress(100, `Applied ${actions.length} AI prompt action${actions.length > 1 ? 's' : ''}`);
  return { actions, usedApi: false };
}
