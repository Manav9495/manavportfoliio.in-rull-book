# Portfolio Architecture & Design Rules

Single source of truth for the Manav Tyagi portfolio. Read this alongside:

- [`AGENTS.md`](../../AGENTS.md) — the quick non-negotiables.
- [`.agents/skills/apple-design/SKILL.md`](../skills/apple-design/SKILL.md) — Apple HIG review process, Liquid Glass guidance, typography, color, layout, accessibility, and component rules. Load the relevant `references/` pages before a visual review.
- [`.agents/skills/gravitas/SKILL.md`](../skills/gravitas/SKILL.md) — engineering reliability for multi-step, repository-changing work: recon before edit, scoped changes, evidence-backed verification.

**Last synced with the codebase: 2026-12-09.**

---

## 1. What this project is

A hand-authored, static, multi-page portfolio for **Manav Tyagi, UI/UX Designer** (`manavportfolio.in`).

- **No build step, no framework, no package manager in the site itself.** HTML, CSS, and vanilla JS are served directly.
- **Root-absolute paths** (`/css/...`, `/js/...`, `/Images/...`) — always preview through a local server from the repository root, never `file://`.
- **CDN dependencies:** Bootstrap 5.3, Bootstrap Icons, Google Fonts, GSAP + ScrollTrigger (case-study pages only).
- **Runtime:** Cloudflare-hosted static serving (no analytics snippet bundled — add a Cloudflare Web Analytics beacon here only with a real token), WebGL2 Lightfall backdrop, shared preloader.

### Page map

| Page | Role | Template |
| --- | --- | --- |
| `index.html` | CV home | Editorial hero + CV sections |
| `projects.html` | Project archive | Intro + project dossier cards |
| `certificates.html` | Credentials | Intro + bundle carousel + degrees |
| `case-study/ayushi-elevators.html` | Classic case study | 5-section case-study template |
| `case-study/canopy-paws.html` | Classic case study | 5-section case-study template |
| `case-study/dsk-legal.html` | Classic case study | 5-section case-study template |
| `case-study/manav-ai.html` | Classic case study | 5-section case-study template |
| `case-study/taskflow-ai.html` | Classic case study | 5-section case-study template |
| `case-study/selected-fintech-work.html` | Multi-project fintech page | Long-form `be-*` template |

### Shared shell

Every page mounts the same shell in this order:

1. `#navbar-placeholder` — top navigation + mobile drawer, injected by `common-ui.js`.
2. Optional ambient gradient layer (`.portfolio-ambient` or `.cs-ambient`).
3. `#cs-lightfall-bg` — WebGL2 backdrop container.
4. Left `<aside class="cs-sidebar">` — desktop navigation/context.
5. `<main class="cs-content">` with `#breadcrumbs-placeholder` first.
6. `#footer-placeholder` — global footer bar.
7. Page-specific dialogs/lightboxes, then scripts.

Do not hand-write navbar/footer/breadcrumb markup into a page. Use the placeholders.

---

## 2. Source-of-truth ownership

Styles and behaviour are layered. New work must fit the layer, not duplicate it.

| File | Owns |
| --- | --- |
| `css/common-css/common.css` | Design tokens, resets, utilities, topbar, drawer, footer, breadcrumbs, preloader, hovercard, Lightfall container, glass surfaces, unified section headers, pills/tags/stat cards, entrance animations |
| `css/common-css/responsive-global.css` | Global responsive variables and image/video defaults |
| `css/all-css-files/case-study-v2.css` | Two-panel layout, sidebar components, case-study hero/showcase, tech filter, spec sheets, design system, card deck, lightbox, case-study responsive rules |
| `css/all-css-files/portfolio.css` | CV home layout, editorial hero, experience timeline, skills stage, Apple bento grid/shelves, education/contact, archive and certificate page styles |
| `css/all-css-files/selected-fintech-work.css` | FinTech page only (`be-*` classes) |
| `css/all-css-files/text-loop.css` | Skills ribbon only |
| `js/common-ui.js` | All shared runtime modules |
| `js/more-projects.js` | “More Projects” section on case-study pages |
| `js/preloader.js` | Anti-FOUC shutter preloader and entrance orchestration |
| `js/text-loop.js` | Reusable SVG text-ribbon component |
| Page HTML | Page content, inline page data, and calls into shared `window.*` APIs only |
| `scripts/seo-audit-generator.py` | SEO/metadata validation |
| `sitemap.xml` / `robots.txt` | Crawl and indexing surface |

