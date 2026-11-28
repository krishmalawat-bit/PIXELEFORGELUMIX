/**
 * PixelForge Landing Page (#/home)
 * 11 sections:
 *  1. Full-screen 3D Tubes Hero (ThreeJS TubesCursor, click-to-randomize, mobile/reduced-motion gradient fallback)
 *  2. Features
 *  3. How It Works (3 steps + scroll-drawn SVG line)
 *  4. All Tools Grid (Collage Maker card -> #/collage)
 *  5. Use Cases (Passport, Product, Wedding, Social)
 *  6. Interactive Before / After Showcase Slider (procedural canvas)
 *  7. Collage Showcase
 *  8. Privacy Section
 *  9. FAQ Accordion
 * 10. Final CTA
 * 11. Rich Footer
 */
import { CONFIG } from '../config.js';
import { generateSampleCanvas } from '../store.js';
import { applyAdjustmentsAndFilter } from '../filters.js';
import { applyProAdjustmentsAndGrading, applyCinematicFx, CINEMA_LUTS, createDefaultGrading } from '../grading.js';
import { initLandingCursor, destroyLandingCursor } from '../cursor.js';
import { initInteractiveCards } from '../cards.js';
import { initMagneticButtons, initLandingEffects } from '../effects.js';

let cleanupLocal = [];

function randomHexPalette() {
  const pool = ['#D4AF37', '#F9E2AF', '#C0C0C0', '#4A0E4E', '#7000FF', '#FF00A8', '#00E5FF', '#FFB800'];
  const pick = () => pool[Math.floor(Math.random() * pool.length)];
  return [pick(), pick(), pick()];
}

function randomLightsPalette() {
  const pool = ['#D4AF37', '#FFFFFF', '#FF00A8', '#7000FF', '#F9E2AF', '#00D4FF'];
  const pick = () => pool[Math.floor(Math.random() * pool.length)];
  return [pick(), pick(), pick(), pick()];
}

