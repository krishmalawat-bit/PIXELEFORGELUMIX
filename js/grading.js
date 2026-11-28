/**
 * PixelForge Pro Color Grading & Cinematic Effects Engine
 * - 19 Pro Adjustments (Exposure, Contrast, Highlights, Shadows, Whites, Blacks,
 *   Vibrance, Saturation, Warmth, Tint, Dehaze, Clarity, Fade, Grain, Vignette, Sharpness)
 * - 3-Way Color Wheels (Lift/Shadows, Gamma/Midtones, Gain/Highlights: angle, intensity, luma)
 * - 8-Band HSL Color Mixer (Reds, Oranges, Yellows, Greens, Aquas, Blues, Purples, Magentas)
 * - Master + RGB Tone Curves (monotone cubic/piecewise 256-entry LUT)
 * - Split Toning (Shadow hue/sat, Highlight hue/sat, Balance)
 * - Cinematic FX (Halation/Bloom, Chromatic Aberration, Light Leaks, Anamorphic Letterbox)
 * - Cinema Film LUT Presets & Live RGB Histogram
 */

export const HSL_BANDS = [
  { id: 'red', label: 'Reds', center: 0, color: '#ff4757' },
  { id: 'orange', label: 'Oranges', center: 30, color: '#ff8c42' },
  { id: 'yellow', label: 'Yellows', center: 60, color: '#ffd32a' },
  { id: 'green', label: 'Greens', center: 120, color: '#2ed573' },
  { id: 'aqua', label: 'Aquas', center: 180, color: '#1e90ff' },
  { id: 'blue', label: 'Blues', center: 225, color: '#5352ed' },
  { id: 'purple', label: 'Purples', center: 275, color: '#9b59b6' },
  { id: 'magenta', label: 'Magentas', center: 320, color: '#ff00a8' }
];

