/**
 * ==============================================================================
 * CASE STUDY "MORE PROJECTS" MODULE — MANAV TYAGI PORTFOLIO
 * Mounts dynamically into: #more-projects-placeholder (Case Study pages only)
 * Automatically excludes the currently viewed case study and renders the
 * remaining case studies + Projects Archive card using the apple-bento-card
 * design system (identical to Section 03 on index.html).
 * Uses only global :root CSS tokens from /css/common-css/common.css
 * and .apple-bento-card / .portfolio-proj-* classes from /css/all-css-files/portfolio.css.
 * ==============================================================================
 */
(function () {
  'use strict';

  /* ─── Project data (matches index.html Section 03 exactly) ───────────────── */
  const CASE_STUDIES = [
    {
      slug: 'ayushi-elevators',
      matchers: ['ayushi'],
      tag: 'ENTERPRISE PLATFORM',
      pill: '+140% Inquiries',
      title: 'Ayushi Elevators',
      role: 'Lead UI/UX Designer • Spec Configurator',
      desc: 'Redesigned enterprise vertical transportation platform with an interactive spec configurator that simplified complex engineering dimensions for B2B procurement, driving a +140% surge in inquiries.',
      tags: ['Configurator', 'Figma', 'Bootstrap 5', 'Cloudflare'],
      image: '/Images/img-case-study/banner/ayushi-banner.webp',
      alt: 'Ayushi Elevators Enterprise Platform Showcase',
      url: '/case-study/ayushi-elevators.html',
      live: 'https://ayushi-elevators.manavportfolio.workers.dev/'
    },
    {
      slug: 'canopy-paws',
      matchers: ['canopy'],
      tag: 'MOBILE & GEOLOCATION',
      pill: 'Live GPS',
      title: 'Canopy Paws',
      role: 'Mobile UX Designer • iOS & Android',
      desc: 'On-demand dog walking and pet care ecosystem featuring real-time GPS tracking, milestone logs, and verified walker dispatch across 32+ screens.',
      tags: ['Mobile App', 'Live Tracking', 'Figma iOS Kit'],
      image: '/Images/img-case-study/banner/canopy-paws-banner.webp',
      alt: 'Canopy Paws Mobile UX Showcase',
      url: '/case-study/canopy-paws.html'
    },
    {
      slug: 'dsk-legal',
      matchers: ['dsk'],
      tag: 'LEGALTECH UX',
      pill: 'Corporate IA',
      title: 'DSK Legal',
      role: 'UX Architect • Practice Discovery & Directory',
      desc: 'Authoritative corporate law portal structuring 85+ practice areas into Bar Council compliant discovery and consultation pathways.',
      tags: ['LegalTech UX', 'Directory IA', 'Figma',],
      image: '/Images/img-case-study/banner/dkss-banner.webp',
      alt: 'DSK Legal Corporate Portal UI Showcase',
      url: '/case-study/dsk-legal.html'
    },
    {
      slug: 'manav-ai',
      matchers: ['manav-ai'],
      tag: 'LOCAL AI ASSISTANT',
      pill: '100% Private',
      title: 'Manav A.I.',
      role: 'UI/UX Designer • Conversational AI Interface',
      desc: 'Private, 100% local conversational assistant running on Ollama with instant semantic FAQ matching, multi-model switching, and real-time WebSocket heartbeat guard.',
      tags: ['Ollama REST', 'Local LLM', 'Conversational UI'],
      image: '/Images/img-case-study/banner/manav-ai-banner.webp',
      alt: 'Manav A.I. Private Local Workbench Showcase',
      url: '/case-study/manav-ai.html',
      github: 'https://github.com/Manav9495/Manav-A.I.'
    },
    {
      slug: 'taskflow-ai',
      matchers: ['taskflow'],
      tag: 'AI SAAS PRODUCT',
      pill: '10 Modules',
      title: 'Taskflow AI',
      role: 'UI/UX Designer • AI Workspace',
      desc: 'Conceptual local-first AI productivity workspace unifying tasks, projects, meetings, and contextual assistance across 10 connected modules.',
      tags: ['AI SaaS', 'Product Design', 'Figma'],
      image: '/Images/img-case-study/banner/task-flow-ai-banner.webp',
      alt: 'Taskflow AI Workspace Showcase',
      url: '/case-study/taskflow-ai.html'
    },
    {
      slug: 'selected-fintech-work',
      matchers: ['selected-fintech'],
      tag: 'FINTECH UX',
      pill: 'Home-Grown',
      title: 'Selected FinTech Work',
      role: 'UI/UX Designer • Re-imagined Examples',
      desc: 'Re-imagined, home-grown FinTech portfolio examples crafted around only work areas from my BharatEarns experience — LendFlow (5), FinPulse CRM (12), Loan API (9), Credit Card API (8), and Insurance API Builder (8).',
      tags: ['FinTech UX', '42 Screens', 'Figma'],
      image: '/Images/img-case-study/banner/selected-fintech-work.webp',
      alt: 'Selected FinTech Work — Re-imagined Home-Grown Examples (LendFlow, FinPulse, Loan, Credit, and Insurance API Builders)',
      url: '/case-study/selected-fintech-work.html'
    }
  ];

  /* ─── Helpers ─────────────────────────────────────────────────────────────── */
  function isCurrentCaseStudy(item, pathname) {
    return item.matchers.some((token) => pathname.includes(token));
  }

  function esc(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ─── Card renderer (apple-bento-card — matches index.html Section 03) ───── */
  function renderProjectCard(item) {
    const tagsHtml = item.tags
      .map((t) => `<span class="portfolio-proj-tag">${esc(t)}</span>`)
      .join('');

    let secondaryBtn = '';
    if (item.live) {
      secondaryBtn = `
        <a href="${esc(item.live)}" target="_blank" rel="noopener noreferrer"
          class="portfolio-btn portfolio-btn--outline" title="Launch Live Website">
          <i class="bi bi-box-arrow-up-right text-accent" aria-hidden="true"></i>
          <span>Live ↗</span>
        </a>`;
    } else if (item.github) {
      secondaryBtn = `
        <a href="${esc(item.github)}" target="_blank" rel="noopener noreferrer"
          class="portfolio-btn portfolio-btn--outline" title="GitHub Repository">
          <i class="bi bi-github text-accent" aria-hidden="true"></i>
          <span>GitHub</span>
        </a>`;
    }

    return `
      <article class="apple-bento-card">
        <div class="portfolio-proj-img-wrap">
          <img src="${esc(item.image)}" alt="${esc(item.alt)}"
            class="portfolio-proj-img" loading="lazy" decoding="async" />
        </div>
        <div class="portfolio-proj-body">
          <div class="portfolio-proj-badge-row">
            <span class="cs-tag"><span class="cs-tag-dot"></span> ${esc(item.tag)}</span>
            <span class="cs-pill cs-pill--accent">${esc(item.pill)}</span>
          </div>
          <h3 class="portfolio-proj-title">${esc(item.title)}</h3>
          <div class="portfolio-proj-role">${esc(item.role)}</div>
          <p class="portfolio-proj-desc">${esc(item.desc)}</p>
          <div class="portfolio-proj-tags">${tagsHtml}</div>
          <div class="portfolio-proj-actions">
            <a href="${esc(item.url)}" class="portfolio-btn portfolio-btn--primary" style="flex:1; justify-content:center;">
              <span>Case Study</span>
              <i class="bi bi-arrow-right" aria-hidden="true"></i>
            </a>
            ${secondaryBtn}
          </div>
        </div>
      </article>`;
  }

  /* ─── Archive / "Explore All" card ───────────────────────────────────────── */
  function renderArchiveCard() {
    return `
      <article class="apple-bento-card">
        <div class="portfolio-proj-img-wrap"
          style="display:flex; align-items:center; justify-content:center;
                 background:radial-gradient(circle at center, rgba(var(--accent-rgb),0.16) 0%, rgba(12,15,23,0.96) 80%);">
          <div style="text-align:center; padding:1.25rem;">
            <div style="width:52px; height:52px; border-radius:14px;
                        background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12);
                        display:inline-flex; align-items:center; justify-content:center;
                        font-size:1.45rem; color:var(--accent-color); margin-bottom:0.65rem;
                        box-shadow:0 8px 24px rgba(0,0,0,0.4);">
              <i class="bi bi-folder-symlink" aria-hidden="true"></i>
            </div>
            <div style="font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',system-ui;
                        font-size:1.05rem; font-weight:700; color:var(--text-primary);">Product Archive</div>
            <div style="font-size:11.5px; color:var(--cs-muted); margin-top:0.2rem;">8+ Digital Initiatives</div>
          </div>
        </div>
        <div class="portfolio-proj-body">
          <div class="portfolio-proj-badge-row">
            <span class="cs-tag"><span class="cs-tag-dot" style="background:var(--cs-purple);"></span> ARCHIVE &amp; LABS</span>
            <span class="cs-pill cs-pill--white">8+ Projects</span>
          </div>
          <h3 class="portfolio-proj-title">More Initiatives</h3>
          <div class="portfolio-proj-role">FinTech &bull; Healthcare &bull; SaaS Portals</div>
          <p class="portfolio-proj-desc">
            Explore additional digital product case studies including Trade Udhar (+22% conversion lift),
            MediCheck (Healthcare UX), PixelCanvas, and Manav CoWork SaaS portal.
          </p>
          <div class="portfolio-proj-tags">
            <span class="portfolio-proj-tag">Trade Udhar</span>
            <span class="portfolio-proj-tag">MediCheck</span>
            <span class="portfolio-proj-tag">CoWork SaaS</span>
          </div>
          <div class="portfolio-proj-actions">
            <a href="/projects.html" class="portfolio-btn portfolio-btn--primary" style="width:100%;">
              <span>Explore All Projects</span>
              <i class="bi bi-arrow-right" aria-hidden="true"></i>
            </a>
          </div>
        </div>
      </article>`;
  }

  /* ─── Section scaffold (shelf + grid toggle, matches index.html Section 03) ─ */
  function buildSectionHtml(cardsHtml) {
    return `
      <section id="section-more-projects" class="cs-more-projects-section" aria-labelledby="more-projects-heading">
        <div class="cs-section-header">
          <div class="cs-section-header-row">
            <div class="cs-section-header-main">
              <span class="cs-section-label"><i class="bi bi-collection-fill me-1" aria-hidden="true"></i> MORE WORK // CASE STUDIES</span>
              <h2 class="cs-section-title" id="more-projects-heading">More Projects</h2>
            </div>
            <div class="apple-shelf-controls">
              <div class="apple-segmented-pill" role="group" aria-label="Layout view mode">
                <button type="button" class="apple-segment-btn active" id="mp-btn-view-scroll"
                  aria-pressed="true" title="Horizontal Scroll Shelf">
                  <i class="bi bi-arrow-left-right" aria-hidden="true"></i> Scroll Shelf
                </button>
                <button type="button" class="apple-segment-btn" id="mp-btn-view-grid"
                  aria-pressed="false" title="3-Column Bento Grid">
                  <i class="bi bi-grid-3x3-gap-fill" aria-hidden="true"></i> Grid
                </button>
              </div>
              <div class="apple-shelf-nav" aria-label="Shelf navigation">
                <button type="button" class="apple-glass-nav-btn" id="mp-btn-shelf-prev"
                  aria-label="Scroll previous card" title="Previous card">
                  <i class="bi bi-chevron-left" aria-hidden="true"></i>
                </button>
                <button type="button" class="apple-glass-nav-btn" id="mp-btn-shelf-next"
                  aria-label="Scroll next card" title="Next card">
                  <i class="bi bi-chevron-right" aria-hidden="true"></i>
                </button>
              </div>
            </div>
          </div>
          <p class="cs-section-desc">Explore additional UI/UX architecture, multi-platform interfaces, and tokenized design systems.</p>
        </div>

        <div class="apple-scroll-container is-shelf-active" id="more-projects-scroll-container">
          <div class="apple-bento-grid apple-shelf-mode" id="more-projects-card-track">
            ${cardsHtml}
          </div>
        </div>
      </section>`;
  }

  /* ─── Delegate shelf/grid/drag control to common-ui.js -> initAppleShelf ──── */
  function initShelfController() {
    if (typeof window.initAppleShelf === 'function') {
      window.initAppleShelf({
        containerId: 'more-projects-scroll-container',
        trackId: 'more-projects-card-track',
        prevBtnId: 'mp-btn-shelf-prev',
        nextBtnId: 'mp-btn-shelf-next',
        scrollBtnId: 'mp-btn-view-scroll',
        gridBtnId: 'mp-btn-view-grid',
        itemSelector: '.apple-bento-card',
        defaultStep: 344
      });
    }
  }

  /* ─── Mount ───────────────────────────────────────────────────────────────── */
  function mountMoreProjects() {
    const placeholder = document.getElementById('more-projects-placeholder');
    if (!placeholder || placeholder.dataset.mounted === 'true') return;

    const pathname = (window.location.pathname || '').toLowerCase();

    /* Only render on case study pages */
    const isCaseStudyPage =
      pathname.includes('case-study') ||
      CASE_STUDIES.some((item) => isCurrentCaseStudy(item, pathname));
    if (!isCaseStudyPage) return;

    placeholder.dataset.mounted = 'true';

    const related = CASE_STUDIES.filter((item) => !isCurrentCaseStudy(item, pathname));
    const cardsHtml = related.map(renderProjectCard).join('') + renderArchiveCard();
    const html = buildSectionHtml(cardsHtml);

    const wrapper = document.createElement('div');
    wrapper.innerHTML = html.trim();
    placeholder.replaceWith(wrapper.firstElementChild);

    /* Boot shelf controller after DOM insertion */
    requestAnimationFrame(initShelfController);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountMoreProjects, { once: true });
  } else {
    mountMoreProjects();
  }
})();
