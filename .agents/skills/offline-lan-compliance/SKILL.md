---
name: offline-lan-compliance
description: Enforce 100% offline LAN compatibility and Chrome 109+ browser support for digital-library.
---

# Offline LAN & Browser Compliance

Use when adding frontend assets, dependencies, fonts, icons, QR codes, or build config.

## Rules
- **Zero external CDNs or network APIs**: Never reference Google Fonts CDN, unpkg, jsdelivr, external placeholder images, or online QR APIs.
- **Bundle locally**:
  - Fonts (`Be Vietnam Pro`, `Newsreader` `.woff2`) in `frontend/public/fonts/` or `src/assets/fonts/`.
  - Icons via `lucide-react` (bundled).
  - Decorative SVGs (Trống đồng Đông Sơn, tech grid) inline or in `src/assets/`.
  - QR codes generated client-side via `qrcode` (Canvas/DataURL).
- **Browser target**: Set `build.target: 'chrome109'` in `frontend/vite.config.ts`. Avoid raw native CSS nesting without PostCSS, `@starting-style`, and `subgrid`.
- **Deployment**: Backend cross-compiles to standalone Go binary; serves `frontend/dist` locally or via Caddy/Nginx with zero Internet dependency.