---

## 3. Apple Liquid Glass UI rules

The visual language is a dark, editorial, Apple-inspired “Liquid Glass” system. Follow the installed `apple-design` skill for HIG reasoning, then apply these project-specific constraints.

### 3.1 Tokens first

- Use `:root` tokens from `common.css`: `--accent-color`, `--accent-rgb`, `--primary-bg`, `--secondary-bg`, `--cs-surface-*`, `--cs-border*`, `--text-primary`, `--cs-muted`, `--apple-*`, `--ease-*`, `--cs-font-*`, `--cs-sidebar-w`, `--cs-navbar-h`, `--cs-footer-h`, `--cs-container`.
- Never hard-code a new brand color, surface, radius, shadow, or easing in page CSS when a token exists.
- Accent is red (`#ff5757`). Secondary signals are green (`#00D26A`), blue (`#38bdf8`), purple (`#a855f7`). Do not introduce a competing palette.
- The site is dark-first (`color-scheme: dark`). Do not add a light theme piecemeal; a theme change must be a deliberate, token-level project.

### 3.2 Materials

- Reuse `.cs-glass-card` for standard elevated content and `.cs-glass-bezel` for hero/showcase framing. Do not fork the recipe.
- A glass surface must have: a translucent gradient/background, `backdrop-filter` blur + saturation, a 1px hairline border, an inset specular highlight, and a depth shadow.
- Keep blur on one layer. Do not stack translucent cards inside translucent cards inside translucent panels.
- Body/text content must remain opaque and high-contrast; blur is decoration, not a readability compromise.
- Prefer `border`/`box-shadow` for rim light. Avoid adding pseudo-element glows that duplicate existing `.cs-glass-*::before` behaviour.

### 3.3 Typography

- Body/UI: `var(--cs-font-sans)` (SF Pro stack → Inter fallback).
- Editorial headings: `'Outfit'` (`.cs-section-title` already sets it).
- Labels/metadata: `var(--cs-font-mono)` via `.cs-section-label`, `.cs-tag`, `.cs-pill`.
- One `<h1>` per page; sections use `<h2>`; cards use `<h3>`. Do not skip heading levels for visual size.
- Do not uppercase an `h2`/`h3` heading with CSS. Natural case is enforced on `.cs-section-title`; eyebrow pills are the only uppercase element in a header.

### 3.4 Motion

- Use the shared spring curves (`--ease-spring`, `--apple-ease-spring`, etc.) for entrances and hover transitions.
- Motion must communicate hierarchy or feedback, not run permanently in the background. Ambient orbs are the exception and already choreographed.
- Every new animation needs a `prefers-reduced-motion: reduce` fallback (or must be inside a `no-preference` query).
- Prefer transform/opacity; avoid layout-thrashing properties. Use `IntersectionObserver` or native scroll timelines, not scroll-event polling.

### 3.5 Layout and responsive behaviour

- Desktop shell: fixed topbar (`--cs-navbar-h`), fixed 380px left sidebar (`--cs-sidebar-w`), content offset by the sidebar, fixed footer (`--cs-footer-h`).
- At `max-width: 991.98px` the home/CV left sidebar is hidden and navigation moves to the topbar mobile drawer. Case-study sidebars become a static context block above content; their section nav and meta widget are hidden.
- At `max-width: 575.98px` spacing tightens again. Test at least 1440, 1280, 992, 768, and 390 CSS pixels.
- Use the existing breakpoints (`991.98`, `767.98`, `575.98`, plus the narrow tweaks down to `350px`). Do not invent a parallel breakpoint system.
- The Lightfall canvas is hidden on mobile. Keep the gradient fallback present.

---

## 4. Unified section-header system

This is the only allowed header pattern for content sections. It lives in `common.css`; do not restyle it per page.

### Standard

```html
<div class="cs-section-header">
  <span class="cs-section-label">
    <i class="bi bi-briefcase-fill me-1" aria-hidden="true"></i> WORK EXPERIENCE
  </span>
  <h2 class="cs-section-title">Professional Experience</h2>
  <p class="cs-section-desc">One or two sentences of context.</p>
</div>
```

### With controls

```html
<div class="cs-section-header">
  <div class="cs-section-header-row">
    <div class="cs-section-header-main">
      <span class="cs-section-label"><i class="bi bi-layers-fill me-1" aria-hidden="true"></i> SELECTED WORK</span>
      <h2 class="cs-section-title">Featured Case Studies</h2>
    </div>
    <div class="apple-shelf-controls"><!-- shelf/grid controls --></div>
  </div>
  <p class="cs-section-desc">One or two sentences of context.</p>
</div>
```

