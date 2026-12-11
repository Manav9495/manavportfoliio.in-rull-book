/**
 * TextLoop (Vanilla ES6+ / GSAP port of React Bits <TextLoop />)
 * Preserves curved SVG <textPath> seamless tiling, dual cross weave + shadow mask,
 * edge fade masks, IntersectionObserver auto-sleep, pointer drag/fling physics,
 * scrollBoost velocity coupling, hover glide pause, reduced-motion awareness,
 * and WCAG 2.2.2 manual pause/play control.
 */
(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const DEFAULT_VIEW_W = 1200;
  const DEFAULT_VIEW_H = 520;
  const EDGE_PAD = 6;
  const FADE_STEPS = 8;
  const MAX_FLING = 2600;
  const MAX_BOOST = 1600;

  let uidCounter = 0;

  const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const wrap = (v, length) => ((v % length) + length) % length;

  const circleRadius = (curviness, ribbonWidth, cy) =>
    Math.min(
      90 + Math.max(0, curviness) * 0.95,
      Math.max(20, cy - Math.max(0, ribbonWidth) / 2 - EDGE_PAD)
    );

  const buildPath = (shape, curviness, ribbonWidth, viewW, viewH, mirrored = false) => {
    const cx = viewW / 2;
    const cy = viewH / 2;
    const c = Math.max(0, curviness);
    const room = Math.max(20, cy - Math.max(0, ribbonWidth) / 2 - EDGE_PAD);
    const flip = mirrored ? -1 : 1;

    switch (shape) {
      case 'circle': {
        const r = circleRadius(curviness, ribbonWidth, cy);
        if (mirrored) {
          const rx = r * 1.22;
          const ry = r * 0.42;
          return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy} Z`;
        }
        return `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} Z`;
      }
      case 'infinity': {
        const r = Math.min(150 + c * 1.4, viewW * 0.42);
        const h = Math.min(60 + c * 0.95, room);
        return [
          `M ${cx} ${cy}`,
          `C ${cx + r * 0.55} ${cy - h} ${cx + r} ${cy - h} ${cx + r} ${cy}`,
          `C ${cx + r} ${cy + h} ${cx + r * 0.55} ${cy + h} ${cx} ${cy}`,
          `C ${cx - r * 0.55} ${cy - h} ${cx - r} ${cy - h} ${cx - r} ${cy}`,
          `C ${cx - r} ${cy + h} ${cx - r * 0.55} ${cy + h} ${cx} ${cy}`,
          'Z'
        ].join(' ');
      }
      case 'arch': {
        const inset = Math.round(viewW * 0.1);
        const rise = Math.min(120 + c * 1.1, room * 2) * flip;
        return `M ${inset} ${cy + rise / 2} Q ${cx} ${cy - rise * 1.5} ${viewW - inset} ${cy + rise / 2}`;
      }
      case 'line':
        return `M -320 ${cy} L ${viewW + 320} ${cy}`;
      case 'wave':
      default: {
        const a = Math.min(c * 2.2, room * 2) * flip;
        const halfWave = viewW >= 960 ? 320 : viewW >= 680 ? 240 : 180;
        const pts = [`M -${halfWave} ${cy} Q -${halfWave / 2} ${cy - a} 0 ${cy}`];
        for (let x = halfWave; x <= viewW + halfWave; x += halfWave) {
          pts.push(`T ${x} ${cy}`);
        }
        return pts.join(' ');
      }
    }
  };

  const buildFade = (edgeFade) => {
    const width = Math.min(1, Math.max(0, edgeFade)) * 0.3;
    if (width <= 0) return [];
    const stops = [];
    for (let i = 0; i <= FADE_STEPS; i++) {
      const t = i / FADE_STEPS;
      stops.push({ offset: t * width, opacity: smootherstep(t) });
    }
    for (let i = FADE_STEPS; i >= 0; i--) {
      const t = i / FADE_STEPS;
      stops.push({ offset: 1 - t * width, opacity: smootherstep(t) });
    }
    return stops;
  };

  const parseHex = (value) => {
    const match = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(String(value || '').trim());
    if (!match) return null;
    const hex = match[1].length === 3 ? match[1].replace(/./g, (ch) => ch + ch) : match[1];
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  };

  const tint = (color, amount) => {
    const rgb = parseHex(color);
    if (!rgb) return color;
    return `#${rgb
      .map((v) =>
        Math.round(v + (255 - v) * amount)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')}`;
  };

  const inkOn = (color) => {
    const rgb = parseHex(color);
    if (!rgb) return '#ffffff';
    const [r, g, b] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#120f17' : '#ffffff';
  };

  const svgEl = (tag, attrs = {}) => {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [key, val] of Object.entries(attrs)) {
      if (val !== undefined && val !== null) el.setAttribute(key, String(val));
    }
    return el;
  };

  const applyPaintAttrs = (el, ink, opacity, outline, outlineWidth) => {
    if (outline) {
      el.setAttribute('fill', 'none');
      el.setAttribute('stroke', ink);
      el.setAttribute('stroke-opacity', String(opacity));
      el.setAttribute('stroke-width', String(outlineWidth));
      el.setAttribute('stroke-linejoin', 'round');
      el.removeAttribute('fill-opacity');
    } else {
      el.setAttribute('fill', ink);
      el.setAttribute('fill-opacity', String(opacity));
      el.removeAttribute('stroke');
      el.removeAttribute('stroke-opacity');
      el.removeAttribute('stroke-width');
      el.removeAttribute('stroke-linejoin');
    }
  };

  function createTextLoop(container, initialOptions = {}) {
    if (!container) return null;

    let options = {
      text: 'React ✦ Bits',
      crossText: undefined,
      shape: 'wave',
      path: undefined,
      viewWidth: DEFAULT_VIEW_W,
      viewHeight: DEFAULT_VIEW_H,
      speed: 90,
      direction: 'forward',
      separator: '✦',
      curviness: 90,
      tilt: 0,
      fontSize: 46,
      fontWeight: 800,
      letterSpacing: 2,
      uppercase: true,
      color: undefined,
      ribbon: true,
      ribbonColor: '#5227FF',
      ribbonWidth: 86,
      edgeFade: 0,
      pauseOnHover: true,
      cross: false,
      crossColor: undefined,
      crossAngle: 16,
      draggable: false,
      scrollBoost: 0,
      outline: false,
      outlineWidth: 1.5,
      className: '',
      ariaLabel: undefined,
      ...initialOptions
    };

    const idNum = ++uidCounter;
    const baseId = `text-loop-${idNum}`;
    const pathId = baseId;
    const crossId = `${baseId}-cross`;
    const fadeId = `${baseId}-fade`;
    const maskId = `${baseId}-mask`;
    const shadowId = `${baseId}-shadow`;
    const underId = `${baseId}-under`;

    let progress = 0;
    let isManualPaused = false;
    let metrics = { length: 0, cycleLength: 0, reps: 1, crossLength: 0, crossCycleLength: 0, crossReps: 1 };
    let stopAnim = () => {};

    // Root wrapper setup
    const root = document.createElement('div');
    container.innerHTML = '';
    container.appendChild(root);

    let svg = null;
    let pathEl = null;
    let crossPathEl = null;
    let measureEl = null;
    let crossMeasureEl = null;
    let headPath = null;
    let tailPath = null;
    let crossHeadPath = null;
    let crossTailPath = null;

    const formatUnit = (phrase) => {
      const base = options.uppercase ? String(phrase).toUpperCase() : String(phrase);
      const gap = options.separator ? `\u00A0${options.separator}\u00A0` : '\u00A0\u00A0\u00A0';
      return `${base}${gap}`;
    };

    const renderDOM = () => {
      stopAnim();

      const viewW = Math.max(320, Number(options.viewWidth) || DEFAULT_VIEW_W);
      const viewH = Math.max(120, Number(options.viewHeight) || DEFAULT_VIEW_H);
      const cx = viewW / 2;
      const cy = viewH / 2;

      root.className = `text-loop ${options.draggable ? 'text-loop--draggable' : ''} ${options.className || ''}`.trim();

      const custom = Boolean(options.path);
      const d = options.path || buildPath(options.shape, options.curviness, options.ribbonWidth, viewW, viewH, false);
      const crossD = options.cross
        ? options.path ||
          buildPath(
            options.shape,
            options.curviness,
            options.ribbonWidth,
            viewW,
            viewH,
            options.shape === 'wave' || options.shape === 'arch' || options.shape === 'circle'
          )
        : '';

      const fade = buildFade(options.edgeFade);
      const fill = options.color || (options.ribbon ? '#ffffff' : 'currentColor');
      const half = options.cross ? options.crossAngle / 2 : 0;
      const mainAngle = options.tilt + half;
      const crossAngleDeg = options.tilt - half;
      const mainTransform = mainAngle ? `rotate(${mainAngle} ${cx} ${cy})` : undefined;
      const crossTransform = crossAngleDeg ? `rotate(${crossAngleDeg} ${cx} ${cy})` : undefined;
      const crossTape = options.crossColor || tint(options.ribbonColor, 0.62);
      const crossFill = options.ribbon ? inkOn(crossTape) : options.crossColor || 'currentColor';
      const crossDim = !options.ribbon && !options.crossColor ? 0.45 : 1;

      const mainUnit = formatUnit(options.text);
      const crossPhrase = options.crossText || options.text;
      const crossUnit = formatUnit(crossPhrase);
      const inlineTextStyle = `font-size:${options.fontSize}px;font-weight:${options.fontWeight};letter-spacing:${options.letterSpacing}px;`;

      svg = svgEl('svg', {
        class: 'text-loop-svg',
        viewBox: `0 0 ${viewW} ${viewH}`,
        preserveAspectRatio: 'xMidYMid meet',
        role: 'img',
        'aria-label': options.ariaLabel || (options.crossText ? `${options.text} ${options.crossText}` : options.text)
      });

      const defs = svgEl('defs');
      if (fade.length > 0) {
        const grad = svgEl('linearGradient', { id: fadeId, x1: '0', y1: '0', x2: '1', y2: '0' });
        fade.forEach((stop) => {
          grad.appendChild(svgEl('stop', { offset: stop.offset, 'stop-color': '#ffffff', 'stop-opacity': stop.opacity }));
        });
        defs.appendChild(grad);

        const mask = svgEl('mask', { id: maskId, maskUnits: 'userSpaceOnUse', x: '0', y: '0', width: viewW, height: viewH });
        mask.appendChild(svgEl('rect', { width: viewW, height: viewH, fill: `url(#${fadeId})` }));
        defs.appendChild(mask);
      }

      if (options.cross && options.ribbon) {
        const filter = svgEl('filter', {
          id: shadowId,
          filterUnits: 'userSpaceOnUse',
          x: -viewW,
          y: -viewH,
          width: viewW * 3,
          height: viewH * 3
        });
        filter.appendChild(svgEl('feGaussianBlur', { stdDeviation: Math.max(4, options.ribbonWidth * 0.11) }));
        defs.appendChild(filter);

        const underMask = svgEl('mask', {
          id: underId,
          maskUnits: 'userSpaceOnUse',
          x: -viewW,
          y: -viewH,
          width: viewW * 3,
          height: viewH * 3
        });
        const ug = svgEl('g', { transform: crossTransform });
        ug.appendChild(
          svgEl('path', {
            d: crossD,
            fill: 'none',
            stroke: '#ffffff',
            'stroke-width': options.ribbonWidth,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round'
          })
        );
        underMask.appendChild(ug);
        defs.appendChild(underMask);
      }

      svg.appendChild(defs);

      measureEl = svgEl('text', { class: 'text-loop-measure', style: inlineTextStyle, 'aria-hidden': 'true' });
      measureEl.textContent = mainUnit;
      svg.appendChild(measureEl);

      crossMeasureEl = svgEl('text', { class: 'text-loop-measure', style: inlineTextStyle, 'aria-hidden': 'true' });
      crossMeasureEl.textContent = crossUnit;
      svg.appendChild(crossMeasureEl);

      const contentGroup = svgEl('g', { mask: fade.length > 0 ? `url(#${maskId})` : undefined });

      crossPathEl = null;
      crossHeadPath = null;
      crossTailPath = null;

      let crossTextEls = [];
      if (options.cross) {
        const cg = svgEl('g', { transform: crossTransform });
        crossPathEl = svgEl('path', {
          id: crossId,
          d: crossD,
          fill: 'none',
          stroke: options.ribbon ? crossTape : 'none',
          'stroke-width': options.ribbon ? options.ribbonWidth : 0,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        });
        cg.appendChild(crossPathEl);

        const ct1 = svgEl('text', {
          class: 'text-loop-text',
          style: inlineTextStyle,
          'dominant-baseline': 'central',
          'aria-hidden': 'true',
          lengthAdjust: 'spacing'
        });
        applyPaintAttrs(ct1, crossFill, crossDim, options.outline, options.outlineWidth);
        crossHeadPath = svgEl('textPath', { href: `#${crossId}`, startOffset: '0' });
        ct1.appendChild(crossHeadPath);
        cg.appendChild(ct1);

        const ct2 = svgEl('text', {
          class: 'text-loop-text',
          style: inlineTextStyle,
          'dominant-baseline': 'central',
          'aria-hidden': 'true',
          lengthAdjust: 'spacing'
        });
        applyPaintAttrs(ct2, crossFill, crossDim, options.outline, options.outlineWidth);
        crossTailPath = svgEl('textPath', { href: `#${crossId}`, startOffset: '0' });
        ct2.appendChild(crossTailPath);
        cg.appendChild(ct2);

        crossTextEls = [ct1, ct2];
        contentGroup.appendChild(cg);
      }

      if (options.cross && options.ribbon) {
        const shadowOuter = svgEl('g', { mask: `url(#${underId})` });
        const shadowFilterGroup = svgEl('g', {
          filter: `url(#${shadowId})`,
          transform: `translate(0 ${Math.max(4, options.ribbonWidth * 0.08)})`
        });
        const shadowMainTransform = svgEl('g', { transform: mainTransform });
        shadowMainTransform.appendChild(
          svgEl('path', {
            d,
            fill: 'none',
            stroke: '#000000',
            'stroke-opacity': '0.42',
            'stroke-width': options.ribbonWidth,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round'
          })
        );
        shadowFilterGroup.appendChild(shadowMainTransform);
        shadowOuter.appendChild(shadowFilterGroup);
        contentGroup.appendChild(shadowOuter);
      }

      const mainGroup = svgEl('g', { transform: mainTransform });
      pathEl = svgEl('path', {
        id: pathId,
        d,
        fill: 'none',
        stroke: options.ribbon ? options.ribbonColor : 'none',
        'stroke-width': options.ribbon ? options.ribbonWidth : 0,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      });
      mainGroup.appendChild(pathEl);

      const mt1 = svgEl('text', {
        class: 'text-loop-text',
        style: inlineTextStyle,
        'dominant-baseline': 'central',
        'aria-hidden': 'true',
        lengthAdjust: 'spacing'
      });
      applyPaintAttrs(mt1, fill, 1, options.outline, options.outlineWidth);
      headPath = svgEl('textPath', { href: `#${pathId}`, startOffset: '0' });
      mt1.appendChild(headPath);
      mainGroup.appendChild(mt1);

      const mt2 = svgEl('text', {
        class: 'text-loop-text',
        style: inlineTextStyle,
        'dominant-baseline': 'central',
        'aria-hidden': 'true',
        lengthAdjust: 'spacing'
      });
      applyPaintAttrs(mt2, fill, 1, options.outline, options.outlineWidth);
      tailPath = svgEl('textPath', { href: `#${pathId}`, startOffset: '0' });
      mt2.appendChild(tailPath);
      mainGroup.appendChild(mt2);

      contentGroup.appendChild(mainGroup);
      svg.appendChild(contentGroup);

      root.innerHTML = '';
      root.appendChild(svg);

      const mainTextEls = [mt1, mt2];

      let lastMeasuredWidth = 0;

      const measureAndRun = () => {
        if (!pathEl || !measureEl) return;
        let length = 0;
        let mainUnitWidth = 0;
        let crossLength = 0;
        let crossUnitWidth = 0;
        try {
          length = pathEl.getTotalLength();
          mainUnitWidth = measureEl.getComputedTextLength();
          crossLength = crossPathEl ? crossPathEl.getTotalLength() : 0;
          crossUnitWidth = crossMeasureEl ? crossMeasureEl.getComputedTextLength() : 0;
        } catch {
          return;
        }
        if (!length || !mainUnitWidth) return;
        lastMeasuredWidth = mainUnitWidth;

        const cycleFor = (pathLen, unitW) => {
          if (!pathLen || !unitW) return { cycleLength: pathLen, reps: 1 };
          if (unitW <= pathLen * 1.04) {
            return {
              cycleLength: pathLen,
              reps: Math.max(1, Math.round(pathLen / unitW))
            };
          }
          const mult = Math.max(1, Math.ceil(unitW / (pathLen * 1.04)));
          const cycleLength = pathLen * mult;
          return {
            cycleLength,
            reps: Math.max(1, Math.round(cycleLength / unitW))
          };
        };

        const mainFit = cycleFor(length, mainUnitWidth);
        const crossFit = cycleFor(crossLength, crossUnitWidth || mainUnitWidth);

        metrics = {
          length,
          cycleLength: mainFit.cycleLength,
          reps: mainFit.reps,
          crossLength,
          crossCycleLength: crossFit.cycleLength,
          crossReps: crossFit.reps
        };

        const loopStr = mainUnit.repeat(metrics.reps);
        const crossStr = crossUnit.repeat(metrics.crossReps);

        headPath.textContent = loopStr;
        tailPath.textContent = loopStr;
        mainTextEls.forEach((el) => el.setAttribute('textLength', String(metrics.cycleLength)));

        if (crossHeadPath && crossTailPath) {
          crossHeadPath.textContent = crossStr;
          crossTailPath.textContent = crossStr;
          crossTextEls.forEach((el) => el.setAttribute('textLength', String(metrics.crossCycleLength)));
        }

        startAnimationLoop(custom, viewW, viewH, mainAngle, () => {
          if (!lastMeasuredWidth) measureAndRun();
        });
      };

      measureAndRun();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(measureAndRun).catch(() => {});
      }
      if (!lastMeasuredWidth && typeof IntersectionObserver !== 'undefined') {
        const wakeMeasure = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            wakeMeasure.disconnect();
            measureAndRun();
          }
        });
        wakeMeasure.observe(root);
      }
    };

    const startAnimationLoop = (custom, viewW, viewH, mainAngle, onVisibleEnsure) => {
      stopAnim();

      const { length, cycleLength, crossLength, crossCycleLength } = metrics;
      const effectiveLen = cycleLength || length;
      const effectiveCrossLen = crossCycleLength || crossLength;
      if (!headPath || !tailPath || !svg || !length) return;

      const crossPaths =
        options.cross && crossHeadPath && crossTailPath && effectiveCrossLen > 0
          ? [crossHeadPath, crossTailPath]
          : null;

      let travel = progress * effectiveLen;
      const apply = () => {
        const offset = wrap(travel, effectiveLen);
        progress = offset / effectiveLen;
        headPath.setAttribute('startOffset', String(offset));
        tailPath.setAttribute('startOffset', String(offset - effectiveLen));
        if (crossPaths) {
          const crossOffset = wrap(-travel, effectiveCrossLen);
          crossPaths[0].setAttribute('startOffset', String(crossOffset));
          crossPaths[1].setAttribute('startOffset', String(crossOffset - effectiveCrossLen));
        }
      };
      apply();

      const reducedQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
      const isReduced = () => Boolean(reducedQuery && reducedQuery.matches);
      const sign = options.direction === 'reverse' ? -1 : 1;
      const getBaseSpeed = () => (isReduced() || isManualPaused ? 0 : Math.max(0, options.speed) * sign);
      const hover = { scale: 1 };
      const angle = (mainAngle * Math.PI) / 180;
      const circular = !custom && options.shape === 'circle';
      const radius = circleRadius(options.curviness, options.ribbonWidth, viewH / 2);
      const boosting = options.scrollBoost > 0;

      let fling = 0;
      let boost = 0;
      let scrollVelocity = 0;
      let scrollAt = 0;
      let scrollPos = 0;
      let scrollSource = null;
      let dragging = false;
      let pointerId = null;
      let lastX = 0;
      let lastY = 0;
      let lastT = 0;
      let velocity = 0;
      let center = { x: 0, y: 0 };
      let running = false;
      let rafId = null;
      let prevTime = performance.now();

      const hasGsap = typeof global.gsap !== 'undefined' && global.gsap && global.gsap.ticker;

      const tickFrame = (deltaMs) => {
        if (dragging) return;
        const dt = Math.min(0.05, deltaMs / 1000);
        fling *= Math.exp(-dt / 0.55);
        if (boosting && !isReduced() && !isManualPaused) {
          if (performance.now() - scrollAt > 90) scrollVelocity *= Math.exp(-dt / 0.12);
          const target = clamp(scrollVelocity * options.scrollBoost * 0.35 * sign, -MAX_BOOST, MAX_BOOST);
          boost += (target - boost) * (1 - Math.exp(-dt / 0.18));
        } else {
          boost = 0;
        }
        const v = getBaseSpeed() * hover.scale + fling + boost;
        if (Math.abs(v) < 0.01) return;
        travel += v * dt;
        apply();
      };

      const gsapTick = (_, deltaMs) => tickFrame(deltaMs);
      const rafTick = (now) => {
        if (!running) return;
        const deltaMs = now - prevTime;
        prevTime = now;
        tickFrame(deltaMs);
        rafId = requestAnimationFrame(rafTick);
      };

      const start = () => {
        if (running || isReduced()) return;
        running = true;
        if (hasGsap) {
          global.gsap.ticker.add(gsapTick);
        } else {
          prevTime = performance.now();
          rafId = requestAnimationFrame(rafTick);
        }
      };

      const stop = () => {
        if (!running) return;
        running = false;
        if (hasGsap) {
          global.gsap.ticker.remove(gsapTick);
        }
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      };

      const glide = (hovered) => {
        if (hasGsap) {
          global.gsap.to(hover, {
            scale: hovered ? 0 : 1,
            duration: hovered ? 0.6 : 0.9,
            ease: hovered ? 'power2.out' : 'power2.inOut',
            overwrite: true
          });
        } else {
          hover.scale = hovered ? 0 : 1;
        }
      };

      const onEnter = (event) => {
        if (event.pointerType !== 'touch') glide(true);
      };
      const onLeave = () => glide(false);

      const onDown = (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        dragging = true;
        pointerId = event.pointerId;
        root.setPointerCapture?.(event.pointerId);
        lastX = event.clientX;
        lastY = event.clientY;
        lastT = performance.now();
        velocity = getBaseSpeed() * hover.scale + fling + boost;
        const rect = svg.getBoundingClientRect();
        center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        root.classList.add('is-dragging');
      };

      const onMove = (event) => {
        if (!dragging || event.pointerId !== pointerId) return;
        const now = performance.now();
        let delta;
        if (circular) {
          let turn =
            Math.atan2(event.clientY - center.y, event.clientX - center.x) -
            Math.atan2(lastY - center.y, lastX - center.x);
          if (turn > Math.PI) turn -= Math.PI * 2;
          if (turn < -Math.PI) turn += Math.PI * 2;
          delta = turn * radius;
        } else {
          const scale = viewW / (svg.getBoundingClientRect().width || viewW);
          delta = ((event.clientX - lastX) * Math.cos(angle) + (event.clientY - lastY) * Math.sin(angle)) * scale;
        }
        travel += delta;
        apply();
        const dt = Math.max(1, now - lastT) / 1000;
        velocity = velocity * 0.6 + (delta / dt) * 0.4;
        lastX = event.clientX;
        lastY = event.clientY;
        lastT = now;
      };

      const onUp = (event) => {
        if (!dragging || event.pointerId !== pointerId) return;
        dragging = false;
        pointerId = null;
        root.classList.remove('is-dragging');
        if (isReduced() || isManualPaused) return;
        const release = performance.now() - lastT > 90 ? 0 : clamp(velocity, -MAX_FLING, MAX_FLING);
        fling = release - (getBaseSpeed() * hover.scale + boost);
      };

      const onScroll = (event) => {
        const source = event.target;
        const isPage = source === document || source === document.documentElement || source === document.body;
        if (!isPage && !(source instanceof Node && source.contains(root))) return;
        const pos = isPage ? window.scrollY : source.scrollTop;
        const now = performance.now();
        if (source !== scrollSource || now - scrollAt > 200) {
          scrollSource = source;
          scrollPos = pos;
          scrollAt = now;
          return;
        }
        const instant = (pos - scrollPos) / (Math.max(8, now - scrollAt) / 1000);
        scrollVelocity = scrollVelocity * 0.5 + instant * 0.5;
        scrollPos = pos;
        scrollAt = now;
      };

      const onReducedChange = () => {
        if (isReduced()) stop();
        else if (!isManualPaused) start();
      };

      if (options.pauseOnHover) {
        root.addEventListener('pointerenter', onEnter);
        root.addEventListener('pointerleave', onLeave);
      }
      if (options.draggable) {
        root.addEventListener('pointerdown', onDown);
        root.addEventListener('pointermove', onMove);
        root.addEventListener('pointerup', onUp);
        root.addEventListener('pointercancel', onUp);
      }
      if (boosting) {
        window.addEventListener('scroll', onScroll, { capture: true, passive: true });
      }
      if (reducedQuery && reducedQuery.addEventListener) {
        reducedQuery.addEventListener('change', onReducedChange);
      }

      const observer =
        typeof IntersectionObserver !== 'undefined'
          ? new IntersectionObserver(([entry]) => {
              if (entry.isIntersecting) {
                if (typeof onVisibleEnsure === 'function') onVisibleEnsure();
                start();
              } else {
                stop();
              }
            })
          : null;
      if (observer) observer.observe(root);
      else start();

      stopAnim = () => {
        observer?.disconnect();
        stop();
        if (hasGsap && global.gsap.killTweensOf) global.gsap.killTweensOf(hover);
        root.classList.remove('is-dragging');
        root.removeEventListener('pointerenter', onEnter);
        root.removeEventListener('pointerleave', onLeave);
        root.removeEventListener('pointerdown', onDown);
        root.removeEventListener('pointermove', onMove);
        root.removeEventListener('pointerup', onUp);
        root.removeEventListener('pointercancel', onUp);
        window.removeEventListener('scroll', onScroll, { capture: true });
        if (reducedQuery && reducedQuery.removeEventListener) {
          reducedQuery.removeEventListener('change', onReducedChange);
        }
      };
    };

    renderDOM();

    return {
      update(nextOptions = {}) {
        options = { ...options, ...nextOptions };
        renderDOM();
      },
      setPaused(paused) {
        isManualPaused = Boolean(paused);
      },
      isPaused() {
        return isManualPaused;
      },
      destroy() {
        stopAnim();
        container.innerHTML = '';
      }
    };
  }

  global.ReactBitsTextLoop = {
    create: createTextLoop,
    tint,
    inkOn
  };
})(window);
