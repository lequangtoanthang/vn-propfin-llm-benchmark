---
name: luxury-proptech-ui-architect
description: Editorial design system rules for high-trust PropTech, financial calculators, and executive real-estate research dashboards without generic AI-template aesthetics.
category: design-engineering
contributor_github: lequangtoanthang
---

# Luxury PropTech & Financial UI Architect Skill

Apply these principles when building or refactoring real-estate financial portals, pricing calculators, and institutional research dashboards.

## Visual & UX Standards
1. **Ban Generic AI Clichés:** Avoid neon purple-blue gradients, oversized cartoon icons, and centered boilerplate hero templates. Favor deep architectural navy/obsidian surfaces (`#08111D`) paired with high-contrast mint/champagne precision accents.
2. **Tabular Financial Typography:** All currency figures, percentages, amortization tables, and statutory thresholds MUST enforce `font-variant-numeric: tabular-nums` and monospace alignment (`JetBrains Mono`) so multi-billion VND figures align vertically to the single digit.
3. **Zero Horizontal Overflow Across Devices:**
   - All CSS Grid and Flex children containing code blocks, JSON payloads, or wide tables must set `min-width: 0` and `overflow-x: auto` on the inner container—never allow viewport overflow on `390px` mobile screens.
   - Sticky headers on mobile (`<= 768px`) must remain compact (`<= 64px` height) using horizontal pill scrolling or a clean collapsible drawer.
4. **Provenance-First Data Presentation:** Every computed price or legal rule must display its deterministic formula badge or statutory source ID directly adjacent to the output figure.