Rules:

- Order is always label → title → optional description (or row variant with the description after the row).
- `.cs-section-label` must be allowed to wrap on mobile: keep `min-width: 0`, `white-space: normal`, and `overflow-wrap: break-word`. Never force `white-space: nowrap` on a shared eyebrow.
- `.cs-section-title` already uses `text-transform: none !important`, a gradient text fill, and a responsive clamp. Do not override its case, gradient, or size in page CSS.
- Do not use an `<h2 class="cs-section-title">` inside a sidebar, card, or dialog. Those use their own component titles.
- Page heroes (`editorial-hero-*`, `page-intro-*`, `be-hero-*`) are separate patterns; do not wrap them in `.cs-section-header`.

---

## 5. DRY consolidation rules

The default answer to “where does this go?” is **shared**, unless it is genuinely page-specific.

### 5.1 Common CSS first

Put a style in `css/common-css/common.css` if it is used on two or more pages, or if it defines a reusable primitive.

Never re-declare these in `case-study-v2.css`, `portfolio.css`, `selected-fintech-work.css`, or an inline `<style>` block:

- `.cs-section-header`, `.cs-section-header-row`, `.cs-section-header-main`, `.cs-section-label`, `.cs-section-title`, `.cs-section-desc`
- `.cs-glass-card`, `.cs-glass-bezel`, `.cs-glass-card--accent-left`
- `.cs-lightfall-container`, `.lightfall-canvas`
- `.visually-hidden`, `.text-accent`, `.bg-accent`
- Shared pills/tags/stat cards: `.cs-pill*`, `.cs-tag*`, `.cs-stat-*`
- Global shell: topbar, drawer, footer, breadcrumbs, preloader, hovercard

Rules:

1. **New shared class → `common.css`.** Add it near the related component section, using tokens.
2. **Page-specific class → the owning page stylesheet.** Prefix it clearly (`.be-*` for the fintech page) and do not leak it into other pages.
3. **No inline `<style>` blocks.** There are currently none; keep it that way.
4. **Inline `style=""` is an exception**, for one-off content values (a unique gradient, a one-off margin). If the same declaration appears twice, promote it to a class.
5. **No defensive overrides.** Do not add `!important` to beat a shared component; fix the shared rule or add a scoped modifier.
6. **Load order is fixed:** `common.css` → `responsive-global.css` → page CSS. Page CSS must build on common tokens, not reset them.

### 5.2 Common JS first

Put behaviour in `js/common-ui.js` when it is shared, stateful, or touches the global shell.

Never copy these into page HTML:

- `initLightfallBackground()`
- `initCopyEmail()`
- `initSidebarScrollspy()` / `#sidebar-nav` scrollspy
- `initSmoothAnchorScroll()`
- `initHovercard()`
- `initCaseStudyLightbox()` / lightbox keyboard, zoom, and thumbnail logic
- `initTechFilter()`
- `initDesignDeck()` (`#csDesignDeck`)
- `initAppleShelf()` / `enableAppleDragScroll()`
- `initCertModal()`
- navbar, drawer, breadcrumbs, or footer mounting

Page scripts may contain **data + one init call**:

```js
const LIGHTBOX_DATA = [ /* page-specific items */ ];
window.initClassicCaseStudy({
  lightboxData: LIGHTBOX_DATA,
  techFilter: { /* page-specific config */ }
});
```

Rules:

1. Shared APIs are exposed only through documented `window.*` functions (`window.initLightfall`, `window.initCaseStudyLightbox`, `window.initClassicCaseStudy`, `window.initAppleShelf`, `window.enableAppleDragScroll`, `window.ReactBitsTextLoop`, `window.mountCommonNavbar`, etc.).
2. New shared controllers need an idempotency guard (`dataset.xxxBound = 'true'`) and must be safe to call twice.
3. Mount after DOM ready. Use `onDomReady()` / `mountWithObserver()` rather than assuming element order.
4. Use event delegation, `IntersectionObserver`, and `requestAnimationFrame`. Do not add scroll polling or long `setInterval` loops.
5. A page must not load the same script twice or instantiate the same background/ribbon twice.
6. Inline scripts are for page data and page-local UI state only. If a behaviour will be needed on a second page, move it into `common-ui.js` **before** shipping the second copy.