export const CINEMA_LUTS = [
  {
    id: 'none',
    name: 'Neutral Raw',
    desc: 'Zero color grading',
    patch: null
  },
  {
    id: 'kodak-2383',
    name: 'Kodak 2383 Print',
    desc: 'Classic Hollywood film print contrast & rich amber-teal curve',
    patch: {
      wheels: {
        shadows: { angle: 198, intensity: 0.24, luma: -6 },
        midtones: { angle: 34, intensity: 0.14, luma: 2 },
        highlights: { angle: 44, intensity: 0.26, luma: 6 }
      },
      splitTone: { shadowHue: 196, shadowSat: 24, highlightHue: 42, highlightSat: 26, balance: 10 },
      curves: {
        master: [[0, 6], [64, 52], [128, 128], [192, 204], [255, 248]],
        r: [[0, 0], [128, 132], [255, 255]],
        g: [[0, 0], [128, 128], [255, 252]],
        b: [[0, 8], [128, 122], [255, 236]]
      }
    }
  },
  {
    id: 'blade-amber',
    name: 'Blade Amber & Neon',
    desc: 'Sci-fi deep teal shadows with burning desert gold highlights',
    patch: {
      wheels: {
        shadows: { angle: 188, intensity: 0.34, luma: -10 },
        midtones: { angle: 28, intensity: 0.18, luma: -2 },
        highlights: { angle: 38, intensity: 0.38, luma: 8 }
      },
      splitTone: { shadowHue: 186, shadowSat: 34, highlightHue: 36, highlightSat: 38, balance: 15 },
      curves: {
        master: [[0, 10], [64, 50], [128, 126], [192, 202], [255, 246]],
        r: [[0, 0], [128, 134], [255, 255]],
        g: [[0, 4], [128, 126], [255, 244]],
        b: [[0, 14], [128, 118], [255, 224]]
      }
    }
  },
  {
    id: 'fuji-eterna',
    name: 'Fuji Eterna Soft',
    desc: 'Silky lifted blacks, gentle cyan-green shadows & natural skin',
    patch: {
      wheels: {
        shadows: { angle: 168, intensity: 0.16, luma: 8 },
        midtones: { angle: 40, intensity: 0.08, luma: 2 },
        highlights: { angle: 50, intensity: 0.12, luma: -2 }
      },
      splitTone: { shadowHue: 170, shadowSat: 16, highlightHue: 46, highlightSat: 14, balance: 0 },
      curves: {
        master: [[0, 16], [64, 68], [128, 130], [192, 194], [255, 242]],
        r: [[0, 4], [128, 128], [255, 250]],
        g: [[0, 6], [128, 130], [255, 252]],
        b: [[0, 8], [128, 126], [255, 244]]
      }
    }
  },
  {
    id: 'cyber-violet',
    name: 'Cyberpunk Violet',
    desc: 'Electric magenta-violet midtones & deep indigo shadows',
    patch: {
      wheels: {
        shadows: { angle: 238, intensity: 0.32, luma: -6 },
        midtones: { angle: 308, intensity: 0.24, luma: 0 },
        highlights: { angle: 184, intensity: 0.22, luma: 8 }
      },
      splitTone: { shadowHue: 255, shadowSat: 32, highlightHue: 318, highlightSat: 26, balance: -8 },
      curves: {
        master: [[0, 4], [64, 52], [128, 130], [192, 206], [255, 255]],
        r: [[0, 8], [128, 136], [255, 255]],
        g: [[0, 0], [128, 118], [255, 242]],
        b: [[0, 16], [128, 146], [255, 255]]
      }
    }
  },
  {
    id: 'dune-gold',
    name: 'Dune Royal Gold',
    desc: 'Sun-baked champagne golds with warm bronze shadows',
    patch: {
      wheels: {
        shadows: { angle: 28, intensity: 0.24, luma: -4 },
        midtones: { angle: 42, intensity: 0.22, luma: 4 },
        highlights: { angle: 48, intensity: 0.34, luma: 6 }
      },
      splitTone: { shadowHue: 28, shadowSat: 24, highlightHue: 46, highlightSat: 34, balance: 20 },
      curves: {
        master: [[0, 8], [64, 58], [128, 132], [192, 202], [255, 250]],
        r: [[0, 6], [128, 138], [255, 255]],
        g: [[0, 2], [128, 128], [255, 246]],
        b: [[0, 0], [128, 108], [255, 218]]
      }
    }
  },
  {
    id: 'moonlight-teal',
    name: 'Moonlight Cinema',
    desc: 'Moody midnight sapphire shadows with crisp silver highlights',
    patch: {
      wheels: {
        shadows: { angle: 215, intensity: 0.36, luma: -10 },
        midtones: { angle: 200, intensity: 0.14, luma: -4 },
        highlights: { angle: 195, intensity: 0.14, luma: 4 }
      },
      splitTone: { shadowHue: 215, shadowSat: 34, highlightHue: 195, highlightSat: 14, balance: -15 },
      curves: {
        master: [[0, 4], [64, 48], [128, 122], [192, 196], [255, 248]],
        r: [[0, 0], [128, 114], [255, 240]],
        g: [[0, 4], [128, 126], [255, 250]],
        b: [[0, 14], [128, 142], [255, 255]]
      }
    }
  },
  {
    id: 'noir-silver',
    name: 'Noir Silver Halide',
    desc: 'High-contrast monochrome with deep crushed blacks',
    patch: {
      wheels: {
        shadows: { angle: 210, intensity: 0.08, luma: -12 },
        midtones: { angle: 0, intensity: 0, luma: 0 },
        highlights: { angle: 45, intensity: 0.08, luma: 10 }
      },
      splitTone: { shadowHue: 210, shadowSat: 6, highlightHue: 45, highlightSat: 6, balance: 0 },
      curves: {
        master: [[0, 0], [64, 42], [128, 128], [192, 214], [255, 255]],
        r: [[0, 0], [128, 128], [255, 255]],
        g: [[0, 0], [128, 128], [255, 255]],
        b: [[0, 0], [128, 128], [255, 255]]
      },
      desaturate: true
    }
  }
];

