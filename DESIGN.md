# DESIGN.md — VN-PropFin-Eval Research Portal & Interactive Verifier

## Design Philosophy
Institutional PropTech & Quantitative Research Editorial aesthetic—built for AI researchers, financial analysts, and open-source contributors. Zero generic AI-template gradients; every visual element serves numerical clarity, statutory provenance, and low-friction community contribution.

## Color Tokens
- **Canvas Primary (`--bg`)**: `#08111D` (Deep Architectural Obsidian Navy)
- **Surface Elevated (`--panel`)**: `#122238` / `#0C1726`
- **Stroke / Hairline (`--line`)**: `#243852` (Subtle structural grid)
- **Verification Mint (`--mint`)**: `#63E6BE` (Deterministic pass & primary interactive accents)
- **Championship Champagne / Amber (`--amber`)**: `#F5C451` (Active milestone & stress-test highlights)
- **Danger / Hallucination Trap (`--danger`)**: `#FF6B6B`

## Typography & Numeric Precision
- **UI & Editorial Copy**: `Inter` / system geometric sans, tight display tracking (`-0.03em`) on headings.
- **Financial Figures, Formulas & JSON**: `JetBrains Mono` with mandatory `font-variant-numeric: tabular-nums` so VND amounts in the billions align cleanly across rows.

## Responsive & Accessibility Rules
1. **Zero Horizontal Viewport Overflow (`320px` -> `2560px`)**: Every CSS Grid/Flex container holding `<pre>`, `<table>`, or long file paths MUST set `min-width: 0` with inner horizontal scroll (`overflow-x: auto`).
2. **Compact Mobile Navigation**: On screens `<= 860px`, navigation links collapse into a sleek single-row horizontal scroll strip (`height <= 64px`), never wrapping into a multi-row sticky wall.
3. **Keyboard & Focus Parity**: `3px solid #63E6BE` `:focus-visible` ring across all tabs, calculator inputs, and PR generator controls.
