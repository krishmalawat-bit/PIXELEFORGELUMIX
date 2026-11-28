/**
 * PixelForge Global Configuration
 * Change BRAND_NAME here to rebrand the entire application.
 */
export const CONFIG = {
  BRAND_NAME: 'PixelForge',
  BRAND_TAGLINE: 'Private Studio-Grade Photo Editing & Max-Level Color Grading in Your Browser',
  VERSION: '2.0.0',

  // Optional external upscale / prompt-edit API hooks (disabled by default — 100% private client-side)
  upscaleApi: {
    enabled: false,
    endpoint: '',
    apiKey: '',
    consentMessage: 'Photo process hone ke liye server pe bheji jayegi'
  },
  promptEditApi: {
    enabled: false,
    endpoint: '',
    apiKey: '',
    consentMessage: 'Photo process hone ke liye server pe bheji jayegi'
  },

  // Pinned CDN references (mirrors index.html)
  cdn: {
    gsap: 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js',
    scrollTrigger: 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/ScrollTrigger.min.js',
    flip: 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/Flip.min.js',
    iconify: 'https://cdn.jsdelivr.net/npm/iconify-icon@2.1.0/dist/iconify-icon.min.js',
    tubesCursor: 'https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js',
    transformers: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.1.2/dist/transformers.min.js'
  },

  routes: [
    { path: '/home', label: 'Home', icon: 'solar:home-2-bold-duotone', desc: 'Overview & showcase' },
    { path: '/editor', label: 'Editor', icon: 'solar:tuning-2-bold-duotone', desc: 'Pro light, tone, FX & crop' },
    { path: '/grading', label: 'Color Grade', icon: 'solar:stars-minimalistic-bold-duotone', desc: '3-Way wheels, HSL, curves & LUTs' },
    { path: '/filters', label: 'Filters', icon: 'solar:pallete-2-bold-duotone', desc: '110+ curated studio presets' },
    { path: '/ai', label: 'AI Studio', icon: 'solar:magic-stick-3-bold-duotone', desc: 'BG remove, retouch & HD upscale' },
    { path: '/text', label: 'Text & Art', icon: 'solar:text-field-focus-bold-duotone', desc: 'Typography, stickers & watermark' },
    { path: '/resize', label: 'Compress', icon: 'solar:maximize-square-3-bold-duotone', desc: 'Resize & target KB optimizer' },
    { path: '/collage', label: 'Collage', icon: 'solar:gallery-wide-bold-duotone', desc: '16 layouts for 2-9 photos' }
  ]
};