export function createDefaultGrading() {
  const hsl = {};
  HSL_BANDS.forEach(b => {
    hsl[b.id] = { h: 0, s: 0, l: 0 };
  });
  return {
    lutId: 'none',
    lutIntensity: 100,
    desaturate: false,
    wheels: {
      shadows: { angle: 0, intensity: 0, luma: 0 },
      midtones: { angle: 0, intensity: 0, luma: 0 },
      highlights: { angle: 0, intensity: 0, luma: 0 }
    },
    splitTone: {
      shadowHue: 205,
      shadowSat: 0,
      highlightHue: 42,
      highlightSat: 0,
      balance: 0
    },
    hsl,
    curves: {
      master: [[0, 0], [64, 64], [128, 128], [192, 192], [255, 255]],
      r: [[0, 0], [128, 128], [255, 255]],
      g: [[0, 0], [128, 128], [255, 255]],
      b: [[0, 0], [128, 128], [255, 255]]
    }
  };
}

export function createDefaultCinematicFx() {
  return {
    anamorphic: 'off', // 'off' | '2.39:1' | '1.85:1'
    halation: 0,       // 0..100 red-amber film highlight glow
    bloom: 0,          // 0..100 soft dreamy highlight bloom
    chromatic: 0,      // 0..100 RGB lens fringing
    lightLeak: 'none', // 'none' | 'gold-amber' | 'magenta-prism' | 'sunset-flare'
    lightLeakOpacity: 45
  };
}

function hslToRgbTuple(hDeg, s01 = 1) {
  const h = ((hDeg % 360) + 360) % 360;
  const c = s01;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return [r - 0.333, g - 0.333, b - 0.333];
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return [h, s, l];
}

