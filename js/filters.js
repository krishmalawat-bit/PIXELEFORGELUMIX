/**
 * PixelForge 110+ Filter Presets & Pixel/Canvas Rendering Engine
 * Categories:
 *   Classic (15), Cinematic (15), Portrait (15), Wedding (15),
 *   Travel & Nature (15), Social Media (15), Food & Product (10), Fun & Artistic (10)
 * Total = 110 filters.
 */

export const FILTER_CATEGORIES = [
  'All',
  'Favorites',
  'Classic',
  'Cinematic',
  'Portrait',
  'Wedding',
  'Travel & Nature',
  'Social Media',
  'Food & Product',
  'Fun & Artistic'
];

const mk = (id, name, category, cfg = {}) => ({
  id,
  name,
  category,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  sepia: 0,
  blur: 0,
  vignette: 0,
  grain: 0,
  warmth: 0,
  special: null,
  ...cfg
});

export const FILTERS = [
  // ==================== CLASSIC (15) ====================
  mk('bw', 'B&W', 'Classic', { saturation: -100, contrast: 18, brightness: 4 }),
  mk('sepia', 'Sepia', 'Classic', { sepia: 82, contrast: 10, warmth: 18 }),
  mk('vintage', 'Vintage', 'Classic', { sepia: 38, contrast: -10, brightness: 6, saturation: -22, grain: 22, vignette: 35, warmth: 16 }),
  mk('film-grain', 'Film Grain', 'Classic', { contrast: 14, saturation: -12, grain: 42, vignette: 24 }),
  mk('polaroid', 'Polaroid', 'Classic', { brightness: 8, contrast: -8, saturation: -10, sepia: 18, warmth: 14, vignette: 20, special: 'polaroid' }),
  mk('kodachrome', 'Kodachrome', 'Classic', { contrast: 22, saturation: 18, warmth: 12, vignette: 18 }),
  mk('silver-gelatin', 'Silver Gelatin', 'Classic', { saturation: -100, contrast: 32, brightness: -4, grain: 20, vignette: 30 }),
  mk('faded-retro', 'Faded Retro', 'Classic', { brightness: 10, contrast: -22, saturation: -28, sepia: 20, grain: 16 }),
  mk('matte-black', 'Matte Black', 'Classic', { saturation: -65, contrast: -14, brightness: -6, vignette: 28 }),
  mk('warm-chrome', 'Warm Chrome', 'Classic', { warmth: 24, contrast: 16, saturation: 12 }),
  mk('cool-mono', 'Cool Mono', 'Classic', { saturation: -100, contrast: 14, warmth: -22 }),
  mk('antique-print', 'Antique Print', 'Classic', { sepia: 68, brightness: -6, contrast: 12, grain: 28, vignette: 42 }),
  mk('velvia-classic', 'Velvia 50', 'Classic', { contrast: 20, saturation: 32, brightness: -2 }),
  mk('soft-sepia', 'Soft Sepia', 'Classic', { sepia: 45, brightness: 10, contrast: -10 }),
  mk('heritage-77', 'Heritage 77', 'Classic', { sepia: 26, contrast: 8, warmth: 20, grain: 18, vignette: 22 }),

  // ==================== CINEMATIC (15) ====================
  mk('teal-orange', 'Teal & Orange', 'Cinematic', { contrast: 20, saturation: 16, special: 'tealOrange', vignette: 25 }),
  mk('moody', 'Moody', 'Cinematic', { brightness: -12, contrast: 24, saturation: -30, warmth: -10, vignette: 45 }),
  mk('noir', 'Noir', 'Cinematic', { saturation: -100, contrast: 42, brightness: -12, vignette: 55, grain: 26 }),
  mk('blockbuster', 'Blockbuster', 'Cinematic', { contrast: 28, saturation: 14, special: 'tealOrange', brightness: -4, vignette: 32 }),
  mk('cyber-dusk', 'Cyber Dusk', 'Cinematic', { contrast: 22, saturation: 24, hue: -18, special: 'violetSplit', vignette: 34 }),
  mk('anamorphic', 'Anamorphic', 'Cinematic', { contrast: 18, saturation: -14, warmth: -12, vignette: 38 }),
  mk('blade-gold', 'Blade Gold', 'Cinematic', { warmth: 32, contrast: 22, saturation: -16, sepia: 20, vignette: 40 }),
  mk('crimson-drama', 'Crimson Drama', 'Cinematic', { contrast: 26, saturation: 12, hue: -8, vignette: 42 }),
  mk('midnight-blue', 'Midnight Blue', 'Cinematic', { brightness: -14, contrast: 20, warmth: -34, saturation: -18, vignette: 40 }),
  mk('desert-epic', 'Desert Epic', 'Cinematic', { warmth: 36, contrast: 18, saturation: 14, sepia: 16 }),
  mk('obsidian-cut', 'Obsidian Cut', 'Cinematic', { brightness: -10, contrast: 34, saturation: -42, vignette: 48 }),
  mk('indigo-thriller', 'Indigo Thriller', 'Cinematic', { contrast: 24, saturation: -20, hue: 14, warmth: -26, vignette: 36 }),
  mk('golden-cinema', 'Golden Cinema', 'Cinematic', { warmth: 28, contrast: 16, brightness: 4, vignette: 28 }),
  mk('neon-noir', 'Neon Noir', 'Cinematic', { contrast: 32, saturation: 36, hue: 22, vignette: 44 }),
  mk('studio-slate', 'Studio Slate', 'Cinematic', { contrast: 18, saturation: -38, brightness: -4, warmth: -14 }),

  // ==================== PORTRAIT (15) ====================
  mk('soft-skin', 'Soft Skin', 'Portrait', { brightness: 8, contrast: -8, saturation: 6, blur: 0.9, warmth: 8 }),
  mk('glow', 'Glow', 'Portrait', { brightness: 14, contrast: -6, saturation: 10, blur: 1.2, warmth: 10, special: 'glow' }),
  mk('warm-face', 'Warm Face', 'Portrait', { brightness: 6, warmth: 24, saturation: 8, contrast: 6 }),
  mk('beauty', 'Beauty', 'Portrait', { brightness: 10, contrast: 6, saturation: 8, blur: 0.6, warmth: 10, special: 'glow' }),
  mk('porcelain', 'Porcelain', 'Portrait', { brightness: 14, contrast: -4, saturation: -14, warmth: -6, blur: 0.5 }),
  mk('peach-velvet', 'Peach Velvet', 'Portrait', { brightness: 8, warmth: 18, saturation: 12, contrast: -6 }),
  mk('studio-key', 'Studio Key', 'Portrait', { brightness: 6, contrast: 16, saturation: -6, vignette: 20 }),
  mk('honey-skin', 'Honey Skin', 'Portrait', { warmth: 28, brightness: 6, saturation: 14, contrast: 8 }),
  mk('high-fashion', 'High Fashion', 'Portrait', { contrast: 24, saturation: -24, brightness: 4, vignette: 24 }),
  mk('rose-blush', 'Rose Blush', 'Portrait', { brightness: 8, hue: -8, saturation: 14, warmth: 8 }),
  mk('silky-matte', 'Silky Matte', 'Portrait', { contrast: -12, brightness: 8, saturation: -8, blur: 0.7 }),
  mk('charcoal-headshot', 'Charcoal Headshot', 'Portrait', { saturation: -88, contrast: 26, brightness: 2, vignette: 28 }),
  mk('sun-kissed', 'Sun Kissed', 'Portrait', { warmth: 26, brightness: 10, saturation: 18 }),
  mk('pearl-radiance', 'Pearl Radiance', 'Portrait', { brightness: 14, contrast: 6, saturation: -4, blur: 0.5 }),
  mk('editorial-tone', 'Editorial Tone', 'Portrait', { contrast: 18, saturation: -18, warmth: 10, grain: 10 }),

  // ==================== WEDDING (15) ====================
  mk('royal-gold', 'Royal Gold', 'Wedding', { warmth: 32, contrast: 14, saturation: 16, sepia: 14, vignette: 20 }),
  mk('haldi-glow', 'Haldi Glow', 'Wedding', { warmth: 42, brightness: 10, saturation: 28, hue: 6, special: 'glow' }),
  mk('pastel-dream', 'Pastel Dream', 'Wedding', { brightness: 16, contrast: -16, saturation: -14, warmth: 10, blur: 0.5 }),
  mk('dreamy', 'Dreamy', 'Wedding', { brightness: 14, contrast: -12, saturation: 6, blur: 1.4, special: 'glow' }),
  mk('champagne-toast', 'Champagne', 'Wedding', { brightness: 10, warmth: 20, sepia: 16, contrast: 4 }),
  mk('ivory-veil', 'Ivory Veil', 'Wedding', { brightness: 18, contrast: -10, saturation: -22, warmth: 8 }),
  mk('mehndi-rich', 'Mehndi Rich', 'Wedding', { saturation: 28, contrast: 18, warmth: 12 }),
  mk('sindoor-crimson', 'Sindoor Red', 'Wedding', { saturation: 24, contrast: 16, warmth: 18, hue: -6 }),
  mk('sangeet-lights', 'Sangeet Lights', 'Wedding', { contrast: 18, saturation: 26, brightness: 6, special: 'glow' }),
  mk('blush-romance', 'Blush Romance', 'Wedding', { brightness: 12, contrast: -8, warmth: 14, hue: -6 }),
  mk('timeless-vows', 'Timeless Vows', 'Wedding', { saturation: -92, contrast: 16, brightness: 8, vignette: 18 }),
  mk('palace-warmth', 'Palace Warmth', 'Wedding', { warmth: 28, sepia: 20, contrast: 12, vignette: 24 }),
  mk('silk-mandap', 'Silk Mandap', 'Wedding', { saturation: 22, brightness: 8, warmth: 22 }),
  mk('fairytale-mist', 'Fairytale Mist', 'Wedding', { brightness: 16, contrast: -14, blur: 1.0, warmth: 10 }),
  mk('pearl-bridal', 'Pearl Bridal', 'Wedding', { brightness: 14, contrast: 4, saturation: -10, warmth: 6 }),

  // ==================== TRAVEL & NATURE (15) ====================
  mk('golden-hour', 'Golden Hour', 'Travel & Nature', { warmth: 38, brightness: 8, saturation: 22, contrast: 10, vignette: 16 }),
  mk('ocean-blue', 'Ocean Blue', 'Travel & Nature', { warmth: -30, saturation: 24, contrast: 14, hue: 8 }),
  mk('forest-green', 'Forest Green', 'Travel & Nature', { hue: 14, saturation: 22, contrast: 14, brightness: -4, vignette: 18 }),
  mk('sunset', 'Sunset', 'Travel & Nature', { warmth: 40, saturation: 30, hue: -8, contrast: 14 }),
  mk('alpine-crisp', 'Alpine Crisp', 'Travel & Nature', { contrast: 22, warmth: -16, brightness: 6, saturation: 12 }),
  mk('tropical-teal', 'Tropical Teal', 'Travel & Nature', { hue: 18, saturation: 28, brightness: 6, contrast: 10 }),
  mk('autumn-maple', 'Autumn Maple', 'Travel & Nature', { warmth: 32, hue: -12, saturation: 26, contrast: 14 }),
  mk('misty-valley', 'Misty Valley', 'Travel & Nature', { brightness: 10, contrast: -14, saturation: -20, warmth: -10 }),
  mk('canyon-dust', 'Canyon Dust', 'Travel & Nature', { warmth: 30, sepia: 22, contrast: 16, saturation: 10 }),
  mk('emerald-lake', 'Emerald Lake', 'Travel & Nature', { hue: 22, saturation: 24, contrast: 16 }),
  mk('arctic-frost', 'Arctic Frost', 'Travel & Nature', { warmth: -36, brightness: 12, contrast: 12, saturation: -14 }),
  mk('sahara-dune', 'Sahara Dune', 'Travel & Nature', { warmth: 36, brightness: 6, contrast: 14, sepia: 18 }),
  mk('monsoon-lush', 'Monsoon Lush', 'Travel & Nature', { saturation: 30, contrast: 18, brightness: -4 }),
  mk('coastal-breeze', 'Coastal Breeze', 'Travel & Nature', { brightness: 10, warmth: -12, saturation: 16 }),
  mk('starlight-camp', 'Starlight Camp', 'Travel & Nature', { brightness: -10, contrast: 24, warmth: -22, saturation: 14, vignette: 35 }),

  // ==================== SOCIAL MEDIA (15) ====================
  mk('insta-pop', 'Insta Pop', 'Social Media', { contrast: 22, saturation: 32, brightness: 8 }),
  mk('aesthetic', 'Aesthetic', 'Social Media', { brightness: 6, contrast: -8, saturation: -16, warmth: 14, grain: 14, vignette: 18 }),
  mk('clean-white', 'Clean White', 'Social Media', { brightness: 18, contrast: 8, saturation: -18, warmth: -8 }),
  mk('vibrant', 'Vibrant', 'Social Media', { saturation: 42, contrast: 16, brightness: 6 }),
  mk('lofi-feed', 'Lo-Fi Feed', 'Social Media', { contrast: -12, saturation: -18, grain: 24, sepia: 14 }),
  mk('lavender-haze', 'Lavender Haze', 'Social Media', { hue: 28, brightness: 8, saturation: 14, contrast: -4 }),
  mk('mocha-latte', 'Mocha Latte', 'Social Media', { sepia: 28, warmth: 20, contrast: 8, saturation: -14 }),
  mk('coral-crush', 'Coral Crush', 'Social Media', { warmth: 18, hue: -10, saturation: 26, brightness: 8 }),
  mk('minimal-grid', 'Minimal Grid', 'Social Media', { saturation: -34, brightness: 12, contrast: 10 }),
  mk('retro-story', 'Retro Story', 'Social Media', { sepia: 22, grain: 26, contrast: 10, vignette: 24 }),
  mk('spark-reel', 'Spark Reel', 'Social Media', { contrast: 24, saturation: 28, warmth: 12, brightness: 4 }),
  mk('urban-chic', 'Urban Chic', 'Social Media', { saturation: -26, contrast: 20, warmth: -10 }),
  mk('candy-gloss', 'Candy Gloss', 'Social Media', { brightness: 12, saturation: 34, hue: -6 }),
  mk('espresso-dark', 'Espresso Dark', 'Social Media', { brightness: -12, contrast: 22, sepia: 20, vignette: 34 }),
  mk('tokyo-pastel', 'Tokyo Pastel', 'Social Media', { brightness: 14, saturation: 12, hue: 16, contrast: -10 }),

  // ==================== FOOD & PRODUCT (10) ====================
  mk('fresh-food', 'Fresh Food', 'Food & Product', { saturation: 28, contrast: 16, brightness: 8, warmth: 14 }),
  mk('bright-product', 'Bright Product', 'Food & Product', { brightness: 18, contrast: 16, saturation: 8 }),
  mk('clean-catalog', 'Clean Catalog', 'Food & Product', { brightness: 16, contrast: 12, saturation: -8, warmth: -6 }),
  mk('crispy-plate', 'Crispy Plate', 'Food & Product', { contrast: 24, saturation: 20, warmth: 12 }),
  mk('warm-bakery', 'Warm Bakery', 'Food & Product', { warmth: 32, brightness: 8, saturation: 18, contrast: 10 }),
  mk('citrus-zing', 'Citrus Zing', 'Food & Product', { saturation: 34, brightness: 10, warmth: 16 }),
  mk('luxury-watch', 'Luxury Watch', 'Food & Product', { contrast: 30, saturation: -18, brightness: -4, vignette: 26 }),
  mk('marble-flatlay', 'Marble Flatlay', 'Food & Product', { brightness: 14, contrast: 6, saturation: -12, warmth: -8 }),
  mk('gourmet-mood', 'Gourmet Mood', 'Food & Product', { brightness: -8, contrast: 24, saturation: 16, vignette: 34 }),
  mk('ecommerce-pro', 'E-Commerce Pro', 'Food & Product', { brightness: 14, contrast: 14, saturation: 6, warmth: -2 }),

  // ==================== FUN & ARTISTIC (10) ====================
  mk('neon', 'Neon', 'Fun & Artistic', { contrast: 38, saturation: 60, hue: 40, special: 'neon', vignette: 24 }),
  mk('glitch', 'Glitch', 'Fun & Artistic', { contrast: 22, saturation: 24, special: 'glitch' }),
  mk('pencil-sketch', 'Pencil Sketch', 'Fun & Artistic', { saturation: -100, contrast: 30, brightness: 12, special: 'sketch' }),
  mk('cartoon', 'Cartoon', 'Fun & Artistic', { saturation: 42, contrast: 28, special: 'cartoon' }),
  mk('cyber-duotone', 'Gold & Violet', 'Fun & Artistic', { contrast: 24, special: 'duotoneGoldPurple' }),
  mk('thermal-pop', 'Thermal Pop', 'Fun & Artistic', { contrast: 30, saturation: 70, hue: 125 }),
  mk('pixel-prism', 'Pixel Prism', 'Fun & Artistic', { contrast: 20, saturation: 36, special: 'glitch', hue: -25 }),
  mk('ink-wash', 'Ink Wash', 'Fun & Artistic', { saturation: -100, contrast: 45, special: 'sketch', vignette: 30 }),
  mk('vaporwave', 'Vaporwave', 'Fun & Artistic', { hue: -48, saturation: 46, contrast: 16, brightness: 6 }),
  mk('solar-flare', 'Solar Flare', 'Fun & Artistic', { warmth: 48, contrast: 28, saturation: 40, special: 'glow' })
];

