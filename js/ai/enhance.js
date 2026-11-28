/**
 * One-Click Histogram-Based Auto Enhance
 * Computes 1%-99% luminance histogram stretch + gentle gray-world white balance + vibrance boost.
 */

export function autoEnhanceCanvas(srcCanvas) {
  const out = document.createElement('canvas');
  out.width = srcCanvas.width;
  out.height = srcCanvas.height;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(srcCanvas, 0, 0);

  const img = ctx.getImageData(0, 0, out.width, out.height);
  const d = img.data;
  const totalPixels = out.width * out.height;
  const hist = new Uint32Array(256);

  let sumR = 0, sumG = 0, sumB = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    hist[lum]++;
    sumR += r;
    sumG += g;
    sumB += b;
  }

  // Find 1% low and 99% high luminance bounds
  const lowTarget = totalPixels * 0.012;
  const highTarget = totalPixels * 0.988;
  let cum = 0;
  let low = 0, high = 255;
  for (let i = 0; i < 256; i++) {
    cum += hist[i];
    if (cum >= lowTarget && low === 0) low = i;
    if (cum >= highTarget) { high = i; break; }
  }
  const range = Math.max(24, high - low);

  // Subtle gray-world white balance gains (clamped & blended 35% to stay natural)
  const avgR = sumR / totalPixels || 128;
  const avgG = sumG / totalPixels || 128;
  const avgB = sumB / totalPixels || 128;
  const gray = (avgR + avgG + avgB) / 3;
  const gainR = 1 + Math.max(-0.18, Math.min(0.18, (gray / avgR - 1) * 0.35));
  const gainG = 1 + Math.max(-0.14, Math.min(0.14, (gray / avgG - 1) * 0.35));
  const gainB = 1 + Math.max(-0.18, Math.min(0.18, (gray / avgB - 1) * 0.35));

  for (let i = 0; i < d.length; i += 4) {
    let r = ((d[i] - low) / range) * 255 * gainR;
    let g = ((d[i + 1] - low) / range) * 255 * gainG;
    let b = ((d[i + 2] - low) / range) * 255 * gainB;

    // Gentle vibrance boost
    const maxC = Math.max(r, g, b);
    const avgC = (r + g + b) / 3;
    const satBoost = 0.14 * (1 - Math.min(1, (maxC - avgC) / 128));
    r += (r - avgC) * satBoost;
    g += (g - avgC) * satBoost;
    b += (b - avgC) * satBoost;

    d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }

  ctx.putImageData(img, 0, 0);
  return out;
}