### 5.3 HTML

- Use the shared shell placeholders; never paste generated navbar/footer/breadcrumb markup.
- Reuse existing components (`.portfolio-btn`, `.cs-pill`, `.cs-tag`, `.apple-bento-card`, `.cs-glass-card`) before creating a new one.
- Do not duplicate a card/panel markup block across pages if it can be rendered from one data array (see `more-projects.js`).
- Keep `id` values unique per page. Keep anchor `id`s stable — sidebar nav, breadcrumbs, and hovercards depend on them.

---

## 6. Case-study template contract

Classic case studies use exactly these section IDs, in this order:

1. `#section-hero` — showcase bezel, stat matrix, live status.
2. `#section-problem-outcome` — personas, challenge/outcome.
3. `#section-design-breakdown` — `#csDesignDeck` interactive card deck.
4. `#section-design-system` — tokens, color, typography, components.
5. `#section-results` — measured outcomes, testimonials, end links.
6. `#more-projects-placeholder` — mounted by `more-projects.js`.

Each page:

- Declares its own `LIGHTBOX_DATA` array and calls `window.initClassicCaseStudy({ lightboxData, techFilter })`.
- Uses `.filterable-item` + `data-tech` for filterable showcase items.
- Uses `.cs-deck-tab`, `.cs-split-card`, `.cs-deck-dot`, `#csDeckPrev`, `#csDeckNext`, `#csDeckCounter` inside `#csDesignDeck`.
- Uses `/Images/img-case-study/<project>/...` for screens and `/Images/img-case-study/banner/<slug>-banner.webp` for the banner.

`selected-fintech-work.html` is the deliberate exception: it is a long-form multi-example page using `be-*` classes and `selected-fintech-work.css`. Do not force it into the classic template.

### Adding or renaming a case study — required sync

A case study is not “done” until **all** of these are updated:

- [ ] `/case-study/<slug>.html` — full page shell, metadata, JSON-LD, lightbox data, canonical URL.
- [ ] `/js/common-ui.js` → `CASE_STUDY_ROUTES` — `match`, `name`, `href`, `registryKey`.
- [ ] `/js/common-ui.js` → `pageRegistries.<registryKey>` — one hovercard entry per sidebar anchor (num, badge, tag, title, desc, image, CTA, target).
- [ ] `/js/more-projects.js` → `CASE_STUDIES` — slug, matchers, tag, pill, title, role, desc, tags, image, alt, URL, optional `live` / `github`.
- [ ] `/projects.html` — project card, sidebar nav anchor, archive count/labels if the number changed.
- [ ] `/index.html` — featured card in `#projects-card-track` if the project is featured.
- [ ] `/sitemap.xml` — URL + `lastmod`.
- [ ] `/scripts/seo-audit-generator.py` — add the page to `HTML_FILES` (this file is currently missing `selected-fintech-work.html`).
- [ ] Run `python3 scripts/seo-audit-generator.py` and fix any failure.
- [ ] Verify desktop sidebar anchor scrolling and mobile drawer navigation at 1440 / 992 / 768 / 390.

Breadcrumbs and navbar active state are derived automatically from `CASE_STUDY_ROUTES`; do not hand-code them per page.

---

## 7. Content and data conventions

### Identity

- Job title is **UI/UX Designer** everywhere. The SEO audit flags deprecated roles (`Product Designer`, `UI Architect`, `Design Systems Lead`, `AI Engineer`); do not reintroduce them.
- Keep the name, availability status, email, phone, location, and CV path consistent across all pages and JSON-LD.

### Metrics and claims

- A project has **one canonical metric set**. The same number must appear in `index.html`, `projects.html`, the case study, `more-projects.js`, and metadata.
- Distinguish “inquiries/leads”, “conversion lift”, and “support reduction”; do not reuse one number for a different measure.
- Testimonials must keep the same author, role, company, and quote across pages.

### Links and profiles

- Use one canonical URL per external profile (LinkedIn, GitHub, Behance). Keep JSON-LD `sameAs`, sidebar, drawer, and footer in sync.
- External links open with `target="_blank"` **and** `rel="noopener noreferrer"`.

### Copy

- Lead with the problem, then the solution, then the verified outcome.
- Short paragraphs; use strong/lead-in text for scanability.
- No placeholder lorem ipsum, no dead links, no “coming soon” in shipped navigation.
- Alt text describes the interface or outcome shown, not “image”.