function hslToRgbBytes(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  if (s === 0) {
    const v = l * 255;
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = t => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [
    hue2rgb(h / 360 + 1 / 3) * 255,
    hue2rgb(h / 360) * 255,
    hue2rgb(h / 360 - 1 / 3) * 255
  ];
}

function buildCurveLut(points) {
  const lut = new Uint8Array(256);
  const pts = [...points].sort((a, b) => a[0] - b[0]);
  if (!pts.length) {
    for (let i = 0; i < 256; i++) lut[i] = i;
    return lut;
  }
  for (let x = 0; x < 256; x++) {
    if (x <= pts[0][0]) {
      lut[x] = Math.max(0, Math.min(255, Math.round(pts[0][1])));
      continue;
    }
    if (x >= pts[pts.length - 1][0]) {
      lut[x] = Math.max(0, Math.min(255, Math.round(pts[pts.length - 1][1])));
      continue;
    }
    let idx = 0;
    while (idx < pts.length - 1 && x > pts[idx + 1][0]) idx++;
    const p0 = pts[Math.max(0, idx - 1)];
    const p1 = pts[idx];
    const p2 = pts[idx + 1];
    const p3 = pts[Math.min(pts.length - 1, idx + 2)];
    const span = Math.max(1, p2[0] - p1[0]);
    const t = (x - p1[0]) / span;
    const t2 = t * t;
    const t3 = t2 * t;
    // Catmull-Rom smooth spline
    const y = 0.5 * (
      (2 * p1[1]) +
      (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
    );
    lut[x] = Math.max(0, Math.min(255, Math.round(y)));
  }
  return lut;
}

function hasActiveHsl(hsl) {
  if (!hsl) return false;
  for (const k in hsl) {
    const b = hsl[k];
    if (b && (Math.abs(b.h) > 0.5 || Math.abs(b.s) > 0.5 || Math.abs(b.l) > 0.5)) return true;
  }
  return false;
}

/**
 * Applies full Pro Adjustments + Color Grading (Wheels, Split Tone, Curves, HSL) in one fast pixel pass.
 */
export function applyProAdjustmentsAndGrading(canvas, adj, grading) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { width, height } = canvas;
  if (!width || !height) return;

  const a = adj || {};
  const g = grading || {};

  const exposureMul = Math.pow(2, (a.exposure || 0) / 50); // -100..100 => 0.25x..4x
  const brightShift = (a.brightness || 0) * 1.15;
  const contrastFactor = Math.pow((100 + (a.contrast || 0)) / 100, 1.35);
  const highlights = (a.highlights || 0) / 100;
  const shadows = (a.shadows || 0) / 100;
  const whites = (a.whites || 0) / 100;
  const blacks = (a.blacks || 0) / 100;
  const warmth = (a.warmth || 0) * 0.6;
  const tint = (a.tint || 0) * 0.55;
  const sat = (a.saturation || 0) / 100;
  const vibrance = (a.vibrance || 0) / 100;
  const dehaze = (a.dehaze || 0) / 100;
  const clarity = (a.clarity || 0) / 100;
  const fade = (a.fade || 0) / 100;
  const grain = a.grain || 0;
  const vignette = (a.vignette || 0) / 100;

  // Color wheels
  const wheels = g.wheels || {};
  const shW = wheels.shadows || { angle: 0, intensity: 0, luma: 0 };
  const midW = wheels.midtones || { angle: 0, intensity: 0, luma: 0 };
  const hiW = wheels.highlights || { angle: 0, intensity: 0, luma: 0 };
  const shTint = shW.intensity > 0 ? hslToRgbTuple(shW.angle, shW.intensity * 95) : [0, 0, 0];
  const midTint = midW.intensity > 0 ? hslToRgbTuple(midW.angle, midW.intensity * 85) : [0, 0, 0];
  const hiTint = hiW.intensity > 0 ? hslToRgbTuple(hiW.angle, hiW.intensity * 95) : [0, 0, 0];

  // Split tone
  const st = g.splitTone || {};
  const stShRgb = (st.shadowSat || 0) > 0 ? hslToRgbTuple(st.shadowHue || 0, (st.shadowSat || 0) * 0.85) : [0, 0, 0];
  const stHiRgb = (st.highlightSat || 0) > 0 ? hslToRgbTuple(st.highlightHue || 0, (st.highlightSat || 0) * 0.85) : [0, 0, 0];
  const stBal = (st.balance || 0) / 200; // -0.5..0.5

  // Curves LUTs
  const curves = g.curves || {};
  const mLut = curves.master ? buildCurveLut(curves.master) : null;
  const rLut = curves.r ? buildCurveLut(curves.r) : null;
  const gLut = curves.g ? buildCurveLut(curves.g) : null;
  const bLut = curves.b ? buildCurveLut(curves.b) : null;

  const useHsl = hasActiveHsl(g.hsl);
  const desaturate = Boolean(g.desaturate);

  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;

  // Local contrast clarity copy only if clarity > 0
  let blurCopy = null;
  if (Math.abs(clarity) > 0.02) {
    blurCopy = new Uint8ClampedArray(d);
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let r = d[i];
      let gr = d[i + 1];
      let b = d[i + 2];

      // 1. Exposure + Temperature + Tint + Dehaze
      if (exposureMul !== 1) {
        r *= exposureMul;
        gr *= exposureMul;
        b *= exposureMul;
      }
      r += brightShift + warmth - tint * 0.35;
      gr += brightShift + warmth * 0.12 - tint;
      b += brightShift - warmth * 0.9 + tint * 0.35;

      if (dehaze !== 0) {
        const minC = Math.min(r, gr, b);
        const shift = dehaze * 28;
        r = (r - minC * dehaze * 0.22) * (1 + dehaze * 0.18) - shift * 0.25;
        gr = (gr - minC * dehaze * 0.22) * (1 + dehaze * 0.18) - shift * 0.25;
        b = (b - minC * dehaze * 0.22) * (1 + dehaze * 0.18) - shift * 0.25;
      }

      // 2. Tone Zones (Blacks, Shadows, Highlights, Whites)
      const lum01 = Math.max(0, Math.min(1, (0.299 * r + 0.587 * gr + 0.114 * b) / 255));
      const shMask = Math.pow(1 - lum01, 2);
      const hiMask = Math.pow(lum01, 2);
      const blkMask = Math.pow(Math.max(0, 1 - lum01 * 2.2), 2);
      const whtMask = Math.pow(Math.max(0, (lum01 - 0.55) / 0.45), 2);

      const zoneShift =
        shadows * 68 * shMask +
        highlights * 68 * hiMask +
        blacks * 54 * blkMask +
        whites * 54 * whtMask;
      r += zoneShift;
      gr += zoneShift;
      b += zoneShift;

      // 3. Contrast
      if (contrastFactor !== 1) {
        r = (r - 127.5) * contrastFactor + 127.5;
        gr = (gr - 127.5) * contrastFactor + 127.5;
        b = (b - 127.5) * contrastFactor + 127.5;
      }

      // 4. Clarity (local midtone micro-contrast)
      if (blurCopy && x > 1 && x < width - 2 && y > 1 && y < height - 2) {
        const up = ((y - 2) * width + x) * 4;
        const dn = ((y + 2) * width + x) * 4;
        const lf = (y * width + (x - 2)) * 4;
        const rt = (y * width + (x + 2)) * 4;
        const avgR = (blurCopy[up] + blurCopy[dn] + blurCopy[lf] + blurCopy[rt]) * 0.25;
        const avgG = (blurCopy[up + 1] + blurCopy[dn + 1] + blurCopy[lf + 1] + blurCopy[rt + 1]) * 0.25;
        const avgB = (blurCopy[up + 2] + blurCopy[dn + 2] + blurCopy[lf + 2] + blurCopy[rt + 2]) * 0.25;
        const midWt = 1 - Math.abs(lum01 - 0.5) * 1.4;
        const amt = clarity * 0.55 * Math.max(0.2, midWt);
        r += (r - avgR) * amt;
        gr += (gr - avgG) * amt;
        b += (b - avgB) * amt;
      }

      // 5. Vibrance & Saturation
      if (sat !== 0 || vibrance !== 0) {
        const avg = (r + gr + b) / 3;
        const maxC = Math.max(r, gr, b);
        const curSat = (maxC - Math.min(r, gr, b)) / 255;
        const vibAmt = vibrance * (1 - curSat);
        const totalSat = 1 + sat + vibAmt;
        r = avg + (r - avg) * Math.max(0, totalSat);
        gr = avg + (gr - avg) * Math.max(0, totalSat);
        b = avg + (b - avg) * Math.max(0, totalSat);
      }

      // 6. 3-Way Color Wheels (Lift / Gamma / Gain) + Split Toning
      const midMask = Math.max(0, 1 - Math.abs(lum01 - 0.5) * 2);
      const balLum = Math.max(0, Math.min(1, lum01 - stBal));
      const stShW = 1 - balLum;
      const stHiW = balLum;

      r += shTint[0] * shMask + midTint[0] * midMask + hiTint[0] * hiMask + (shW.luma || 0) * 0.65 * shMask + (midW.luma || 0) * 0.65 * midMask + (hiW.luma || 0) * 0.65 * hiMask;
      gr += shTint[1] * shMask + midTint[1] * midMask + hiTint[1] * hiMask + (shW.luma || 0) * 0.65 * shMask + (midW.luma || 0) * 0.65 * midMask + (hiW.luma || 0) * 0.65 * hiMask;
      b += shTint[2] * shMask + midTint[2] * midMask + hiTint[2] * hiMask + (shW.luma || 0) * 0.65 * shMask + (midW.luma || 0) * 0.65 * midMask + (hiW.luma || 0) * 0.65 * hiMask;

      r += stShRgb[0] * stShW + stHiRgb[0] * stHiW;
      gr += stShRgb[1] * stShW + stHiRgb[1] * stHiW;
      b += stShRgb[2] * stShW + stHiRgb[2] * stHiW;

      // 7. Curves LUT (Master + RGB)
      r = r < 0 ? 0 : r > 255 ? 255 : r;
      gr = gr < 0 ? 0 : gr > 255 ? 255 : gr;
      b = b < 0 ? 0 : b > 255 ? 255 : b;

      if (mLut) {
        r = mLut[r | 0];
        gr = mLut[gr | 0];
        b = mLut[b | 0];
      }
      if (rLut) r = rLut[r | 0];
      if (gLut) gr = gLut[gr | 0];
      if (bLut) b = bLut[b | 0];

      // 8. 8-Band HSL Color Mixer
      if (useHsl) {
        const [h, s, l] = rgbToHsl(r, gr, b);
        if (s > 0.03) {
          let dh = 0, ds = 0, dl = 0;
          for (let k = 0; k < HSL_BANDS.length; k++) {
            const band = HSL_BANDS[k];
            const cfg = g.hsl[band.id];
            if (!cfg) continue;
            let dist = Math.abs(h - band.center);
            if (dist > 180) dist = 360 - dist;
            if (dist < 48) {
              const wt = 1 - dist / 48;
              dh += cfg.h * 0.45 * wt;
              ds += (cfg.s / 100) * wt;
              dl += (cfg.l / 200) * wt;
            }
          }
          if (dh !== 0 || ds !== 0 || dl !== 0) {
            const [nr, ng, nb] = hslToRgbBytes(h + dh, s * (1 + ds), l + dl);
            r = nr; gr = ng; b = nb;
          }
        }
      }

      if (desaturate) {
        const mono = 0.299 * r + 0.587 * gr + 0.114 * b;
        r = mono; gr = mono; b = mono;
      }

      // 9. Fade / Matte Blacks & Film Grain
      if (fade > 0) {
        const floor = fade * 34;
        r = floor + r * (1 - fade * 0.14);
        gr = floor + gr * (1 - fade * 0.14);
        b = floor + b * (1 - fade * 0.14);
      }

      if (grain > 0.5) {
        const n = (Math.random() - 0.5) * grain * 1.45;
        r += n; gr += n; b += n;
      }

      d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      d[i + 1] = gr < 0 ? 0 : gr > 255 ? 255 : gr;
      d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
  }

  ctx.putImageData(img, 0, 0);

  // 10. Adjustable Vignette (-100 = bright white edge, +100 = dark cinema edge)
  if (Math.abs(vignette) > 0.02) {
    const cx = width / 2;
    const cy = height / 2;
    const outerR = Math.hypot(cx, cy);
    const vg = ctx.createRadialGradient(cx, cy, outerR * 0.34, cx, cy, outerR);
    const col = vignette > 0 ? '4,2,8' : '255,250,240';
    vg.addColorStop(0, `rgba(${col},0)`);
    vg.addColorStop(1, `rgba(${col},${Math.min(0.88, Math.abs(vignette) * 0.85).toFixed(2)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
  }
}

/**
 * Applies Hollywood / Film Cinematic FX (Chromatic Aberration, Halation, Bloom, Light Leak, Anamorphic Bars)
 */
export function applyCinematicFx(canvas, fx) {
  if (!fx) return;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { width, height } = canvas;
  if (!width || !height) return;

  // 1. Chromatic Aberration (radial RGB channel shift)
  if (fx.chromatic > 1) {
    const shift = Math.max(1, Math.round((fx.chromatic / 100) * width * 0.008));
    const img = ctx.getImageData(0, 0, width, height);
    const src = new Uint8ClampedArray(img.data);
    const d = img.data;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const rx = Math.min(width - 1, x + shift);
        const bx = Math.max(0, x - shift);
        d[idx] = src[(y * width + rx) * 4];
        d[idx + 2] = src[(y * width + bx) * 4 + 2];
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  // 2. Film Halation (warm red-orange glow bleeding from highlights)
  if (fx.halation > 1) {
    const tmp = document.createElement('canvas');
    tmp.width = width;
    tmp.height = height;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(canvas, 0, 0);
    tctx.globalCompositeOperation = 'source-in';
    tctx.fillStyle = 'rgba(255, 68, 28, 0.9)';
    tctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = (fx.halation / 100) * 0.36;
    ctx.filter = `blur(${Math.max(4, Math.round(width * 0.012))}px)`;
    ctx.drawImage(tmp, 0, 0);
    ctx.restore();
  }

  // 3. Soft Highlight Bloom
  if (fx.bloom > 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = (fx.bloom / 100) * 0.42;
    ctx.filter = `blur(${Math.max(6, Math.round(width * 0.018))}px) brightness(1.18)`;
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
  }

  // 4. Procedural Film Light Leaks
  if (fx.lightLeak && fx.lightLeak !== 'none') {
    const alpha = Math.max(0.05, Math.min(0.9, (fx.lightLeakOpacity ?? 45) / 100));
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = alpha;
    if (fx.lightLeak === 'gold-amber') {
      const g = ctx.createRadialGradient(width * 0.08, height * 0.14, 10, width * 0.15, height * 0.25, width * 0.65);
      g.addColorStop(0, 'rgba(255, 224, 130, 0.95)');
      g.addColorStop(0.35, 'rgba(255, 118, 36, 0.65)');
      g.addColorStop(1, 'rgba(255, 60, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    } else if (fx.lightLeak === 'magenta-prism') {
      const g = ctx.createLinearGradient(0, 0, width * 0.75, height);
      g.addColorStop(0, 'rgba(255, 0, 168, 0.75)');
      g.addColorStop(0.32, 'rgba(112, 0, 255, 0.48)');
      g.addColorStop(0.7, 'rgba(212, 175, 55, 0.2)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    } else if (fx.lightLeak === 'sunset-flare') {
      const g = ctx.createRadialGradient(width * 0.88, height * 0.16, 8, width * 0.85, height * 0.22, width * 0.7);
      g.addColorStop(0, 'rgba(255, 244, 210, 0.95)');
      g.addColorStop(0.28, 'rgba(249, 178, 51, 0.68)');
      g.addColorStop(0.65, 'rgba(214, 48, 105, 0.28)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  // 5. Anamorphic Cinema Letterbox Bars (2.39:1 / 1.85:1)
  if (fx.anamorphic && fx.anamorphic !== 'off') {
    const targetAspect = fx.anamorphic === '2.39:1' ? 2.39 : 1.85;
    const curAspect = width / height;
    if (curAspect < targetAspect) {
      const targetH = width / targetAspect;
      const barH = Math.max(4, Math.round((height - targetH) / 2));
      ctx.fillStyle = '#030205';
      ctx.fillRect(0, 0, width, barH);
      ctx.fillRect(0, height - barH, width, barH);
    }
  }
}

/**
 * Computes RGB + Luma 64-bin histogram from a canvas for live scope display
 */
export function computeHistogram(canvas) {
  const bins = 64;
  const r = new Uint32Array(bins);
  const g = new Uint32Array(bins);
  const b = new Uint32Array(bins);
  const l = new Uint32Array(bins);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const step = Math.max(4, Math.floor(data.length / (4 * 8000)) * 4);
  for (let i = 0; i < data.length; i += step) {
    const rv = data[i], gv = data[i + 1], bv = data[i + 2];
    const lv = (0.299 * rv + 0.587 * gv + 0.114 * bv) | 0;
    r[rv >> 2]++;
    g[gv >> 2]++;
    b[bv >> 2]++;
    l[lv >> 2]++;
  }
  return { r, g, b, l, bins };
}

export function drawHistogram(targetCanvas, srcCanvas) {
  if (!targetCanvas || !srcCanvas) return;
  const { r, g, b, l, bins } = computeHistogram(srcCanvas);
  const ctx = targetCanvas.getContext('2d');
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  ctx.clearRect(0, 0, w, h);

  let maxVal = 1;
  for (let i = 1; i < bins - 1; i++) {
    maxVal = Math.max(maxVal, r[i], g[i], b[i], l[i]);
  }

  const drawChannel = (arr, color) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < bins; i++) {
      const x = (i / (bins - 1)) * w;
      const y = h - Math.min(1, arr[i] / maxVal) * (h - 6);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  ctx.globalCompositeOperation = 'screen';
  drawChannel(r, 'rgba(255, 75, 92, 0.45)');
  drawChannel(g, 'rgba(46, 213, 115, 0.45)');
  drawChannel(b, 'rgba(70, 145, 255, 0.45)');
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(249, 226, 175, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < bins; i++) {
    const x = (i / (bins - 1)) * w;
    const y = h - Math.min(1, l[i] / maxVal) * (h - 6);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}
