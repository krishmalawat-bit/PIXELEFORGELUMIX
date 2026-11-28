/**
 * PixelForge Hash Router + Lifecycle Manager + Studio Options Drawer
 * Lazy-loads all 8 routes via dynamic import(), cleans up listeners/GSAP/3D on exit,
 * renders breadcrumb, side tool-switcher, Studio Options drawer, and floating bottom pill navbar.
 */
import { CONFIG } from './config.js';
import { store, showToast } from './store.js';
import { runPageTransition } from './transitions.js';

const PAGE_LOADERS = {
  '/home': () => import('./pages/home.js'),
  '/editor': () => import('./pages/editor.js'),
  '/grading': () => import('./pages/grading.js'),
  '/filters': () => import('./pages/filters.js'),
  '/ai': () => import('./pages/ai.js'),
  '/text': () => import('./pages/text.js'),
  '/resize': () => import('./pages/resize.js'),
  '/collage': () => import('./pages/collage.js')
};

function openStudioOptionsDrawer() {
  const modalRoot = document.getElementById('pf-modal-root');
  if (!modalRoot) return;
  const opts = store.state.studioOptions;

  modalRoot.innerHTML = `
    <div class="pf-modal-card" role="dialog" aria-modal="true" aria-label="Studio Options" style="width:min(540px,100%);max-height:88vh;overflow-y:auto;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <iconify-icon icon="solar:settings-bold-duotone" style="font-size:1.5rem;color:var(--gold);"></iconify-icon>
          <h3 style="margin:0;font-family:var(--font-heading);letter-spacing:0.08em;text-transform:uppercase;">Studio Options</h3>
        </div>
        <button id="opt-close" class="icon-pill-btn" type="button" aria-label="Close"><iconify-icon icon="solar:close-circle-bold"></iconify-icon></button>
      </div>

      <div style="font-size:0.78rem;text-transform:uppercase;letter-spacing:0.1em;color:var(--soft-gold);margin-bottom:8px;">Quick Jump to Workspace</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px;margin-bottom:16px;">
        ${CONFIG.routes.map(r => `
          <a href="#${r.path}" class="pf-btn pf-btn-sm opt-nav-link" style="justify-content:flex-start;">
            <iconify-icon icon="${r.icon}" style="color:var(--gold);"></iconify-icon>
            <span>${r.label}</span>
          </a>
        `).join('')}
      </div>

      <hr class="soft-divider" />

      <div style="display:flex;flex-direction:column;gap:12px;margin:14px 0;">
        <label class="pf-switch" style="justify-content:space-between;">
          <span>Show Live RGB Histogram (Editor &amp; Grading)</span>
          <input id="opt-hist" type="checkbox" ${opts.showHistogram ? 'checked' : ''} />
        </label>
        <label class="pf-switch" style="justify-content:space-between;">
          <span>Rule-of-Thirds Composition Grid Overlay</span>
          <input id="opt-grid" type="checkbox" ${opts.showGrid ? 'checked' : ''} />
        </label>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <span style="font-size:0.84rem;">Preview Engine Quality</span>
          <select id="opt-preview" class="pf-select" style="width:180px;">
            <option value="640" ${opts.previewEdge === 640 ? 'selected' : ''}>Fast (640px)</option>
            <option value="900" ${opts.previewEdge === 900 ? 'selected' : ''}>Balanced (900px)</option>
            <option value="1400" ${opts.previewEdge === 1400 ? 'selected' : ''}>Ultra HD (1400px)</option>
          </select>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <span style="font-size:0.84rem;">Default Export Format</span>
          <select id="opt-fmt" class="pf-select" style="width:180px;">
            <option value="image/jpeg" ${opts.defaultFormat === 'image/jpeg' ? 'selected' : ''}>JPG (High Compatibility)</option>
            <option value="image/png" ${opts.defaultFormat === 'image/png' ? 'selected' : ''}>PNG (Lossless)</option>
            <option value="image/webp" ${opts.defaultFormat === 'image/webp' ? 'selected' : ''}>WebP (Modern Compact)</option>
          </select>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <span style="font-size:0.84rem;">Appearance Theme</span>
          <button id="opt-theme" class="pf-btn pf-btn-sm" type="button">
            Switch to ${store.state.theme === 'dark' ? 'Light' : 'Dark'} Mode
          </button>
        </div>
      </div>

      <hr class="soft-divider" />

      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:12px;">
        <button id="opt-reset-all" class="pf-btn pf-btn-sm" type="button" style="color:#ff7b9c;">Reset All Photo Edits</button>
        <button id="opt-done" class="pf-btn pf-btn-primary pf-btn-sm" type="button">Done</button>
      </div>
    </div>
  `;
  modalRoot.hidden = false;

  const close = () => { modalRoot.hidden = true; modalRoot.innerHTML = ''; };
  modalRoot.querySelector('#opt-close').addEventListener('click', close);
  modalRoot.querySelector('#opt-done').addEventListener('click', close);
  modalRoot.addEventListener('click', e => { if (e.target === modalRoot) close(); });
  modalRoot.querySelectorAll('.opt-nav-link').forEach(a => a.addEventListener('click', close));

  modalRoot.querySelector('#opt-hist').addEventListener('change', e => {
    store.updateStudioOptions({ showHistogram: e.target.checked });
  });
  modalRoot.querySelector('#opt-grid').addEventListener('change', e => {
    store.updateStudioOptions({ showGrid: e.target.checked });
  });
  modalRoot.querySelector('#opt-preview').addEventListener('change', e => {
    store.updateStudioOptions({ previewEdge: Number(e.target.value) });
    showToast(`Preview quality set to ${e.target.value}px`);
  });
  modalRoot.querySelector('#opt-fmt').addEventListener('change', e => {
    store.updateStudioOptions({ defaultFormat: e.target.value });
  });
  modalRoot.querySelector('#opt-theme').addEventListener('click', e => {
    store.toggleTheme();
    e.target.textContent = `Switch to ${store.state.theme === 'dark' ? 'Light' : 'Dark'} Mode`;
  });
  modalRoot.querySelector('#opt-reset-all').addEventListener('click', () => {
    store.resetAllEditorEdits();
    showToast('All adjustments, grading, FX, filter & overlays reset');
    close();
  });
}