---

## 8. Images and assets

- Prefer **WebP** for screenshots and photography. Keep PNG only where transparency/quality genuinely requires it.
- Target under ~300 KB per content image; hero banners may be larger but should still be optimized. Current repo debt includes multi-megabyte PNGs — do not add more.
- Naming: lowercase, kebab-case, descriptive. Avoid `&`, spaces, and ambiguous names in new files.
- Folder convention:
  - `/Images/img-case-study/<project>/` — case-study screens
  - `/Images/img-case-study/banner/` — project banners
  - `/Images/Certifications/` — credential art and Credly badges
  - `/Images/profile/`, `/Images/logo/`, `/Images/about-ed/`, `/Images/Testimonials/`
- Every `<img>` needs `alt`, `decoding="async"`, and explicit `width`/`height` when known.
- `loading="lazy"` for below-the-fold images; the hero image may use `fetchpriority="high"` instead.
- Do not reference an asset that is not committed. Remove unused assets when touching a project folder.

---

## 9. Accessibility acceptance criteria

- Semantic landmarks: `<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`; one `<h1>`; no skipped heading levels.
- All interactive elements are real `<a>`/`<button>` elements, reachable by keyboard, with visible `:focus-visible`.
- Icon-only controls need `aria-label`; decorative icons need `aria-hidden="true"`.
- Navigation uses `aria-current="page"` (or `"true"` for the active section link) and updates on scroll.
- Touch targets at least 44×44 px on mobile.
- Dialogs use `<dialog>` or an equivalent focus trap; Escape closes; focus returns to the trigger.
- Color contrast: body text and small labels must remain readable over every glass layer. Test on the darkest and lightest backdrop areas.
- Respect `prefers-reduced-motion: reduce` for every new animation, parallax, or auto-playing ribbon.
- Add a skip link if you introduce a new page shell; the current pages do not have one.

---

## 10. SEO and performance acceptance criteria

Each page `<head>` must include, in order:

1. `charset`, `viewport`, `title`, `description`, `keywords` (where used), `author`, `robots`.
2. `canonical`.
3. Open Graph (`og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image` with dimensions and alt).
4. Twitter card.
5. Favicon + apple-touch-icon.
6. Font preconnect, Bootstrap CSS, Bootstrap Icons, then `common.css` → `responsive-global.css` → page CSS.
7. JSON-LD (`Person`/`WebSite`/`ProfilePage` on home; `TechArticle` + `BreadcrumbList` on case studies; matching schema on archive pages).

Rules:

- Canonical URLs are absolute and match `sitemap.xml`.
- OG image is 1200×630 and exists at the stated path.
- Keep title/description within the audit’s limits; run the audit after copy changes.
- Scripts load once. `common-ui.js` is deferred; `preloader.js` is intentionally blocking in the head for anti-FOUC; case-study page scripts run at the end of the body.
- Lightfall mounts once into `#cs-lightfall-bg`; do not add a second canvas or a second `initLightfall` call.
- Update `lastmod` in `sitemap.xml` when a page changes materially.

---

## 11. Verification checklist

Before calling a UI change done:

```bash
# SEO + metadata + sitemap audit
python3 scripts/seo-audit-generator.py

# Skill lock integrity (must report up to date)
npx skills check

# Whitespace / patch hygiene
git diff --check
```

Manual:

- [ ] Serve from the repo root (`python3 -m http.server 8080`) and open the page over HTTP.
- [ ] Check 1440, 1280, 992, 768, and 390 px widths.
- [ ] Verify navbar active state, mobile drawer, breadcrumbs, sidebar scrollspy, footer.
- [ ] Open every lightbox, deck tab, shelf/grid toggle, and certificate modal.
- [ ] Confirm no duplicate script/style loads and no console errors.
- [ ] Confirm `prefers-reduced-motion` still leaves the page usable.
- [ ] Verify the new/changed route appears in `CASE_STUDY_ROUTES`, `pageRegistries`, `CASE_STUDIES`, `projects.html`, `index.html` (if featured), and `sitemap.xml`.

---

## 12. Known debt to fix opportunistically

These are existing inconsistencies, not patterns to copy:

- No skip-to-content link exists on the current pages.
- No analytics snippet is bundled (the previous Vercel loader never collected on Cloudflare hosting and was removed). If analytics are wanted, add a Cloudflare Web Analytics beacon with a real token — do not re-add a host-specific loader that 404s in production.
