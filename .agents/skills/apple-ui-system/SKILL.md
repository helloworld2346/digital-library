---
name: apple-ui-system
description: Apple Design System + Glassmorphism UI/UX conventions for digital-library frontend.
---

# Apple UI System (`digital-library`)

Use when building or styling React components, layouts, drawers, readers, or modals.

## Visual Tokens
- **Surfaces**: Pure white `#FFFFFF` alternating with Apple light gray `#F5F5F7`, hairline borders `1px solid rgba(0,0,0,0.08)`, soft multi-layer shadows.
- **Glassmorphism**: `backdrop-filter: blur(20px) saturate(180%)` on translucent surfaces (Navbar, Drawer, floating Audio Player).
- **Primary Accent**: Modern Ruby/Crimson `#B91C1C` / `#C81E1E` (hover `#991B1B`), paired with subtle bronze-gold accents for Đông Sơn heritage motifs.
- **Shapes**: Refined radii `6px–12px` for cards/modals. Never use pill-shaped large containers or thick colored left/top accent bars on cards.

## Interaction & Navigation
- **Navbar**: Sections `Sách`, `Tài liệu`, `Videos`, `Phòng Audio`, `Phong trào`, quick search, and Admin toggle. No spinning GIF icons.
- **Slide-over Drawer**: Clicking a Navbar section opens an overlay drawer on the current page (subcategory tree left, resource list right).
- **Book Flow**: Always open Book Detail page (3D cover, metadata, chapters, offline QR + PNG download, 3 recommendation blocks) before launching the 3D Flip Reader or Audio Player.
