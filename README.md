# PixelForge

**PixelForge** is a 100% private, zero-upload browser photo editor, 110+ filter suite, AI retouch & background removal studio, target-KB compressor, typography workshop, and 16-layout collage maker — built with Vanilla HTML, CSS, and ES Modules with zero build steps.

## Quick Start (One Command)

Run from inside `pixelforge/`:

```bash
npx serve .
```

Or with Python:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080/#/home` (or the port printed by `serve`) in your browser.

## Features
- **Pro Studio Editor (`#/editor`)**: 17 pro adjustments organized into dedicated tabs (`Light`: Exposure, Brightness, Contrast, Highlights, Shadows, Whites, Blacks; `Color`: Vibrance, Saturation, Warmth, Tint, Dehaze; `Detail`: Clarity, Sharpness, Matte Fade, 35mm Grain, Vignette; `Cinema FX`: Anamorphic 2.39:1/1.85:1 Bars, Film Halation, Bloom, Chromatic Aberration, Light Leaks; `Crop`: Rotate, Flip, Free/1:1/4:5/16:9/Passport), Live RGB Histogram, Rule-of-Thirds Grid, 35-step Undo/Redo (`Ctrl+Z` / `Ctrl+Shift+Z`), Before/After slider, JPG/PNG/WebP export (`Ctrl+S`).
- **Max-Level Color Grading Lab (`#/grading`)**: Interactive 3-Way Color Wheels (Lift/Shadows, Gamma/Midtones, Gain/Highlights), Master + R/G/B Spline Tone Curves, 8-Band HSL Color Mixer, Split Toning, Hollywood Cinema Look LUTs (`Kodak 2383`, `Blade Amber`, `Fuji Eterna`, `Cyberpunk Violet`, `Dune Gold`, `Moonlight`, `Noir`), and Live RGB Parade Histogram.
- **Dedicated Studio Options (`Options` button in Topbar)**: Quick workspace switcher, RGB Histogram toggle, Rule-of-Thirds Grid toggle, Preview Quality selector, Default Export Format, Theme switch, and Reset All.
- **110+ Filters (`#/filters`)**: Classic (15), Cinematic (15), Portrait (15), Wedding (15), Travel & Nature (15), Social Media (15), Food & Product (10), Fun & Artistic (10) with live downscaled thumbnails on your photo, intensity slider, search, and `localStorage` favorites.
- **AI Studio (`#/ai`)**: Browser background removal with transparent/white/color/gradient replacement, histogram auto-enhance, face-detection retouch (skin smoothing, dark circles, blemish brush), Lanczos-3 2x/4x HD upscaler, and face auto-crop — all with automatic local fallbacks and progress feedback.
- **Text, Stickers & Watermark (`#/text`)**: Interactive drag/resize/rotate text layers, emoji & vector stickers, and text/logo watermarks with adjustable opacity.
- **Resize & Target KB Compressor (`#/resize`)**: Pixel/percentage resizing with aspect lock and binary-search quality auto-tuning (e.g., under 50 KB) with live file size readout.
- **Collage Maker (`#/collage`)**: Independent 2–9 photo workspace with 16 animated layouts (GSAP Flip), pan/zoom per cell, photo swap mode, spacing/border/radius/gradient controls, and 1800px HD export.

## Configuration
- Edit `js/config.js` to change `BRAND_NAME` in one place or configure an optional server upscale hook (disabled by default; prompts user consent before any request).