export function getFilterById(id) {
  return FILTERS.find(f => f.id === id) || null;
}

/**
 * Applies sharpness convolution (3x3 unsharp mask) on ImageData in-place
 */
export function applySharpen(imageData, amount) {
  if (amount <= 0) return;
  const { width, height, data } = imageData;
  const copy = new Uint8ClampedArray(data);
  const strength = (amount / 100) * 1.4;

  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = (row + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = copy[idx + c];
        const blur = (
          copy[idx - 4 + c] +
          copy[idx + 4 + c] +
          copy[idx - width * 4 + c] +
          copy[idx + width * 4 + c]
        ) * 0.25;
        const val = center + (center - blur) * strength;
        data[idx + c] = val < 0 ? 0 : val > 255 ? 255 : val;
      }
    }
  }
}

/**
 * Fast box-blur helper for Glow / Sketch / Cartoon
 */
function quickBoxBlur(srcData, width, height, radius = 1) {
  const out = new Uint8ClampedArray(srcData.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, count = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= width) continue;
          const i = (ny * width + nx) * 4;
          r += srcData[i];
          g += srcData[i + 1];
          b += srcData[i + 2];
          count++;
        }
      }
      const idx = (y * width + x) * 4;
      out[idx] = r / count;
      out[idx + 1] = g / count;
      out[idx + 2] = b / count;
      out[idx + 3] = srcData[idx + 3];
    }
  }
  return out;
}