class Router {
  constructor() {
    this.currentPath = null;
    this.currentPageModule = null;
    this.cleanupFns = [];
    this.isNavigating = false;
    this.pendingPath = null;
  }

  init() {
    document.querySelectorAll('[data-brand-name]').forEach(el => {
      el.textContent = CONFIG.BRAND_NAME;
    });

    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => store.toggleTheme());
    }

    const optBtn = document.getElementById('options-toggle');
    if (optBtn) {
      optBtn.addEventListener('click', openStudioOptionsDrawer);
    }

    window.addEventListener('keydown', e => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (this.currentPath !== '/home' && this.currentPath !== '/collage') {
          e.preventDefault();
          if (store.undoEditor()) showToast('Undid last change', 'solar:undo-left-round-bold-duotone', 1500);
        }
      } else if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') {
        if (this.currentPath !== '/home' && this.currentPath !== '/collage') {
          e.preventDefault();
          if (store.redoEditor()) showToast('Redid change', 'solar:undo-right-round-bold-duotone', 1500);
        }
      } else if (e.key.toLowerCase() === 's') {
        if (this.currentPath !== '/home') {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('pf:quick-save'));
        }
      }
    });

    document.addEventListener('visibilitychange', () => {
      document.body.classList.toggle('tab-paused', document.hidden);
      window.dispatchEvent(new CustomEvent('pf:visibility', { detail: { hidden: document.hidden } }));
    });

    window.addEventListener('scroll', () => {
      const bar = document.getElementById('scroll-progress');
      if (!bar) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${pct})`;
    }, { passive: true });

    this.renderChrome('/home');
    window.addEventListener('hashchange', () => this.handleRoute());
    this.handleRoute(true);
  }

  parseHash() {
    const raw = window.location.hash || '#/home';
    const clean = raw.replace(/^#/, '').split('?')[0] || '/home';
    return PAGE_LOADERS[clean] ? clean : '/home';
  }

  async handleRoute(initial = false) {
    const targetPath = this.parseHash();
    if (!window.location.hash) {
      history.replaceState(null, '', '#/home');
    }
    if (this.currentPath === targetPath && !initial) return;
    if (this.isNavigating) {
      this.pendingPath = targetPath;
      return;
    }

    this.isNavigating = true;

    const swapDom = async () => {
      if (this.currentPageModule && typeof this.currentPageModule.destroy === 'function') {
        try { this.currentPageModule.destroy(); } catch (err) { console.warn('Page destroy error:', err); }
      }
      this.cleanupFns.forEach(fn => { try { fn(); } catch {} });
      this.cleanupFns = [];

      if (window.ScrollTrigger) {
        window.ScrollTrigger.getAll().forEach(t => t.kill());
      }

      const root = document.getElementById('app-root');
      root.innerHTML = `<div class="workspace-page" style="display:grid;place-items:center;min-height:60vh;">
        <div class="glass-card" style="display:inline-flex;align-items:center;gap:12px;">
          <iconify-icon icon="solar:aperture-bold-duotone" style="font-size:1.5rem;color:var(--gold);animation:spin 1.4s linear infinite;"></iconify-icon>
          <span>Loading workspace...</span>
        </div>
      </div>`;

      const mod = await PAGE_LOADERS[targetPath]();
      this.currentPath = targetPath;
      this.currentPageModule = mod;
      this.renderChrome(targetPath);

      root.innerHTML = '';
      await mod.mount(root, {
        onCleanup: fn => this.cleanupFns.push(fn),
        navigate: path => { window.location.hash = `#${path}`; },
        openOptions: openStudioOptionsDrawer
      });

      const routeMeta = CONFIG.routes.find(r => r.path === targetPath);
      document.title = `${routeMeta ? routeMeta.label : 'Studio'} — ${CONFIG.BRAND_NAME}`;
    };

    try {
      if (initial) {
        await swapDom();
      } else {
        await runPageTransition(swapDom);
      }
    } finally {
      this.isNavigating = false;
      if (this.pendingPath && this.pendingPath !== this.currentPath) {
        const next = this.pendingPath;
        this.pendingPath = null;
        window.location.hash = `#${next}`;
      }
    }
  }

  renderChrome(activePath) {
    const routeMeta = CONFIG.routes.find(r => r.path === activePath) || CONFIG.routes[0];

    const crumb = document.getElementById('pf-breadcrumb');
    if (crumb) {
      if (activePath === '/home') {
        crumb.innerHTML = '';
      } else {
        crumb.innerHTML = `
          <span>/</span>
          <a href="#/home">Home</a>
          <span>/</span>
          <span class="crumb-current">${routeMeta.label}</span>
        `;
      }
    }

    const side = document.getElementById('pf-side-switcher');
    if (side) {
      if (activePath === '/home') {
        side.innerHTML = '';
      } else {
        side.innerHTML = CONFIG.routes
          .filter(r => r.path !== '/home')
          .map(r => `
            <a href="#${r.path}" class="side-tool-link ${r.path === activePath ? 'is-active' : ''}" data-tooltip="${r.label}" aria-label="${r.label}">
              <iconify-icon icon="${r.icon}"></iconify-icon>
            </a>
          `).join('');
      }
    }

    const nav = document.getElementById('pf-bottom-nav');
    if (nav) {
      nav.innerHTML = CONFIG.routes.map(r => `
        <a href="#${r.path}" class="bottom-nav-item ${r.path === activePath ? 'is-active' : ''}" data-cursor-label="${r.label === 'Home' ? 'View' : 'Start'}">
          <iconify-icon icon="${r.icon}"></iconify-icon>
          <span class="nav-label-wrap">
            <span class="nav-label-primary">${r.label}</span>
            <span class="nav-label-swap">${r.label}</span>
          </span>
        </a>
      `).join('');
    }
  }
}

export const router = new Router();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => router.init());
} else {
  router.init();
}