export async function mount(root, { onCleanup, openOptions }) {
  cleanupLocal = [];

  root.innerHTML = `
    <div class="pf-landing">
      <!-- 1. FULL-SCREEN 3D HERO -->
      <section id="pf-hero-section" style="position:relative;min-height:100vh;display:grid;place-items:center;padding:110px clamp(20px,5vw,72px) 90px;overflow:hidden;">
        <canvas id="pf-hero-canvas" style="position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;"></canvas>
        <div id="pf-hero-fallback" style="position:absolute;inset:0;z-index:0;pointer-events:none;background:radial-gradient(circle at 25% 30%, color-mix(in srgb, var(--gold) 24%, transparent), transparent 55%), radial-gradient(circle at 75% 60%, color-mix(in srgb, var(--violet) 30%, transparent), transparent 60%);"></div>
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, transparent 58%, var(--surface-0) 100%);pointer-events:none;z-index:1;"></div>

        <div style="position:relative;z-index:2;max-width:940px;text-align:center;">
          <div class="reveal-y" style="overflow:hidden;margin-bottom:14px;">
            <span class="reveal-y-inner" style="display:inline-flex;align-items:center;gap:8px;padding:7px 16px;border-radius:999px;background:var(--surface-glass);border:1px solid var(--border-gold);font-size:0.78rem;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:var(--soft-gold);">
              <iconify-icon icon="solar:shield-check-bold-duotone"></iconify-icon> Zero Uploads • 100% Browser Studio
            </span>
          </div>

          <h1 class="heading-display" style="font-size:clamp(2.2rem,6vw,4.7rem);margin:0 0 18px;">
            <span class="reveal-y" style="display:block;overflow:hidden;"><span class="reveal-y-inner" style="display:block;">Craft Luminous</span></span>
            <span class="reveal-y" style="display:block;overflow:hidden;"><span class="reveal-y-inner accent-italic gradient-text" style="display:block;text-transform:none;letter-spacing:0.02em;">Visual Stories</span></span>
          </h1>

          <div class="reveal-y" style="overflow:hidden;margin-bottom:30px;">
            <p class="reveal-y-inner" style="margin:0 auto;max-width:660px;font-size:clamp(0.98rem,1.5vw,1.18rem);color:var(--text-secondary);line-height:1.65;">
              17 pro tone &amp; color adjustments, max-level 3-Way Color Wheels, RGB Tone Curves &amp; HSL Mixer, cinematic film FX, 110+ live filters, browser AI, 16-layout collage maker, and exact-KB compression — running privately on your device.
            </p>
          </div>

          <div class="reveal-y" style="overflow:hidden;">
            <div class="reveal-y-inner" style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;">
              <a href="#/editor" class="pf-btn pf-btn-primary magnetic-btn" data-cursor-label="Start" style="padding:14px 26px;font-size:0.93rem;">
                <iconify-icon icon="solar:tuning-2-bold-duotone"></iconify-icon> Pro Studio Editor
              </a>
              <a href="#/grading" class="pf-btn pf-btn-gold magnetic-btn" data-cursor-label="Grade" style="padding:14px 24px;font-size:0.93rem;">
                <iconify-icon icon="solar:stars-minimalistic-bold-duotone"></iconify-icon> Color Grading Lab
              </a>
              <a href="#/collage" class="pf-btn magnetic-btn" data-cursor-label="Start" style="padding:14px 24px;font-size:0.93rem;">
                <iconify-icon icon="solar:gallery-wide-bold-duotone"></iconify-icon> Collage Maker
              </a>
              <button id="home-open-options" class="pf-btn magnetic-btn" type="button" data-cursor-label="Options" style="padding:14px 22px;font-size:0.93rem;">
                <iconify-icon icon="solar:settings-bold-duotone"></iconify-icon> All Options
              </button>
            </div>
          </div>

          <div style="margin-top:26px;font-size:0.75rem;color:var(--text-muted);letter-spacing:0.08em;text-transform:uppercase;">
            Click hero backdrop to shift 3D light spectrum
          </div>
        </div>
      </section>

      <!-- 2. FEATURES -->
      <section class="section-blend" style="max-width:1280px;margin:0 auto;">
        <div style="text-align:center;margin-bottom:42px;">
          <span class="accent-italic gold-text" style="font-size:1.15rem;">Engineered for speed &amp; discretion</span>
          <h2 class="heading-display" style="font-size:clamp(1.5rem,3vw,2.3rem);margin:8px 0 0;">Studio Power. Zero Cloud.</h2>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;">
          ${[
            ['solar:shield-keyhole-bold-duotone', '100% On-Device Privacy', 'Your photos never leave your browser. Every pixel runs on Canvas 2D, WebGL & local AI engines.'],
            ['solar:pallete-2-bold-duotone', '110+ Curated Presets', 'Live thumbnails generated directly on your own photo across Classic, Cinematic, Wedding, and Social packs.'],
            ['solar:magic-stick-3-bold-duotone', 'Browser AI & Fallbacks', 'Background removal, face retouch, histogram auto-enhance, and Lanczos 4x upscaling with graceful local fallbacks.'],
            ['solar:minimize-square-3-bold-duotone', 'Target-KB Compression', 'Binary-search quality auto-tuning hits exact size goals like under 50 KB for portals and passports.'],
            ['solar:layers-bold-duotone', 'Non-Destructive History', '30-step Undo/Redo stack (Ctrl+Z / Ctrl+Shift+Z) across adjustments, filters, crops, and overlays.'],
            ['solar:gallery-wide-bold-duotone', '16-Layout Collage Engine', 'Separate multi-photo workspace with GSAP Flip transitions, cell pan/zoom, swap mode, and HD export.']
          ].map(([icon, title, desc]) => `
            <article class="glass-card tilt-card fade-up-card">
              <div class="mini-hero-icon" style="margin-bottom:16px;"><iconify-icon icon="${icon}"></iconify-icon></div>
              <h3 style="margin:0 0 8px;font-size:1.05rem;">${title}</h3>
              <p style="margin:0;color:var(--text-secondary);font-size:0.88rem;line-height:1.58;">${desc}</p>
            </article>
          `).join('')}
        </div>
      </section>

      <!-- 3. HOW IT WORKS (3 Steps + Scroll SVG Line) -->
      <section class="section-blend" style="max-width:1180px;margin:0 auto;">
        <div style="text-align:center;margin-bottom:36px;">
          <span class="accent-italic gold-text" style="font-size:1.15rem;">Effortless workflow</span>
          <h2 class="heading-display" style="font-size:clamp(1.5rem,3vw,2.3rem);margin:8px 0 0;">Three Steps to Perfection</h2>
        </div>
        <div style="position:relative;">
          <svg viewBox="0 0 900 40" preserveAspectRatio="none" style="width:100%;height:34px;margin-bottom:14px;display:block;" aria-hidden="true">
            <defs>
              <linearGradient id="pfLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#D4AF37" />
                <stop offset="50%" stop-color="#FF00A8" />
                <stop offset="100%" stop-color="#7000FF" />
              </linearGradient>
            </defs>
            <path id="how-step-line" d="M 30 20 Q 250 4 450 20 T 870 20" fill="none" stroke="url(#pfLineGrad)" stroke-width="3" stroke-linecap="round" />
          </svg>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;">
            ${[
              ['01', 'Drop or Paste', 'Drag any JPG, PNG, or WebP file, paste from clipboard (Ctrl+V), or test instantly on built-in studio samples.'],
              ['02', 'Refine & Transform', 'Dial brightness, warmth, sharpness, apply 110+ filters, run AI retouch or background removal, and add typography.'],
              ['03', 'Export Exact Size', 'Save crisp full-res JPG, PNG, WebP (Ctrl+S), or binary-search compress under 50 KB in seconds.']
            ].map(([num, title, desc]) => `
              <div class="glass-card fade-up-card">
                <div class="gradient-text" style="font-family:var(--font-heading);font-size:2rem;font-weight:800;margin-bottom:8px;">${num}</div>
                <h3 style="margin:0 0 8px;">${title}</h3>
                <p style="margin:0;color:var(--text-secondary);font-size:0.88rem;line-height:1.55;">${desc}</p>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <!-- 4. ALL TOOLS GRID -->
      <section class="section-blend" style="max-width:1280px;margin:0 auto;">
        <div style="text-align:center;margin-bottom:38px;">
          <span class="accent-italic gold-text" style="font-size:1.15rem;">Modular workspaces</span>
          <h2 class="heading-display" style="font-size:clamp(1.5rem,3vw,2.3rem);margin:8px 0 0;">All Creative Tools</h2>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;">
          ${CONFIG.routes.filter(r => r.path !== '/home').map(r => `
            <a href="#${r.path}" class="glass-card tilt-card fade-up-card" data-cursor-label="Start" style="display:flex;flex-direction:column;justify-content:space-between;gap:16px;">
              <div>
                <div class="mini-hero-icon" style="margin-bottom:14px;"><iconify-icon icon="${r.icon}"></iconify-icon></div>
                <h3 style="margin:0 0 6px;font-size:1.1rem;">${r.path === '/collage' ? 'Collage Maker' : r.label}</h3>
                <p style="margin:0;color:var(--text-secondary);font-size:0.86rem;">${r.desc}</p>
              </div>
              <span style="font-size:0.82rem;font-weight:700;color:var(--soft-gold);">Launch Workspace →</span>
            </a>
          `).join('')}
        </div>
      </section>

      <!-- 5. USE CASES -->
      <section class="section-blend" style="max-width:1280px;margin:0 auto;">
        <div style="text-align:center;margin-bottom:36px;">
          <span class="accent-italic gold-text" style="font-size:1.15rem;">Built for real workflows</span>
          <h2 class="heading-display" style="font-size:clamp(1.5rem,3vw,2.3rem);margin:8px 0 0;">From Passports to Weddings</h2>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px;">
          ${[
            ['Passport & Portal IDs', 'Crop to exact Passport aspect ratio, swap to pure white background in AI Studio, and compress under 50 KB.', '#/resize'],
            ['Product Catalogs', 'Apply Clean Catalog / Bright Product filters, remove cluttered backgrounds, and stamp crisp brand watermarks.', '#/ai'],
            ['Wedding & Haldi', 'Grade portraits with Royal Gold, Haldi Glow, and Soft Skin filters, then assemble 9-photo memory collages.', '#/filters'],
            ['Social Media & Reels', 'Frame 4:5 or 16:9 exports with Insta Pop, Neon, Glitch, bold typography, and emoji stickers.', '#/text']
          ].map(([title, desc, href]) => `
            <a href="${href}" class="glass-card fade-up-card" data-cursor-label="View">
              <h3 style="margin:0 0 8px;color:var(--soft-gold);">${title}</h3>
              <p style="margin:0;color:var(--text-secondary);font-size:0.86rem;line-height:1.58;">${desc}</p>
            </a>
          `).join('')}
        </div>
      </section>

      <!-- 6. BEFORE / AFTER SHOWCASE SLIDER -->
      <section class="section-blend" style="max-width:1100px;margin:0 auto;">
        <div style="text-align:center;margin-bottom:32px;">
          <span class="accent-italic gold-text" style="font-size:1.15rem;">See the difference</span>
          <h2 class="heading-display" style="font-size:clamp(1.5rem,3vw,2.3rem);margin:8px 0 0;">Live Color Grading Showcase</h2>
        </div>
        <div class="glass-card fade-up-card" style="display:grid;place-items:center;padding:24px;">
          <div class="compare-wrap" id="home-compare-wrap" style="max-width:740px;width:100%;">
            <canvas id="home-ba-after" style="width:100%;height:auto;display:block;"></canvas>
            <div class="compare-after-layer" id="home-ba-layer" style="width:50%;">
              <canvas id="home-ba-before" style="height:100%;width:auto;max-width:none;display:block;"></canvas>
            </div>
            <div class="compare-divider-line" id="home-ba-line" style="left:50%;"></div>
            <div class="compare-handle" id="home-ba-handle" style="left:50%;">
              <iconify-icon icon="solar:double-alt-arrow-right-bold"></iconify-icon>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;width:100%;max-width:740px;margin-top:12px;font-size:0.8rem;color:var(--text-secondary);">
            <span>← Original Raw Canvas</span>
            <span>Blade Amber LUT + Halation + 2.39:1 Scope →</span>
          </div>
        </div>
      </section>

      <!-- 7. COLLAGE SHOWCASE -->
      <section class="section-blend" style="max-width:1180px;margin:0 auto;">
        <div class="glass-card fade-up-card" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:28px;align-items:center;">
          <div>
            <span class="accent-italic gold-text" style="font-size:1.1rem;">Multi-Photo Storytelling</span>
            <h2 class="heading-display" style="font-size:clamp(1.4rem,2.6vw,2rem);margin:8px 0 12px;">Interactive Collage Maker</h2>
            <p style="color:var(--text-secondary);line-height:1.62;font-size:0.92rem;margin-bottom:20px;">
              Combine 2 to 9 photos across 16 animated layouts including 2×2, 3×3, Mosaic, Film Strip, Bento, and Heart. Pan, zoom, swap cells, customize borders &amp; gradients, and export in 1800px HD.
            </p>
            <a href="#/collage" class="pf-btn pf-btn-primary magnetic-btn" data-cursor-label="Start">
              <iconify-icon icon="solar:gallery-wide-bold-duotone"></iconify-icon> Create a Collage
            </a>
          </div>
          <div id="home-collage-preview" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px;border-radius:18px;background:linear-gradient(135deg,#1a0a24,#4a0e4e);">
            <canvas class="home-col-thumb" data-kind="portrait" width="220" height="160" style="width:100%;border-radius:12px;"></canvas>
            <canvas class="home-col-thumb" data-kind="sunset" width="220" height="160" style="width:100%;border-radius:12px;"></canvas>
            <canvas class="home-col-thumb" data-kind="product" width="220" height="160" style="width:100%;border-radius:12px;"></canvas>
            <canvas class="home-col-thumb" data-kind="food" width="220" height="160" style="width:100%;border-radius:12px;"></canvas>
          </div>
        </div>
      </section>

      <!-- 8. PRIVACY SECTION -->
      <section class="section-blend" style="max-width:1060px;margin:0 auto;">
        <div class="glass-card fade-up-card" style="text-align:center;padding:40px 26px;background:linear-gradient(145deg,color-mix(in srgb,var(--purple) 26%,var(--surface-glass)),color-mix(in srgb,var(--gold) 10%,var(--surface-glass)));">
          <iconify-icon icon="solar:lock-password-bold-duotone" style="font-size:2.8rem;color:var(--gold);margin-bottom:10px;"></iconify-icon>
          <h2 class="heading-display" style="font-size:clamp(1.3rem,2.6vw,1.9rem);margin:0 0 10px;">Your Pixels Never Leave Your Device</h2>
          <p style="max-width:680px;margin:0 auto;color:var(--text-secondary);line-height:1.65;">
            No servers, no sign-ups, no API keys, and zero cloud tracking. PixelForge processes everything locally in browser memory using HTML5 Canvas, WebGL shaders, and client-side AI fallbacks.
          </p>
        </div>
      </section>

      <!-- 9. FAQ ACCORDION -->
      <section class="section-blend" style="max-width:920px;margin:0 auto;">
        <div style="text-align:center;margin-bottom:32px;">
          <span class="accent-italic gold-text" style="font-size:1.15rem;">Questions answered</span>
          <h2 class="heading-display" style="font-size:clamp(1.5rem,3vw,2.2rem);margin:8px 0 0;">Frequently Asked Questions</h2>
        </div>
        <div id="home-faq-list" style="display:flex;flex-direction:column;gap:12px;">
          ${[
            ['Are my photos ever uploaded to a server?', 'Never. All editing, filters, AI background removal, retouching, compression, and collages run 100% inside your browser. If an optional upscale server hook is ever enabled in config.js, a consent popup explicitly asks before sending anything.'],
            ['Do the AI tools work offline without API keys?', 'Yes. When neural weights cannot be fetched or run offline, PixelForge automatically uses deterministic local algorithms (edge-aware saliency cutout, histogram equalization, facial geometry retouching, and Lanczos-3 upscaling).'],
            ['How does the under-50 KB compressor work?', 'PixelForge runs a fast binary search over JPEG/WebP quality (and steps dimensions down smoothly only if needed) to deliver the sharpest possible image below your exact target KB limit.'],
            ['What keyboard shortcuts are supported?', 'Use Ctrl+Z to Undo, Ctrl+Shift+Z (or Ctrl+Y) to Redo, Ctrl+V to paste an image directly from clipboard, and Ctrl+S to open quick export.']
          ].map(([q, a], i) => `
            <div class="glass-card faq-item" style="padding:0;">
              <button class="faq-trigger" type="button" aria-expanded="${i === 0 ? 'true' : 'false'}" style="width:100%;background:none;border:0;padding:18px 22px;display:flex;justify-content:space-between;align-items:center;text-align:left;cursor:pointer;font-weight:700;font-size:0.95rem;">
                <span>${q}</span>
                <iconify-icon icon="solar:alt-arrow-down-bold" style="transition:transform 0.25s ease;color:var(--gold);transform:${i === 0 ? 'rotate(180deg)' : 'rotate(0deg)'};"></iconify-icon>
              </button>
              <div class="faq-body" style="padding:${i === 0 ? '0 22px 18px' : '0 22px'};max-height:${i === 0 ? '240px' : '0px'};overflow:hidden;transition:max-height 0.3s ease,padding 0.3s ease;color:var(--text-secondary);font-size:0.88rem;line-height:1.6;">
                ${a}
              </div>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- 10. FINAL CTA -->
      <section class="section-blend" style="max-width:1100px;margin:0 auto;text-align:center;">
        <h2 class="heading-display" style="font-size:clamp(1.6rem,3.6vw,2.8rem);margin:0 0 14px;">Ready to Forge Your Next Shot?</h2>
        <p style="color:var(--text-secondary);margin:0 auto 26px;max-width:560px;">Jump straight into the editor, explore 110+ presets, or build a 9-photo HD collage in seconds.</p>
        <div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;">
          <a href="#/editor" class="pf-btn pf-btn-primary magnetic-btn" data-cursor-label="Start" style="padding:14px 30px;">Launch Editor Now</a>
          <a href="#/filters" class="pf-btn magnetic-btn" data-cursor-label="View" style="padding:14px 26px;">Browse 110+ Filters</a>
        </div>
      </section>

      <!-- 11. FOOTER -->
      <footer class="section-blend" style="max-width:1280px;margin:0 auto;padding-bottom:84px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:26px;">
          <div>
            <div class="brand-mark" style="margin-bottom:10px;">
              <span class="brand-icon-wrap"><iconify-icon icon="solar:aperture-bold-duotone"></iconify-icon></span>
              <span data-brand-name>${CONFIG.BRAND_NAME}</span>
            </div>
            <p style="font-size:0.84rem;color:var(--text-secondary);line-height:1.55;">${CONFIG.BRAND_TAGLINE}</p>
          </div>
          <div>
            <h4 style="margin:0 0 10px;font-family:var(--font-heading);font-size:0.8rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--soft-gold);">Workspaces</h4>
            <div style="display:flex;flex-direction:column;gap:7px;font-size:0.84rem;color:var(--text-secondary);">
              ${CONFIG.routes.map(r => `<a href="#${r.path}">${r.label}</a>`).join('')}
            </div>
          </div>
          <div>
            <h4 style="margin:0 0 10px;font-family:var(--font-heading);font-size:0.8rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--soft-gold);">Shortcuts</h4>
            <div style="font-size:0.82rem;color:var(--text-secondary);line-height:1.8;">
              Ctrl+Z — Undo<br/>
              Ctrl+Shift+Z — Redo<br/>
              Ctrl+V — Paste Photo<br/>
              Ctrl+S — Quick Export
            </div>
          </div>
        </div>
        <hr class="soft-divider" style="margin:26px 0 14px;" />
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;font-size:0.78rem;color:var(--text-muted);">
          <span>© ${new Date().getFullYear()} ${CONFIG.BRAND_NAME}. 100% Client-Side Photo Studio.</span>
          <span>Zero API Keys • Zero Tracking</span>
        </div>
      </footer>
    </div>
  `;

  // 1. 3D Tubes Hero (non-blocking background import so hero renders instantaneously)
  let tubesApp = null;
  const heroSection = root.querySelector('#pf-hero-section');
  const heroCanvas = root.querySelector('#pf-hero-canvas');
  const heroFallback = root.querySelector('#pf-hero-fallback');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  if (!reducedMotion && !isMobile && heroCanvas) {
    Promise.race([
      import(CONFIG.cdn.tubesCursor),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Tubes timeout')), 4500))
    ]).then(mod => {
      if (!document.body.contains(heroCanvas)) return;
      const TubesCursor = mod.default || mod;
      if (typeof TubesCursor === 'function') {
        tubesApp = TubesCursor(heroCanvas, {
          tubes: {
            colors: ['#D4AF37', '#C0C0C0', '#4A0E4E'],
            lights: {
              intensity: 150,
              colors: ['#D4AF37', '#FFFFFF', '#FF00A8', '#7000FF']
            }
          }
        });
        heroFallback.style.opacity = '0.35';
      }
    }).catch(() => {
      // Keep gradient fallback silently
    });
  }

  const onHeroClick = e => {
    if (!tubesApp || !tubesApp.tubes) return;
    if (e.target.closest('a, button')) return;
    try {
      tubesApp.tubes.setColors(randomHexPalette());
      tubesApp.tubes.setLightsColors(randomLightsPalette());
    } catch {}
  };
  heroSection.addEventListener('click', onHeroClick);

  // 2. Render Before/After Showcase Canvases
  const baBefore = root.querySelector('#home-ba-before');
  const baAfter = root.querySelector('#home-ba-after');
  const baWrap = root.querySelector('#home-compare-wrap');
  const baLayer = root.querySelector('#home-ba-layer');
  const baLine = root.querySelector('#home-ba-line');
  const baHandle = root.querySelector('#home-ba-handle');

  const rawScene = generateSampleCanvas('sunset', 740, 440);
  const gradedScene = generateSampleCanvas('sunset', 740, 440);
  const demoLut = CINEMA_LUTS.find(l => l.id === 'blade-amber');
  const demoGrade = createDefaultGrading();
  if (demoLut?.patch) {
    demoGrade.wheels = JSON.parse(JSON.stringify(demoLut.patch.wheels));
    demoGrade.splitTone = JSON.parse(JSON.stringify(demoLut.patch.splitTone));
    demoGrade.curves = JSON.parse(JSON.stringify(demoLut.patch.curves));
  }
  applyProAdjustmentsAndGrading(gradedScene, { contrast: 14, vibrance: 24, clarity: 22, vignette: 24 }, demoGrade);
  applyCinematicFx(gradedScene, { halation: 35, bloom: 22, lightLeak: 'gold-amber', lightLeakOpacity: 32, anamorphic: '2.39:1' });
  applyAdjustmentsAndFilter(gradedScene, null, { id: 'golden-hour', intensity: 40 });

  const homeOptBtn = root.querySelector('#home-open-options');
  if (homeOptBtn && openOptions) {
    homeOptBtn.addEventListener('click', openOptions);
  }

  baBefore.width = rawScene.width;
  baBefore.height = rawScene.height;
  baBefore.getContext('2d').drawImage(rawScene, 0, 0);

  baAfter.width = gradedScene.width;
  baAfter.height = gradedScene.height;
  baAfter.getContext('2d').drawImage(gradedScene, 0, 0);

  const syncHomeBa = pct => {
    baLayer.style.width = `${pct}%`;
    baLine.style.left = `${pct}%`;
    baHandle.style.left = `${pct}%`;
    baBefore.style.width = `${baAfter.clientWidth}px`;
    baBefore.style.height = `${baAfter.clientHeight}px`;
  };
  requestAnimationFrame(() => syncHomeBa(50));

  let draggingBa = false;
  const moveBa = clientX => {
    const r = baWrap.getBoundingClientRect();
    if (!r.width) return;
    syncHomeBa(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)));
  };
  const onBaDown = e => { draggingBa = true; moveBa(e.clientX); };
  const onBaMove = e => { if (draggingBa) moveBa(e.clientX); };
  const onBaUp = () => { draggingBa = false; };
  baWrap.addEventListener('pointerdown', onBaDown);
  window.addEventListener('pointermove', onBaMove);
  window.addEventListener('pointerup', onBaUp);
  window.addEventListener('resize', () => syncHomeBa(50));

  // 3. Render Collage Showcase Thumbnails
  root.querySelectorAll('.home-col-thumb').forEach(cv => {
    const sample = generateSampleCanvas(cv.dataset.kind, 220, 160);
    cv.getContext('2d').drawImage(sample, 0, 0);
  });

  // 4. FAQ Accordion
  root.querySelectorAll('.faq-trigger').forEach(btn => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      const body = btn.nextElementSibling;
      const icon = btn.querySelector('iconify-icon');
      btn.setAttribute('aria-expanded', String(!expanded));
      body.style.maxHeight = expanded ? '0px' : '240px';
      body.style.padding = expanded ? '0 22px' : '0 22px 18px';
      if (icon) icon.style.transform = expanded ? 'rotate(0deg)' : 'rotate(180deg)';
    });
  });

  // 5. Custom Landing Cursor + Magnetic Buttons + Cards + GSAP Effects
  initLandingCursor('#pf-hero-section');
  const cleanMagnetic = initMagneticButtons(document);
  const cleanCards = initInteractiveCards(root);
  const cleanEffects = initLandingEffects(root);

  cleanupLocal.push(
    () => heroSection.removeEventListener('click', onHeroClick),
    () => window.removeEventListener('pointermove', onBaMove),
    () => window.removeEventListener('pointerup', onBaUp),
    destroyLandingCursor,
    cleanMagnetic,
    cleanCards,
    cleanEffects,
    () => {
      if (tubesApp) {
        try {
          if (typeof tubesApp.dispose === 'function') tubesApp.dispose();
          else if (typeof tubesApp.destroy === 'function') tubesApp.destroy();
        } catch {}
        tubesApp = null;
      }
    }
  );
  onCleanup(destroy);
}

export function destroy() {
  cleanupLocal.forEach(fn => { try { fn(); } catch {} });
  cleanupLocal = [];
}
