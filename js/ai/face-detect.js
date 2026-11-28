/**
 * Browser Face Detection with Native FaceDetector API + Local Skin/Geometry Fallback
 */

function isSkinPixel(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return (
    r > 85 &&
    g > 40 &&
    b > 20 &&
    max - min > 15 &&
    Math.abs(r - g) > 12 &&
    r > g &&
    r > b
  );
}

export async function detectFaces(canvas, onProgress = null) {
  if (onProgress) onProgress(15, 'Initializing face detector...');

  // 1. Try native Chromium Shape Detection API if available
  if (typeof window.FaceDetector === 'function') {
    try {
      const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 4 });
      const results = await detector.detect(canvas);
      if (results && results.length) {
        if (onProgress) onProgress(100, 'Face detected via Browser FaceDetector');
        return {
          usedFallback: false,
          source: 'Browser FaceDetector API',
          faces: results.map(f => {
            const b = f.boundingBox;
            return {
              x: b.x / canvas.width,
              y: b.y / canvas.height,
              width: b.width / canvas.width,
              height: b.height / canvas.height,
              eyes: [
                { x: (b.x + b.width * 0.34) / canvas.width, y: (b.y + b.height * 0.42) / canvas.height },
                { x: (b.x + b.width * 0.66) / canvas.width, y: (b.y + b.height * 0.42) / canvas.height }
              ]
            };
          })
        };
      }
    } catch {
      // Fall through to deterministic local detector
    }
  }

  if (onProgress) onProgress(55, 'Running local skin & facial geometry analysis...');

  // 2. Deterministic skin-cluster + portrait geometry fallback
  const probeW = 160;
  const probeH = Math.max(80, Math.round((canvas.height / canvas.width) * probeW));
  const tmp = document.createElement('canvas');
  tmp.width = probeW;
  tmp.height = probeH;
  const ctx = tmp.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0, probeW, probeH);
  const { data } = ctx.getImageData(0, 0, probeW, probeH);

  let sumX = 0, sumY = 0, count = 0;
  let minX = probeW, maxX = 0, minY = probeH, maxY = 0;

  for (let y = Math.floor(probeH * 0.08); y < Math.floor(probeH * 0.85); y++) {
    for (let x = Math.floor(probeW * 0.12); x < Math.floor(probeW * 0.88); x++) {
      const i = (y * probeW + x) * 4;
      if (isSkinPixel(data[i], data[i + 1], data[i + 2])) {
        sumX += x;
        sumY += y;
        count++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (onProgress) onProgress(100, 'Face region ready (Local Fallback)');

  if (count > probeW * probeH * 0.015) {
    const cx = sumX / count / probeW;
    const cy = sumY / count / probeH;
    const bw = Math.min(0.62, Math.max(0.22, (maxX - minX) / probeW));
    const bh = Math.min(0.72, Math.max(0.28, (maxY - minY) / probeH));
    const fx = Math.max(0.05, Math.min(0.95 - bw, cx - bw / 2));
    const fy = Math.max(0.04, Math.min(0.95 - bh, cy - bh * 0.48));
    return {
      usedFallback: true,
      source: 'Local Facial Geometry Fallback',
      faces: [{
        x: fx,
        y: fy,
        width: bw,
        height: bh,
        eyes: [
          { x: fx + bw * 0.34, y: fy + bh * 0.42 },
          { x: fx + bw * 0.66, y: fy + bh * 0.42 }
        ]
      }]
    };
  }

  // Center portrait fallback if no skin cluster dominant
  return {
    usedFallback: true,
    source: 'Center Portrait Heuristic',
    faces: [{
      x: 0.32,
      y: 0.16,
      width: 0.36,
      height: 0.48,
      eyes: [{ x: 0.44, y: 0.36 }, { x: 0.56, y: 0.36 }]
    }]
  };
}