/**
 * Applies combined manual adjustments + selected filter (with intensity 0..100) to a canvas context.
 */
export function applyAdjustmentsAndFilter(canvas, adjustments, activeFilter) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { width, height } = canvas;
  if (!width || !height) return;

  const filterCfg = activeFilter && activeFilter.id !== 'none' ? getFilterById(activeFilter.id) : null;
  const t = filterCfg ? Math.max(0, Math.min(1, (activeFilter.intensity ?? 100) / 100)) : 0;

  const bright = (adjustments?.brightness || 0) + (filterCfg ? filterCfg.brightness * t : 0);
  const contrast = (adjustments?.contrast || 0) + (filterCfg ? filterCfg.contrast * t : 0);
  const sat = (adjustments?.saturation || 0) + (filterCfg ? filterCfg.saturation * t : 0);
  const warmth = (adjustments?.warmth || 0) + (filterCfg ? (filterCfg.warmth || 0) * t : 0);
  const hue = filterCfg ? filterCfg.hue * t : 0;
  const sepia = filterCfg ? (filterCfg.sepia / 100) * t : 0;
  const blur = filterCfg ? filterCfg.blur * t : 0;
  const vignette = filterCfg ? (filterCfg.vignette / 100) * t : 0;
  const grain = filterCfg ? filterCfg.grain * t : 0;

  // Step 1: Hardware-accelerated CSS filter pass via offscreen draw when applicable
  const bPct = Math.max(10, 100 + bright * 0.75);
  const cPct = Math.max(10, 100 + contrast * 0.85);
  const sPct = Math.max(0, 100 + sat);
  const filterParts = [
    `brightness(${bPct.toFixed(1)}%)`,
    `contrast(${cPct.toFixed(1)}%)`,
    `saturate(${sPct.toFixed(1)}%)`
  ];
  if (Math.abs(hue) > 0.5) filterParts.push(`hue-rotate(${hue.toFixed(1)}deg)`);
  if (sepia > 0.01) filterParts.push(`sepia(${(sepia * 100).toFixed(1)}%)`);
  if (blur > 0.1) filterParts.push(`blur(${blur.toFixed(2)}px)`);

  const tmp = document.createElement('canvas');
  tmp.width = width;
  tmp.height = height;
  const tctx = tmp.getContext('2d');
  tctx.filter = filterParts.join(' ');
  tctx.drawImage(canvas, 0, 0);
  tctx.filter = 'none';

  // Glow blend if special === 'glow'
  if (filterCfg?.special === 'glow' && t > 0) {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(tmp, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.28 * t;
    ctx.filter = 'blur(8px)';
    ctx.drawImage(tmp, 0, 0);
    ctx.restore();
  } else {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(tmp, 0, 0);
  }

  // Step 2: Per-pixel operations (warmth, sharpness, grain, special artistic effects)
  const needsPixelPass =
    Math.abs(warmth) > 0.5 ||
    (adjustments?.sharpness || 0) > 0.5 ||
    grain > 0.5 ||
    (filterCfg && filterCfg.special && filterCfg.special !== 'glow' && filterCfg.special !== 'polaroid' && t > 0);

  if (needsPixelPass) {
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    if (adjustments?.sharpness > 0) {
      applySharpen(imgData, adjustments.sharpness);
    }

    const special = filterCfg && t > 0 ? filterCfg.special : null;

    if (special === 'sketch') {
      const orig = new Uint8ClampedArray(data);
      const blurred = quickBoxBlur(orig, width, height, 1);
      for (let i = 0; i < data.length; i += 4) {
        const g1 = 0.299 * orig[i] + 0.587 * orig[i + 1] + 0.114 * orig[i + 2];
        const g2 = 0.299 * blurred[i] + 0.587 * blurred[i + 1] + 0.114 * blurred[i + 2];
        const edge = Math.min(255, Math.max(0, 255 - Math.abs(g1 - g2) * 5.5));
        data[i] = data[i] * (1 - t) + edge * t;
        data[i + 1] = data[i + 1] * (1 - t) + edge * t;
        data[i + 2] = data[i + 2] * (1 - t) + edge * t;
      }
    } else if (special === 'cartoon') {
      const orig = new Uint8ClampedArray(data);
      const levels = 5;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          const qr = Math.round((orig[i] / 255) * levels) * (255 / levels);
          const qg = Math.round((orig[i + 1] / 255) * levels) * (255 / levels);
          const qb = Math.round((orig[i + 2] / 255) * levels) * (255 / levels);
          let edge = 0;
          if (x < width - 1 && y < height - 1) {
            const ir = i + 4;
            const id = i + width * 4;
            edge = (Math.abs(orig[i] - orig[ir]) + Math.abs(orig[i] - orig[id])) > 44 ? 1 : 0;
          }
          const nr = edge ? 20 : qr;
          const ng = edge ? 16 : qg;
          const nb = edge ? 26 : qb;
          data[i] = orig[i] * (1 - t) + nr * t;
          data[i + 1] = orig[i + 1] * (1 - t) + ng * t;
          data[i + 2] = orig[i + 2] * (1 - t) + nb * t;
        }
      }
    } else if (special === 'glitch') {
      const orig = new Uint8ClampedArray(data);
      const shift = Math.max(2, Math.round(width * 0.014 * t));
      for (let y = 0; y < height; y++) {
        const band = ((y >> 4) % 5 === 0) ? shift * 2 : shift;
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          const rx = Math.min(width - 1, x + band);
          const bx = Math.max(0, x - band);
          const ri = (y * width + rx) * 4;
          const bi = (y * width + bx) * 4;
          data[i] = orig[ri];
          data[i + 2] = orig[bi + 2];
        }
      }
    } else if (special === 'neon') {
      const orig = new Uint8ClampedArray(data);
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const i = (y * width + x) * 4;
          const dx = Math.abs(orig[i + 4] - orig[i - 4]);
          const dy = Math.abs(orig[i + width * 4 + 1] - orig[i - width * 4 + 1]);
          const e = Math.min(255, (dx + dy) * 2.2);
          data[i] = Math.min(255, orig[i] * (1 - 0.5 * t) + e * 1.15 * t);
          data[i + 1] = Math.min(255, orig[i + 1] * (1 - 0.5 * t) + e * 0.35 * t);
          data[i + 2] = Math.min(255, orig[i + 2] * (1 - 0.4 * t) + e * 1.45 * t);
        }
      }
    }

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      if (Math.abs(warmth) > 0.5) {
        const w = warmth * 0.55;
        r += w;
        g += w * 0.15;
        b -= w * 0.65;
      }

      if (special === 'tealOrange' && t > 0) {
        const lum = (r + g + b) / 765;
        if (lum < 0.48) {
          r -= 16 * t;
          g += 8 * t;
          b += 24 * t;
        } else {
          r += 24 * t;
          g += 8 * t;
          b -= 20 * t;
        }
      } else if (special === 'violetSplit' && t > 0) {
        const lum = (r + g + b) / 765;
        if (lum < 0.5) {
          r += 18 * t;
          b += 30 * t;
        } else {
          r += 20 * t;
          g -= 8 * t;
          b += 14 * t;
        }
      } else if (special === 'duotoneGoldPurple' && t > 0) {
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const dr = 74 + lum * (249 - 74);
        const dg = 14 + lum * (210 - 14);
        const db = 78 + lum * (95 - 78);
        r = r * (1 - t) + dr * t;
        g = g * (1 - t) + dg * t;
        b = b * (1 - t) + db * t;
      }

      if (grain > 0.5) {
        const n = (Math.random() - 0.5) * grain * 1.6;
        r += n;
        g += n;
        b += n;
      }

      data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }

    ctx.putImageData(imgData, 0, 0);
  }

  // Step 3: Vignette / Polaroid inner frame
  if (vignette > 0.01) {
    const cx = width / 2;
    const cy = height / 2;
    const outerR = Math.hypot(cx, cy);
    const vg = ctx.createRadialGradient(cx, cy, outerR * 0.35, cx, cy, outerR);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(4,2,8,${Math.min(0.85, vignette).toFixed(2)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
  }

  if (filterCfg?.special === 'polaroid' && t > 0) {
    const border = Math.max(4, Math.round(Math.min(width, height) * 0.04));
    ctx.save();
    ctx.globalAlpha = t;
    ctx.strokeStyle = '#f5f1e6';
    ctx.lineWidth = border * 2;
    ctx.strokeRect(0, 0, width, height);
    ctx.fillStyle = '#f5f1e6';
    ctx.fillRect(0, height - border * 2.4, width, border * 2.4);
    ctx.restore();
  }
}
