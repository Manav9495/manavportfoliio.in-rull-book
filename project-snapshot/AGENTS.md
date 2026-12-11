# Workspace Engineering & Design Rules

Follow the portfolio architecture, Apple Liquid Glass UI, unified heading system, and DRY consolidation rules defined in [design-rule.md](.agents/rules/design-rule.md) alongside `.agents/skills/apple-design/SKILL.md`.

## Quick Non-Negotiables
- **Common CSS first**: Put any style reused across pages into `/css/common-css/common.css`. Do not re-declare `.cs-section-*`, `.cs-glass-*`, `.cs-lightfall-*`, `.visually-hidden`, `.text-accent`, or `.bg-accent` in `case-study-v2.css`, `portfolio.css`, or inline `<style>`.
- **Common JS first**: Put shared DOM/scroll/backdrop logic in `/js/common-ui.js`. Never copy-paste `initLightfallBackground()`, `initCopyEmail()`, `#sidebar-nav` scrollspy, or `initDesignDeck()` into page HTML.
- **Unified section headers**: Use `.cs-section-header` -> `.cs-section-label` + `<h2 class="cs-section-title">` + `<p class="cs-section-desc">` (or `.cs-section-header-row` -> `.cs-section-header-main` + controls). Titles use natural case (`text-transform: none`) and eyebrow pills must always wrap cleanly on mobile (`min-width: 0; white-space: normal`).
- **Route syncing**: Any new or renamed case study in `/case-study/` must also update `/js/common-ui.js` (navbar, breadcrumbs, and hovercard registries), `/js/more-projects.js`, `/projects.html`, `/index.html`, and `/sitemap.xml`.
