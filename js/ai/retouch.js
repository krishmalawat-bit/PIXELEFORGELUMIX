/**
 * Face Retouch Engine
 * - Edge-preserving bilateral skin smoothing inside detected face bounding box
 * - Dark circle brightening under detected eyes
 * - Auto blemish reduction + interactive blemish heal brush
 */
import { detectFaces } from './face-detect.js';

function isSkin(r, g, b) {
  return r > 80 && g > 38 && b > 18 && r > g && r > b && Math.abs(r - g) > 10;
}

export async function applyFaceRetouch(srcCanvas, options = {}) {
  const { smooth = 45, darkCircles = 35, autoBlemish = false, facesData = null } = options;
  const detection = facesData || await detectFaces(srcCanvas);

  const out = document.createElement('canvas');
  out.width = srcCanvas.width;
  out.height = srcCanvas.height;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(srcCanvas, 0, 0);

  if (smooth <= 0 && darkCircles <= 0 && !autoBlemish) {
    return { canvas: out, detection };
  }

  const w = out.width;
  const h = out.height;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const copy = new Uint8ClampedArray(d);

  detection.faces.forEach(face => {
    const x0 = Math.max(2, Math.floor(face.x * w));
    const y0 = Math.max(2, Math.floor(face.y * h));
    const x1 = Math.min(w - 3, Math.ceil((face.x + face.width) * w));
    const y1 = Math.min(h - 3, Math.ceil((face.y + face.height) * h));

    // 1. Skin smoothing (edge-preserving bilateral neighborhood average)
    if (smooth > 0) {
      const blend = (smooth / 100) * 0.72;
      const radius = 2;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const idx = (y * w + x) * 4;
          const cr = copy[idx], cg = copy[idx + 1], cb = copy[idx + 2];
          if (!isSkin(cr, cg, cb)) continue;

          let sr = 0, sg = 0, sb = 0, wtSum = 0;
          for (let dy = -radius; dy <= radius; dy++) {
            const ny = y + dy;
            if (ny < 0 || ny >= h) continue;
            for (let dx = -radius; dx <= radius; dx++) {
              const nx = x + dx;
              if (nx < 0 || nx >= w) continue;
              const ni = (ny * w + nx) * 4;
              const diff = Math.abs(copy[ni] - cr) + Math.abs(copy[ni + 1] - cg) + Math.abs(copy[ni + 2] - cb);
              if (diff < 52) {
                const wt = 1 - diff / 56;
                sr += copy[ni] * wt;
                sg += copy[ni + 1] * wt;
                sb += copy[ni + 2] * wt;
                wtSum += wt;
              }
            }
          }
          if (wtSum > 0) {
            d[idx] = cr * (1 - blend) + (sr / wtSum) * blend;
            d[idx + 1] = cg * (1 - blend) + (sg / wtSum) * blend;
            d[idx + 2] = cb * (1 - blend) + (sb / wtSum) * blend;
          }
        }
      }
    }

    // 2. Dark circles brightening under both eyes
    if (darkCircles > 0 && face.eyes && face.eyes.length) {
      const strength = (darkCircles / 100) * 26;
      const rx = Math.max(8, face.width * w * 0.14);
      const ry = Math.max(5, face.height * h * 0.065);
      face.eyes.forEach(eye => {
        const ex = eye.x * w;
        const ey = eye.y * h + ry * 1.45; // directly under eye
        for (let y = Math.max(0, Math.floor(ey - ry)); y <= Math.min(h - 1, Math.ceil(ey + ry)); y++) {
          for (let x = Math.max(0, Math.floor(ex - rx)); x <= Math.min(w - 1, Math.ceil(ex + rx)); x++) {
            const dist = Math.hypot((x - ex) / rx, (y - ey) / ry);
            if (dist >= 1) continue;
            const falloff = (1 - dist) * (1 - dist);
            const idx = (y * w + x) * 4;
            d[idx] = Math.min(255, d[idx] + strength * falloff * 1.05);
            d[idx + 1] = Math.min(255, d[idx + 1] + strength * falloff * 0.92);
            d[idx + 2] = Math.min(255, d[idx + 2] + strength * falloff * 0.72);
          }
        }
      });
    }

    // 3. Auto blemish pass (suppresses isolated dark spots inside skin region)
    if (autoBlemish) {
      for (let y = y0 + 2; y < y1 - 2; y++) {
        for (let x = x0 + 2; x < x1 - 2; x++) {
          const idx = (y * w + x) * 4;
          const lum = 0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2];
          if (!isSkin(d[idx], d[idx + 1], d[idx + 2])) continue;
          const nIdx1 = ((y - 2) * w + x) * 4;
          const nIdx2 = ((y + 2) * w + x) * 4;
          const avgLum = 0.5 * (
            0.299 * d[nIdx1] + 0.587 * d[nIdx1 + 1] + 0.114 * d[nIdx1 + 2] +
            0.299 * d[nIdx2] + 0.587 * d[nIdx2 + 1] + 0.114 * d[nIdx2 + 2]
          );
          if (avgLum - lum > 18) {
            d[idx] = (d[nIdx1] + d[nIdx2]) * 0.5;
            d[idx + 1] = (d[nIdx1 + 1] + d[nIdx2 + 1]) * 0.5;
            d[idx + 2] = (d[nIdx1 + 2] + d[nIdx2 + 2]) * 0.5;
          }
        }
      }
    }
  });

  ctx.putImageData(img, 0, 0);
  return { canvas: out, detection };
}

/**
 * Interactive blemish healing brush stamp at normalized canvas coordinates (nx, ny)
 */
export function healSpotOnCanvas(canvas, nx, ny, radiusPx = 14) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const cx = Math.round(nx * canvas.width);
  const cy = Math.round(ny * canvas.height);
  const r = Math.max(4, Math.round(radiusPx));

  const x0 = Math.max(0, cx - r);
  const y0 = Math.max(0, cy - r);
  const x1 = Math.min(canvas.width - 1, cx + r);
  const y1 = Math.min(canvas.height - 1, cy + r);
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  if (bw < 3 || bh < 3) return;

  const img = ctx.getImageData(x0, y0, bw, bh);
  const d = img.data;

  // Sample perimeter average skin tone around the brush circle
  let pr = 0, pg = 0, pb = 0, pCount = 0;
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const dist = Math.hypot(x + x0 - cx, y + y0 - cy);
      if (dist >= r * 0.72 && dist <= r) {
        const i = (y * bw + x) * 4;
        pr += d[i]; pg += d[i + 1]; pb += d[i + 2];
        pCount++;
      }
    }
  }
  if (!pCount) return;
  pr /= pCount; pg /= pCount; pb /= pCount;

  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const dist = Math.hypot(x + x0 - cx, y + y0 - cy);
      if (dist < r) {
        const w = Math.pow(1 - dist / r, 1.5) * 0.78;
        const i = (y * bw + x) * 4;
        d[i] = d[i] * (1 - w) + pr * w;
        d[i + 1] = d[i + 1] * (1 - w) + pg * w;
        d[i + 2] = d[i + 2] * (1 - w) + pb * w;
      }
    }
  }

  ctx.putImageData(img, x0, y0);
}
