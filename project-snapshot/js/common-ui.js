/**
 * ==============================================================================
 * UNIFIED COMMON PORTFOLIO ENGINE — MANAV TYAGI PORTFOLIO
 * Single deferred common runtime loaded across all portfolio & case-study pages.
 * Modules consolidated:
 *   1. WebGL2 Lightfall Shader Engine (window.Lightfall / window.initLightfall)
 *   2. Global Navigation Bar & Mobile Drawer (#navbar-placeholder)
 *   3. Global Breadcrumbs Trail (#breadcrumbs-placeholder)
 *   4. Global Footer Bar & Brand Artwork (#footer-placeholder)
 *   5. Sidebar Navigation Hovercard Popover (#cs-nav-hovercard)
 *   6. Core UI Controllers (Lightfall mount, Copy Email, Scrollspy, Lenis Smooth
 *      Scroll, Smooth Anchors, Classic Case Study Suite, Drag Scroll, Cert Modal)
 *   7. SEO & Performance Enhancer (Hover Prefetch, CWV Observer, Image Alt Audit)
 * ==============================================================================
 */
(function () {
  'use strict';

  /* Lenis smooth-scroll instance — created by initSmoothScroll(), read by anchor handler */
  let smoothLenis = null;

  /* ── Shared Routing, HTML & Lifecycle Helpers ──────────────────────────── */
  const CASE_STUDY_ROUTES = [
    { match: 'ayushi', name: 'Ayushi Elevators', href: '/case-study/ayushi-elevators.html', registryKey: 'ayushi' },
    { match: 'canopy', name: 'Canopy Paws', href: '/case-study/canopy-paws.html', registryKey: 'canopy' },
    { match: 'dsk', name: 'DKSS Legal', href: '/case-study/dsk-legal.html', registryKey: 'dsk' },
    { match: 'manav-ai', name: 'Manav A.I.', href: '/case-study/manav-ai.html', registryKey: 'manavAi' },
    { match: 'taskflow', name: 'Taskflow AI', href: '/case-study/taskflow-ai.html', registryKey: 'taskflowAi' },
    { match: 'selected-fintech', name: 'Selected FinTech Work', href: '/case-study/selected-fintech-work.html', registryKey: 'selectedFintech' }
  ];

  function findCaseStudyRoute(pathname) {
    const path = (pathname || window.location.pathname || '').toLowerCase();
    return CASE_STUDY_ROUTES.find((cs) => path.includes(cs.match)) || null;
  }

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function onDomReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
      fn();
    }
  }

  function mountWithObserver(mountFn) {
    if (mountFn()) return;
    if (typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(() => {
        if (mountFn()) observer.disconnect();
      });
      observer.observe(document.documentElement || document, { childList: true, subtree: true });
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mountFn, { once: true });
    }
  }

  /* ==========================================================================
     1. LIGHTFALL WEBGL2 SHADER ENGINE
     ========================================================================== */
  (function (global) {
  'use strict';

  const MAX_COLORS = 8;
  const BLOOM_LEVELS = 4;
  const INTRO_SECONDS = 2.6;
  const WARP_SPEED = 9;
  const TAU = Math.PI * 2;

  const VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  const STREAKS = `#version 300 es
precision highp float;
uniform vec2 uView;
uniform float uZoom;
uniform float uPhase;
uniform float uTwinkleClock;
uniform float uRings;
uniform vec3 uColors[8];
uniform int uColorCount;
uniform int uStreakCount;
uniform int uColumns;
uniform float uWidth;
uniform float uTail;
uniform float uTwinkle;
uniform float uHead;
uniform float uDepth;
uniform vec4 uMouse;
uniform vec3 uLens;
uniform float uLightMode;
uniform float uEncode;
out vec4 outColor;

const vec3 CAMERA = vec3(0.0, -0.8888889, -0.2222222);
const float TAU = 6.28318530718;
const float SPACING = 0.005;
const float REACH = 0.32;

uint scramble(uint x) {
  x ^= x >> 16;
  x *= 0x7feb352du;
  x ^= x >> 15;
  x *= 0x846ca68bu;
  x ^= x >> 16;
  return x;
}

float unit(uint x) {
  return float(x & 0xffffu) / 65535.0;
}

float stroke(float d, float w) {
  float s = max(0.75 * w, 0.55);
  return 0.75 * w / s * exp(-0.5 * d * d / (s * s));
}

float orb(float d, float r) {
  float s = max(0.6 * r, 0.7);
  float e = 0.6 * r / s;
  return e * e * exp(-0.5 * d * d / (s * s));
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 screen = (2.0 * frag - uView) / uView.x;
  vec2 p = screen;
  mat2 warp = mat2(1.0);
  if (uLens.z > 0.0) {
    vec2 o = p - uLens.xy;
    float e = uLens.z * exp(-dot(o, o) / (REACH * REACH));
    p -= o * e;
    warp = mat2(1.0 - e) + outerProduct(o, o) * (2.0 * e / (REACH * REACH));
  }

  vec3 dir = vec3(p, uZoom);
  vec3 exits = (1.0 - CAMERA * sign(dir)) / max(abs(dir), vec3(1e-6));
  float u = min(exits.x, min(exits.y, exits.z));
  for (int i = 0; i < 5; i++) {
    vec3 h = CAMERA + u * dir;
    vec3 h2 = h * h;
    u -= (dot(h2, h2) - 1.0) / (4.0 * dot(dir, h2 * h));
  }
  vec3 hit = CAMERA + u * dir;
  vec3 normal = hit * hit * hit;
  float facing = dot(normal, dir);
  vec3 stepX = u * (vec3(1.0, 0.0, 0.0) - dir * (normal.x / facing));
  vec3 stepY = u * (vec3(0.0, 1.0, 0.0) - dir * (normal.y / facing));
  float ring = hit.y * hit.y + hit.z * hit.z;
  float theta = atan(hit.z, hit.y);
  mat2 jacobian = mat2(
    stepX.x,
    (hit.y * stepX.z - hit.z * stepX.y) / ring,
    stepY.x,
    (hit.y * stepY.z - hit.z * stepY.y) / ring
  ) * warp * (2.0 / uView.x);

  vec2 gradX = vec2(jacobian[0][0], jacobian[1][0]);
  vec2 gradTheta = vec2(jacobian[0][1], jacobian[1][1]);
  float scale = max(length(gradX), 1e-8);
  float det = max(abs(gradX.x * gradTheta.y - gradX.y * gradTheta.x), 1e-12);
  float along = scale / det;
  float skew = dot(gradX, gradTheta) / det;
  float spacing = SPACING / scale;
  float detail = smoothstep(1.6, 3.2, spacing);
  if (detail <= 0.0) {
    outColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  float halfWidth = min(uWidth / scale, 0.2 * spacing);
  float headRadius = min(2.0 * uWidth / scale, 0.35 * spacing);
  float headReach = 4.0 * max(0.6 * headRadius, 0.7);
  float edge = uColumns > 1 ? 1.0 : 0.5;
  float period = TAU / uRings;
  float fog = exp(-max(u * length(dir) - 0.6, 0.0) * 1.6 * uDepth);

  float boost = 1.0;
  if (uMouse.z > 0.0) {
    vec2 m = screen - uMouse.xy;
    boost += 2.0 * uMouse.z * exp(-dot(m, m) / max(uMouse.w * uMouse.w, 1e-4));
  }

  int count = max(uColorCount, 1);
  vec3 total = vec3(0.0);
  for (int layer = 0; layer < 16; layer++) {
    if (layer >= uStreakCount) break;
    float x = hit.x + float(layer) * SPACING / 8.0;
    float nearest = floor(x / SPACING + 0.5);
    float side = x >= nearest * SPACING ? 1.0 : -1.0;
    for (int k = 0; k < 2; k++) {
      if (k >= uColumns) break;
      float column = nearest + side * float(k);
      float across = (x - column * SPACING) / scale;
      uint seed = scramble(uint(int(column) + 65536) + uint(layer) * 0x9e3779b9u);
      uint next = scramble(seed);
      float hue = unit(seed >> 16);
      float delta = theta - uPhase * (1.0 + floor(unit(seed) * 16.0) / 16.0) - unit(next) * period;
      delta -= period * floor(delta / period + 0.5);
      float ahead = delta * along - across * skew;
      if (abs(ahead) > headReach && (delta > 0.0 || -delta * uTail > 3.2)) continue;
      float behind = max(-delta, 0.0);
      float fall = exp(-uTail * behind) * (1.0 - smoothstep(0.5, 0.95, behind / (0.5 * period)));
      fall *= 1.0 - smoothstep(1.2, 3.2, uTail * behind);
      float reach = length(vec2(across, ahead));
      float trail = stroke(ahead > 0.0 ? reach : abs(across), halfWidth * mix(0.4, 1.0, fall)) * fall;
      float glint = orb(reach, headRadius) * mix(3.0, 1.8, uLightMode);
      float weight = mix(1.5, 1.0 + sin(uTwinkleClock + 7.0 * hue + 4.0), uTwinkle);
      weight *= 1.0 - smoothstep(0.72 * edge, edge, abs(across) / spacing);
      vec3 color = uColors[min(int(hue * float(count)), count - 1)];
      vec3 hot = mix(color, vec3(1.0), uHead * (1.0 - uLightMode));
      total += (trail * color + glint * hot) * weight;
    }
  }

  outColor = vec4(total * fog * boost * detail * uEncode, 1.0);
}`;

  const DOWNSAMPLE = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTarget;
uniform vec2 uTexel;
uniform float uLimit;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec3 color = texture(uSource, uv - uTexel).rgb;
  color += texture(uSource, uv + uTexel).rgb;
  color += texture(uSource, uv + vec2(uTexel.x, -uTexel.y)).rgb;
  color += texture(uSource, uv + vec2(-uTexel.x, uTexel.y)).rgb;
  outColor = vec4(min(color * 0.25, vec3(uLimit)), 1.0);
}`;

  const BLUR = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTarget;
uniform vec2 uStep;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec3 color = texture(uSource, uv).rgb * 0.181862;
  color += (texture(uSource, uv + uStep * 1.423135).rgb + texture(uSource, uv - uStep * 1.423135).rgb) * 0.284316;
  color += (texture(uSource, uv + uStep * 3.326702).rgb + texture(uSource, uv - uStep * 3.326702).rgb) * 0.106598;
  color += (texture(uSource, uv + uStep * 5.242989).rgb + texture(uSource, uv - uStep * 5.242989).rgb) * 0.018156;
  outColor = vec4(color, 1.0);
}`;

  const COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom0;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform vec2 uView;
uniform float uDecode;
uniform float uGlow;
uniform float uBloom;
uniform float uPresence;
uniform float uOpacity;
uniform float uFade;
uniform float uLightMode;
uniform vec3 uTopColor;
uniform float uTopGlow;
out vec4 outColor;

float smootherstep01(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uView;
  vec3 light = texelFetch(uScene, ivec2(gl_FragCoord.xy), 0).rgb;
  if (uBloom > 0.0) {
    vec3 halo = texture(uBloom0, uv).rgb * 0.42;
    halo += texture(uBloom1, uv).rgb * 0.3;
    halo += texture(uBloom2, uv).rgb * 0.18;
    halo += texture(uBloom3, uv).rgb * 0.1;
    light += halo * uBloom * (uLightMode > 0.5 ? 0.2 : 1.0);
  }
  light *= uDecode * uGlow * uPresence;

  if (uLightMode < 0.5 && uTopGlow > 0.0) {
    float aspect = uView.x / uView.y;
    vec2 q = vec2((uv.x - 0.5) * aspect, 1.04 - uv.y);
    float spread = 0.34 * max(aspect, 0.75);
    float core = exp(-q.x * q.x / (spread * spread) - q.y * q.y / 0.06);
    float halo = exp(-q.x * q.x / (3.6 * spread * spread) - q.y * q.y / 0.18);
    light += uTopColor * uTopGlow * (core * 0.85 + halo * 0.3) * uPresence;
  }

  vec3 lit = max(light, 0.0);
  vec3 mapped = sqrt(1.0 - exp(-1.3 * lit * lit / (lit + 0.025)));
  float peak = max(mapped.r, max(mapped.g, mapped.b));

  float mask = uOpacity;
  float edge = uFade * 0.5;
  if (edge > 0.0) {
    mask *= smootherstep01(uv.x / edge) * smootherstep01((1.0 - uv.x) / edge);
    mask *= smootherstep01(uv.y / edge) * smootherstep01((1.0 - uv.y) / edge);
  }
  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;

  if (uLightMode > 0.5) {
    float coverage = clamp(smoothstep(0.0, 0.5, peak) * mask * 0.94 + grain, 0.0, 1.0);
    vec3 chroma = sqrt(clamp(lit / max(max(lit.r, max(lit.g, lit.b)), 1e-6), 0.0, 1.0));
    chroma = pow(chroma, vec3(1.35));
    chroma /= max(max(chroma.r, max(chroma.g, chroma.b)), 1e-4);
    float saturation = 1.0 - min(chroma.r, min(chroma.g, chroma.b));
    chroma = mix(vec3(0.3), chroma, smoothstep(0.08, 0.35, saturation));
    outColor = vec4(chroma * coverage, coverage);
  } else {
    vec3 color = clamp(mapped + grain, 0.0, 1.0) * mask;
    outColor = vec4(color, max(color.r, max(color.g, color.b)));
  }
}`;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const compile = (gl, type, source) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    const error = gl.getShaderInfoLog(shader);
    console.warn('Lightfall shader compile failed:', error);
    gl.deleteShader(shader);
    return null;
  };

  const link = (gl, fragmentSource) => {
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return null;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, 'aPosition');
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('Lightfall program link failed:', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return null;
    }
    const uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i);
      if (info) uniforms[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(program, info.name);
    }
    return { program, uniforms };
  };

  /**
   * Initializes a Lightfall WebGL2 instance inside a target DOM container.
   * @param {HTMLElement|string} target Container element or CSS selector.
   * @param {Object} [options] Custom configuration.
   * @returns {Object|null} Controller with destroy(), wake(), setOptions().
   */
  function initLightfall(target, options = {}) {
    // Skip WebGL entirely on mobile devices — CSS fallback gradient handles background
    const isMobile = window.matchMedia?.('(max-width: 991.98px)').matches;
    if (isMobile) {
      return null; // CSS handles mobile background via .cs-lightfall-container display:none
    }

    const container = typeof target === 'string' ? document.querySelector(target) : target;
    if (!container) return null;

    let canvas = container.querySelector('canvas.lightfall-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'lightfall-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      container.appendChild(canvas);
    }

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance'
    });

    if (!gl) {
      console.info('WebGL2 is not supported in this environment; Lightfall skipped.');
      return null;
    }

    const floatTargets = !!gl.getExtension('EXT_color_buffer_float');
    const streakProgram = link(gl, STREAKS);
    const downProgram = link(gl, DOWNSAMPLE);
    const blurProgram = link(gl, BLUR);
    const compositeProgram = link(gl, COMPOSITE);
    if (!streakProgram || !downProgram || !blurProgram || !compositeProgram) return null;

    const buffer = gl.createBuffer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const format = floatTargets ? gl.RGBA16F : gl.RGBA8;
    const encode = floatTargets ? 1 : 0.25;
    const createTarget = () => ({ texture: null, framebuffer: gl.createFramebuffer(), width: 0, height: 0 });
    const scene = createTarget();
    const levels = Array.from({ length: BLOOM_LEVELS }, () => [createTarget(), createTarget()]);

    const allocate = (t, width, height) => {
      if (t.texture && t.width === width && t.height === height) return;
      if (t.texture) gl.deleteTexture(t.texture);
      t.texture = gl.createTexture();
      t.width = width;
      t.height = height;
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.texture, 0);
    };

    const pass = (t, program) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.framebuffer : null);
      gl.viewport(0, 0, t ? t.width : canvas.width, t ? t.height : canvas.height);
      gl.useProgram(program.program);
      return program.uniforms;
    };

    const bind = (unit, texture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    };

    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const colorCache = new Map();
    const toRgb = value => {
      if (colorCache.has(value)) return colorCache.get(value);
      let rgb = [1, 1, 1];
      if (probe) {
        probe.clearRect(0, 0, 1, 1);
        probe.fillStyle = '#ffffff';
        probe.fillStyle = value;
        probe.fillRect(0, 0, 1, 1);
        const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
        rgb = [r / 255, g / 255, b / 255];
      }
      colorCache.set(value, rgb);
      return rgb;
    };
    const toLinear = value => toRgb(value).map(channel => channel * channel);

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const palette = new Float32Array(MAX_COLORS * 3);
    const pointer = { x: 0, y: 0, inside: false, held: false };

    let s = {};
    function updateSettings(opts) {
      s = {
        colors: (Array.isArray(opts.colors) && opts.colors.length ? opts.colors : ['#ffffff']).slice(0, MAX_COLORS).map(String),
        backgroundColor: String(opts.backgroundColor ?? '#94a3b8'),
        speed: opts.speed ?? 0.3,
        streakCount: Math.round(clamp(opts.streakCount ?? 2, 1, 16)),
        streakWidth: Math.max(0.05, opts.streakWidth ?? 0.8),
        streakLength: Math.max(0.05, opts.streakLength ?? 1),
        glow: Math.max(0, opts.glow ?? 1),
        density: opts.density ?? 0.6,
        twinkle: clamp(opts.twinkle ?? 0.3, 0, 1),
        zoom: Math.max(0.1, opts.zoom ?? 3),
        backgroundGlow: Math.max(0, opts.backgroundGlow ?? 0.1),
        headGlow: clamp(opts.headGlow ?? 0.6, 0, 1),
        depth: Math.max(0, opts.depth ?? 0.5),
        bloom: Math.max(0, opts.bloom ?? 0.35),
        opacity: clamp(opts.opacity ?? 1, 0, 1),
        mouseInteraction: opts.mouseInteraction !== false,
        mouseStrength: Math.max(0, opts.mouseStrength ?? 0.4),
        mouseRadius: Math.max(0.01, opts.mouseRadius ?? 0.45),
        mouseDampening: Math.max(0, opts.mouseDampening ?? 0.15),
        lens: clamp(opts.lens ?? 0.5, 0, 1),
        holdToWarp: opts.holdToWarp !== false,
        intro: opts.intro !== false,
        fade: clamp(opts.fade ?? 0, 0, 1),
        lightMode: !!opts.lightMode,
        paused: !!opts.paused,
        dpr: opts.dpr
      };
    }
    updateSettings(options);

    const state = {
      travel: 0,
      intro: s.intro && !reduce ? 0 : 1,
      mouseX: 0,
      mouseY: 0,
      lensX: 0,
      lensY: 0,
      touch: 0,
      warp: 0
    };

    let raf = 0;
    let last = 0;
    let visible = true;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const cssWidth = Math.max(1, container.clientWidth);
      const cssHeight = Math.max(1, container.clientHeight);
      gl.bindVertexArray(vao);
      allocate(scene, width, height);
      levels.forEach((pair, index) => {
        const levelWidth = Math.max(1, Math.round(cssWidth / 2 ** (index + 1)));
        const levelHeight = Math.max(1, Math.round(cssHeight / 2 ** (index + 1)));
        allocate(pair[0], levelWidth, levelHeight);
        allocate(pair[1], levelWidth, levelHeight);
      });

      const intro = state.intro;
      const presence = Math.min(1, intro * 2.2);
      const stretch = 1 + 5 * Math.pow(1 - intro, 2) + 2.5 * state.warp;
      const rings = Math.max(1, Math.floor(TAU * Math.max(s.density, 0.05) + 0.5));
      const period = TAU / rings;
      const clock = 9 + state.travel;

      const list = s.colors.map(toLinear);
      palette.fill(0);
      for (let i = 0; i < MAX_COLORS; i++) palette.set(list[Math.min(i, list.length - 1)], i * 3);

      const toScreenX = value => (2 * value - width) / width;
      const toScreenY = value => (2 * value - height) / width;

      const r = pass(scene, streakProgram);
      gl.uniform2f(r.uView, width, height);
      gl.uniform1f(r.uZoom, s.zoom);
      gl.uniform1f(r.uPhase, clock % (16 * period));
      gl.uniform1f(r.uTwinkleClock, clock % TAU);
      gl.uniform1f(r.uRings, rings);
      gl.uniform3fv(r.uColors, palette);
      gl.uniform1i(r.uColorCount, list.length);
      gl.uniform1i(r.uStreakCount, s.streakCount);
      gl.uniform1i(r.uColumns, s.streakWidth > 1 ? 2 : 1);
      gl.uniform1f(r.uWidth, 5e-4 * s.streakWidth);
      gl.uniform1f(r.uTail, 19 / (s.streakLength * stretch));
      gl.uniform1f(r.uTwinkle, s.twinkle);
      gl.uniform1f(r.uHead, s.headGlow);
      gl.uniform1f(r.uDepth, s.depth);
      gl.uniform4f(
        r.uMouse,
        toScreenX(state.mouseX),
        toScreenY(state.mouseY),
        s.mouseInteraction ? s.mouseStrength * state.touch : 0,
        s.mouseRadius
      );
      gl.uniform3f(
        r.uLens,
        toScreenX(state.lensX),
        toScreenY(state.lensY),
        s.mouseInteraction ? 0.5 * s.lens * state.touch : 0
      );
      gl.uniform1f(r.uLightMode, s.lightMode ? 1 : 0);
      gl.uniform1f(r.uEncode, encode);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (s.bloom > 0) {
        let source = scene;
        levels.forEach(([front, back]) => {
          const d = pass(front, downProgram);
          bind(0, source.texture);
          gl.uniform1i(d.uSource, 0);
          gl.uniform2f(d.uTarget, front.width, front.height);
          gl.uniform2f(d.uTexel, 1 / source.width, 1 / source.height);
          gl.uniform1f(d.uLimit, 4 * encode);
          gl.drawArrays(gl.TRIANGLES, 0, 3);

          let b = pass(back, blurProgram);
          bind(0, front.texture);
          gl.uniform1i(b.uSource, 0);
          gl.uniform2f(b.uTarget, back.width, back.height);
          gl.uniform2f(b.uStep, 1 / front.width, 0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);

          b = pass(front, blurProgram);
          bind(0, back.texture);
          gl.uniform1i(b.uSource, 0);
          gl.uniform2f(b.uTarget, front.width, front.height);
          gl.uniform2f(b.uStep, 0, 1 / back.height);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          source = front;
        });
      }

      const c = pass(null, compositeProgram);
      bind(0, scene.texture);
      gl.uniform1i(c.uScene, 0);
      levels.forEach(([front], index) => {
        bind(index + 1, front.texture);
        gl.uniform1i(c[`uBloom${index}`], index + 1);
      });
      gl.uniform2f(c.uView, width, height);
      gl.uniform1f(c.uDecode, 1 / encode);
      gl.uniform1f(c.uGlow, s.glow);
      gl.uniform1f(c.uBloom, s.bloom);
      gl.uniform1f(c.uPresence, presence);
      gl.uniform1f(c.uOpacity, s.opacity);
      gl.uniform1f(c.uFade, s.fade);
      gl.uniform1f(c.uLightMode, s.lightMode ? 1 : 0);
      gl.uniform3fv(c.uTopColor, toLinear(s.backgroundColor));
      gl.uniform1f(c.uTopGlow, s.backgroundGlow);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      for (let unit = BLOOM_LEVELS; unit >= 0; unit--) bind(unit, null);
    };

    const frame = now => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      if (!s.intro || reduce) state.intro = 1;
      else if (state.intro < 1) state.intro = Math.min(1, state.intro + dt / INTRO_SECONDS);

      const holding = s.holdToWarp && pointer.held && pointer.inside && !reduce;
      state.warp += ((holding ? 1 : 0) - state.warp) * (1 - Math.exp(-dt * (holding ? 2.2 : 1.6)));
      const rush = WARP_SPEED * Math.pow(1 - state.intro, 2) + 6 * state.warp;
      const running = !s.paused && !reduce;
      if (running) state.travel += dt * 0.1 * s.speed * (1 + rush);

      const ratio = canvas.width / Math.max(1, container.clientWidth);
      const targetX = pointer.x * ratio;
      const targetY = (container.clientHeight - pointer.y) * ratio;
      const engaged = s.mouseInteraction && pointer.inside && !reduce;
      if (engaged && state.touch < 0.01) {
        state.mouseX = targetX;
        state.mouseY = targetY;
        state.lensX = targetX;
        state.lensY = targetY;
      }
      const follow = s.mouseDampening > 0 ? 1 - Math.exp(-dt / s.mouseDampening) : 1;
      state.mouseX += (targetX - state.mouseX) * follow;
      state.mouseY += (targetY - state.mouseY) * follow;
      const lensFollow = 1 - Math.exp(-dt * 6);
      state.lensX += (targetX - state.lensX) * lensFollow;
      state.lensY += (targetY - state.lensY) * lensFollow;
      state.touch += ((engaged ? 1 : 0) - state.touch) * (1 - Math.exp(-dt * (engaged ? 4 : 2)));

      render();

      const settling = state.intro < 1 || state.warp > 0.001 || Math.abs((engaged ? 1 : 0) - state.touch) > 0.002;
      if ((running && s.speed !== 0) || settling) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const wake = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      const ratio = Math.min(s.dpr || window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      render();
      wake();
    };

    const locate = event => {
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      return { x, y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
    };

    const onPointerMove = event => {
      const point = locate(event);
      pointer.x = point.x;
      pointer.y = point.y;
      pointer.inside = point.inside;
      wake();
    };

    const onPointerDown = event => {
      const point = locate(event);
      if (!point.inside) return;
      pointer.x = point.x;
      pointer.y = point.y;
      pointer.inside = true;
      pointer.held = true;
      wake();
    };

    const onPointerUp = () => {
      pointer.held = false;
      wake();
    };

    const onPointerLeave = () => {
      pointer.inside = false;
      pointer.held = false;
      wake();
    };

    const onVisibility = () => {
      last = 0;
      wake();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const intersection = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) {
        last = 0;
        wake();
      }
    });
    intersection.observe(container);

    const onScroll = () => {
      pointer.held = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);

    resize();

    return {
      destroy: () => {
        cancelAnimationFrame(raf);
        resizeObserver.disconnect();
        intersection.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('scroll', onScroll);
        document.documentElement.removeEventListener('pointerleave', onPointerLeave);
        document.removeEventListener('visibilitychange', onVisibility);
        [scene, ...levels.flat()].forEach(t => {
          if (t.texture) gl.deleteTexture(t.texture);
          gl.deleteFramebuffer(t.framebuffer);
        });
        [streakProgram, downProgram, blurProgram, compositeProgram].forEach(item => gl.deleteProgram(item.program));
        gl.deleteBuffer(buffer);
        gl.deleteVertexArray(vao);
        if (!canvas.isConnected && !gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
      },
      wake,
      setOptions: newOpts => {
        updateSettings(newOpts);
        wake();
      }
    };
  }

  global.Lightfall = { init: initLightfall };
  global.initLightfall = initLightfall;
})(typeof window !== 'undefined' ? window : this);

  /* ==========================================================================
     2. GLOBAL NAVIGATION BAR & MOBILE DRAWER
     ========================================================================== */
  function getActiveRouteInfo() {
    const path = (window.location.pathname || '').toLowerCase();
    if (path.includes('contact')) {
      return { active: 'contact', brandTag: 'CONTACT' };
    }
    if (path.includes('certificat')) {
      return { active: 'certificates', brandTag: 'CERTIFICATIONS' };
    }
    const csRoute = findCaseStudyRoute(path);
    if (csRoute || path.includes('projects') || path.includes('case-study')) {
      const isCaseStudy = Boolean(csRoute || path.includes('case-study'));
      return {
        active: 'projects',
        brandTag: isCaseStudy ? 'CASE STUDY' : 'SELECTED PROJECTS'
      };
    }
    return { active: 'home', brandTag: 'UI/UX DESIGNER' };
  }

  function getNavbarHtml(routeInfo) {
    const { active, brandTag } = routeInfo;

    const isHome = active === 'home';
    const isProjects = active === 'projects';
    const isCertificates = active === 'certificates';
    const isContact = active === 'contact';

    return `
      <!-- ==================== TOP NAVIGATION BAR ==================== -->
      <header class="portfolio-topbar" id="portfolio-topbar" role="banner" aria-label="Global Top Navigation">
        <!-- Brand / Home Link -->
        <a href="/index.html" class="portfolio-brand" aria-label="Manav Tyagi UI/UX Designer Portfolio">
          <img src="/Images/logo/logo.svg" alt="Manav Tyagi Logo" decoding="async" />
          <span class="portfolio-brand-tag" id="nav-brand-tag">${brandTag}</span>
        </a>

        <!-- Central Global Navigation Links (Desktop Centered Dock) -->
        <nav class="portfolio-main-nav" aria-label="Primary Navigation">
          <a href="/index.html" class="portfolio-nav-item ${isHome ? 'active' : ''}" data-nav="home" ${isHome ? 'aria-current="page"' : ''}>
            <i class="bi bi-house-door-fill" aria-hidden="true"></i>
            <span>Home</span>
          </a>
          <a href="/projects.html" class="portfolio-nav-item ${isProjects ? 'active' : ''}" data-nav="projects" ${isProjects ? 'aria-current="page"' : ''}>
            <i class="bi bi-grid-3x3-gap-fill" aria-hidden="true"></i>
            <span>Projects</span>
          </a>
          <a href="/certificates.html" class="portfolio-nav-item ${isCertificates ? 'active' : ''}" data-nav="certificates" ${isCertificates ? 'aria-current="page"' : ''}>
            <i class="bi bi-patch-check-fill" aria-hidden="true"></i>
            <span>Certifications</span>
          </a>
          <a href="/contact.html" class="portfolio-nav-item ${isContact ? 'active' : ''}" data-nav="contact" ${isContact ? 'aria-current="page"' : ''}>
            <i class="bi bi-chat-heart-fill" aria-hidden="true"></i>
            <span>Contact</span>
          </a>
        </nav>

        <!-- Right Action Buttons: Download CV + Mobile Hamburger Toggle -->
        <div class="portfolio-top-actions">
          <a href="/manav-cv/manav-cv.pdf" download="Manav_Tyagi_CV.pdf" class="portfolio-btn portfolio-btn--primary" aria-label="Download CV as PDF">
            <i class="bi bi-file-earmark-arrow-down-fill" aria-hidden="true"></i>
            <span class="btn-text-cv">Download CV</span>
          </a>
          <button class="portfolio-mobile-toggle" id="portfolio-mobile-toggle" type="button" aria-label="Open Navigation Menu" aria-expanded="false" aria-controls="portfolio-mobile-drawer">
            <i class="bi bi-list" aria-hidden="true"></i>
          </button>
        </div>
      </header>

      <!-- ==================== MOBILE NAVIGATION DRAWER (SLIDES FROM RIGHT) ==================== -->
      <div class="portfolio-drawer-overlay" id="portfolio-drawer-overlay" aria-hidden="true"></div>
      <aside class="portfolio-mobile-drawer" id="portfolio-mobile-drawer" role="dialog" aria-modal="true" aria-label="Navigation Menu" inert>
        <!-- Drawer Header -->
        <div class="drawer-header">
          <div class="drawer-brand">
            <img src="/Images/logo/logo.svg" alt="Manav Tyagi Logo" class="drawer-logo" decoding="async" />
            <div class="drawer-identity">
              <span class="drawer-name">MANAV TYAGI</span>
              <span class="drawer-role">UI/UX DESIGNER</span>
            </div>
          </div>
          <button class="drawer-close-btn" id="drawer-close-btn" type="button" aria-label="Close navigation menu">
            <i class="bi bi-x-lg" aria-hidden="true"></i>
          </button>
        </div>

        <!-- Drawer Body -->
        <div class="drawer-body">
          <!-- Availability Beacon -->
          <div class="drawer-status-box">
            <span class="sidebar-status-beacon">
              <span class="sidebar-status-ping"></span>
              <span class="sidebar-status-dot"></span>
            </span>
            <span class="drawer-status-text">AVAILABLE FOR ROLES &amp; FREELANCE</span>
          </div>

          <!-- Navigation Links -->
          <div class="drawer-nav-section-title">NAVIGATION MENU</div>
          <nav class="drawer-nav-list" aria-label="Mobile Drawer Navigation">
            <a href="/index.html" class="drawer-nav-link ${isHome ? 'active' : ''}" data-nav="home" ${isHome ? 'aria-current="page"' : ''}>
              <div class="drawer-link-icon"><i class="bi bi-house-door-fill" aria-hidden="true"></i></div>
              <div class="drawer-link-content">
                <span class="drawer-link-title">Home</span>
                <span class="drawer-link-desc">Overview, Experience &amp; Skills</span>
              </div>
              <span class="drawer-link-tag">BIO</span>
            </a>

            <a href="/projects.html" class="drawer-nav-link ${isProjects ? 'active' : ''}" data-nav="projects" ${isProjects ? 'aria-current="page"' : ''}>
              <div class="drawer-link-icon"><i class="bi bi-grid-3x3-gap-fill" aria-hidden="true"></i></div>
              <div class="drawer-link-content">
                <span class="drawer-link-title">Projects</span>
                <span class="drawer-link-desc">5 Production UX Case Studies</span>
              </div>
              <span class="drawer-link-tag">WORK</span>
            </a>

            <a href="/certificates.html" class="drawer-nav-link ${isCertificates ? 'active' : ''}" data-nav="certificates" ${isCertificates ? 'aria-current="page"' : ''}>
              <div class="drawer-link-icon"><i class="bi bi-patch-check-fill" aria-hidden="true"></i></div>
              <div class="drawer-link-content">
                <span class="drawer-link-title">Certifications</span>
                <span class="drawer-link-desc">Google &amp; IBM Credentials</span>
              </div>
              <span class="drawer-link-tag">CREDS</span>
            </a>

            <a href="/contact.html" class="drawer-nav-link ${isContact ? 'active' : ''}" data-nav="contact" ${isContact ? 'aria-current="page"' : ''}>
              <div class="drawer-link-icon"><i class="bi bi-chat-heart-fill" aria-hidden="true"></i></div>
              <div class="drawer-link-content">
                <span class="drawer-link-title">Contact</span>
                <span class="drawer-link-desc">Email, Phone &amp; LinkedIn — India &amp; NJ</span>
              </div>
              <span class="drawer-link-tag">HELLO</span>
            </a>
          </nav>

          <!-- Action CTA -->
          <div class="drawer-cta-wrap">
            <a href="/manav-cv/manav-cv.pdf" download="Manav_Tyagi_CV.pdf" class="drawer-btn-download">
              <i class="bi bi-file-earmark-arrow-down-fill" aria-hidden="true"></i>
              <span>Download Full CV (PDF)</span>
            </a>
          </div>

          <!-- Direct Connect & Social Links -->
          <div class="drawer-footer">
            <div class="drawer-footer-title">DIRECT CHANNELS</div>
            <a href="mailto:contact@manavportfolio.in" class="drawer-contact-line">
              <i class="bi bi-envelope-fill" aria-hidden="true"></i>
              <span>contact@manavportfolio.in</span>
            </a>
            <div class="drawer-social-row">
              <a href="https://www.linkedin.com/in/manavtyagi0606/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn Profile" class="drawer-social-btn">
                <i class="bi bi-linkedin" aria-hidden="true"></i>
              </a>
              <a href="https://github.com/Manav9495" target="_blank" rel="noopener noreferrer" aria-label="GitHub Profile" class="drawer-social-btn">
                <i class="bi bi-github" aria-hidden="true"></i>
              </a>
            </div>
          </div>
        </div>
      </aside>
    `;
  }

  function setupDrawerListeners() {
    const toggleBtn = document.getElementById('portfolio-mobile-toggle');
    const drawer = document.getElementById('portfolio-mobile-drawer');
    const overlay = document.getElementById('portfolio-drawer-overlay');
    const closeBtn = document.getElementById('drawer-close-btn');

    if (!toggleBtn || !drawer || !overlay) return;

    function openDrawer() {
      drawer.removeAttribute('inert');
      drawer.classList.add('is-open');
      overlay.classList.add('is-open');
      toggleBtn.setAttribute('aria-expanded', 'true');
      document.body.classList.add('drawer-scroll-locked');
      if (window.__csLenis) window.__csLenis.stop();
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }

    function closeDrawer() {
      drawer.classList.remove('is-open');
      overlay.classList.remove('is-open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      drawer.setAttribute('inert', '');
      document.body.classList.remove('drawer-scroll-locked');
      if (window.__csLenis) window.__csLenis.start();
      toggleBtn.focus({ preventScroll: true });
    }

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = drawer.classList.contains('is-open');
      if (isOpen) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeDrawer();
      });
    }

    overlay.addEventListener('click', () => {
      closeDrawer();
    });

    // Close on navigation link click
    const drawerLinks = drawer.querySelectorAll('.drawer-nav-link, .drawer-btn-download');
    drawerLinks.forEach((link) => {
      link.addEventListener('click', () => {
        closeDrawer();
      });
    });

    // Escape key handling
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        closeDrawer();
      }
    });

    // Swipe right to dismiss gesture
    let startX = 0;
    let startY = 0;
    drawer.addEventListener('touchstart', (e) => {
      startX = e.changedTouches[0].clientX;
      startY = e.changedTouches[0].clientY;
    }, { passive: true });

    drawer.addEventListener('touchend', (e) => {
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const diffX = endX - startX;
      const diffY = Math.abs(endY - startY);
      // If dragged right by > 60px and horizontal movement is dominant
      if (diffX > 60 && diffX > diffY) {
        closeDrawer();
      }
    }, { passive: true });
  }

  function mountNavbar() {
    const placeholder = document.getElementById('navbar-placeholder');
    if (!placeholder) return false;
    if (placeholder.dataset.mounted === 'true') return true;
    placeholder.dataset.mounted = 'true';

    const routeInfo = getActiveRouteInfo();
    const tempContainer = document.createElement('div');
    tempContainer.innerHTML = getNavbarHtml(routeInfo).trim();

    const fragment = document.createDocumentFragment();
    while (tempContainer.firstChild) {
      fragment.appendChild(tempContainer.firstChild);
    }

    placeholder.replaceWith(fragment);
    setupDrawerListeners();
    window.dispatchEvent(new CustomEvent('navbarMounted', { detail: routeInfo }));
    return true;
  }

  window.mountCommonNavbar = mountNavbar;
  mountWithObserver(mountNavbar);

  document.addEventListener('click', (e) => {
    const homeLink = e.target.closest('a[data-nav="home"]');
    if (homeLink) {
      const p = (window.location.pathname || '').toLowerCase();
      if (p === '/' || p.endsWith('/index.html') || p.endsWith('/')) {
        if (window.scrollY > 10) {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (window.history && window.history.replaceState) {
            window.history.replaceState(null, '', '/index.html');
          }
        }
      }
    }
  });

  /* ==========================================================================
     3. GLOBAL BREADCRUMBS TRAIL
     ========================================================================== */
  function toRelativeHref(rawUrl) {
    if (!rawUrl) return '/';
    try {
      const parsed = new URL(rawUrl, 'https://manavportfolio.in');
      return parsed.pathname || '/';
    } catch (_) {
      return '/';
    }
  }

  function getTrailFromJsonLd() {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (let i = 0; i < scripts.length; i += 1) {
      try {
        const parsed = JSON.parse(scripts[i].textContent || '{}');
        const graph = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
        for (let j = 0; j < graph.length; j += 1) {
          const entity = graph[j];
          if (entity && entity['@type'] === 'BreadcrumbList' && Array.isArray(entity.itemListElement) && entity.itemListElement.length) {
            return entity.itemListElement.map((entry, idx) => ({
              name: entry.name || 'Page',
              href: toRelativeHref(entry.item),
              isHome: idx === 0 && (entry.name || '').toLowerCase() === 'home'
            }));
          }
        }
      } catch (_) {
        // Continue scanning next JSON-LD block
      }
    }
    return null;
  }

  function getBreadcrumbTrail() {
    const path = (window.location.pathname || '/').toLowerCase();
    const cs = findCaseStudyRoute(path);
    if (cs) {
      return [
        { name: 'Home', href: '/', isHome: true },
        { name: 'Case Studies', href: '/projects.html' },
        { name: cs.name, href: cs.href }
      ];
    }
    if (path.includes('project')) {
      return [
        { name: 'Home', href: '/', isHome: true },
        { name: 'Projects', href: '/projects.html' }
      ];
    }
    if (path.includes('certificat')) {
      return [
        { name: 'Home', href: '/', isHome: true },
        { name: 'Certifications', href: '/certificates.html' }
      ];
    }
    if (path.includes('contact')) {
      return [
        { name: 'Home', href: '/', isHome: true },
        { name: 'Contact', href: '/contact.html' }
      ];
    }
    const schemaTrail = getTrailFromJsonLd();
    if (schemaTrail && schemaTrail.length) return schemaTrail;
    return [{ name: 'Home', href: '/', isHome: true }];
  }

  function getBreadcrumbsHtml() {
    const trail = getBreadcrumbTrail();
    const itemsHtml = trail.map((item, index) => {
      const isLast = index === trail.length - 1;
      const ariaCurrent = isLast ? ' aria-current="page"' : '';
      const linkClass = isLast ? 'portfolio-breadcrumb-link is-current' : 'portfolio-breadcrumb-link';
      const iconHtml = item.isHome
        ? '<i class="bi bi-house-door-fill portfolio-breadcrumb-home-icon" aria-hidden="true"></i>'
        : '';
      return `
        <li class="portfolio-breadcrumb-item">
          <a href="${escapeHtml(item.href)}" class="${linkClass}"${ariaCurrent}>
            ${iconHtml}<span class="portfolio-breadcrumb-text">${escapeHtml(item.name)}</span>
          </a>
        </li>
      `;
    }).join('');
    return `
      <nav class="portfolio-breadcrumbs" aria-label="Breadcrumbs">
        <ol class="portfolio-breadcrumbs-list">
          ${itemsHtml}
        </ol>
      </nav>
    `;
  }

  function mountBreadcrumbs() {
    const placeholder = document.getElementById('breadcrumbs-placeholder');
    if (!placeholder) return false;
    if (placeholder.dataset.mounted === 'true') return true;
    placeholder.dataset.mounted = 'true';

    const temp = document.createElement('div');
    temp.innerHTML = getBreadcrumbsHtml().trim();
    const navEl = temp.firstElementChild;
    if (!navEl) return false;

    placeholder.replaceWith(navEl);
    window.dispatchEvent(new CustomEvent('breadcrumbsMounted'));
    return true;
  }

  window.mountCommonBreadcrumbs = mountBreadcrumbs;
  mountWithObserver(mountBreadcrumbs);

  /* ==========================================================================
     4. GLOBAL FOOTER BAR
     ========================================================================== */
  function getLeftGraffitiSvg() {
    return `
      <svg class="portfolio-footer-graffiti-svg" viewBox="0 0 170 46" fill="none"
        xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="gf-left-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="var(--text-primary)" stop-opacity="0.95" />
            <stop offset="52%" stop-color="var(--accent-hover)" stop-opacity="0.95" />
            <stop offset="100%" stop-color="var(--accent-color)" stop-opacity="0.9" />
          </linearGradient>
        </defs>

        <!-- Spray aerosol splatter & mist backdrop -->
        <circle cx="24" cy="24" r="14" fill="var(--accent-color)" opacity="0.12" />
        <circle cx="112" cy="18" r="11" fill="var(--accent-color)" opacity="0.09" />
        <circle cx="8" cy="14" r="1.4" fill="var(--accent-color)" opacity="0.7" />
        <circle cx="14" cy="9" r="0.9" fill="var(--text-primary)" opacity="0.55" />
        <circle cx="64" cy="7" r="1.2" fill="var(--accent-color)" opacity="0.6" />
        <circle cx="136" cy="11" r="1.3" fill="var(--accent-color)" opacity="0.65" />
        <circle cx="145" cy="16" r="0.8" fill="var(--text-primary)" opacity="0.5" />
        <circle cx="152" cy="28" r="1.1" fill="var(--accent-color)" opacity="0.45" />

        <!-- 3-Peak Graffiti Crown Accent -->
        <path d="M19 14 L22 5 L28 11 L35 3 L40 12 L47 6 L46 15 Z"
          fill="var(--accent-color)" opacity="0.92" />
        <path d="M20 14 L22.5 6 L28 11.5 L35 4 L40 12.2 L46.5 7"
          stroke="var(--text-primary)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" opacity="0.85" />

        <!-- Wildstyle Tag Offset Drop Shadow Layer -->
        <g transform="translate(2, 2)" opacity="0.45">
          <path d="M12 33 L18 17 L27 27 L37 15 L34 32 M41 31 L50 15 L56 31 M44 25 L55 24 M61 31 L67 16 L76 30 L82 15 M86 31 L95 15 L101 31 M89 25 L100 24 M106 16 L112 31 L122 15"
            stroke="#000000" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
        </g>

        <!-- Primary Brush Calligraphic Tag "MANAV" -->
        <path d="M12 33 L18 17 L27 27 L37 15 L34 32 M41 31 L50 15 L56 31 M44 25 L55 24 M61 31 L67 16 L76 30 L82 15 M86 31 L95 15 L101 31 M89 25 L100 24 M106 16 L112 31 L122 15"
          stroke="url(#gf-left-grad)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
        <!-- Inner Crisp White Marker Highlight -->
        <path d="M13 32 L18.5 18 L27 26.5 L36.5 16 M42 30 L50 16.5 M62 30 L67.5 17.5 L76 29 M87 30 L95 16.5 M106.5 17 L112 29.5 L121 16.5"
          stroke="var(--text-primary)" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round" opacity="0.72" />

        <!-- Kinetic Swoosh + Arrow Tail -->
        <path d="M6 38 C42 35, 92 34, 152 36 L144 32 M152 36 L145 40"
          stroke="var(--accent-color)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9" />
        <path d="M18 37 C56 35, 96 34.5, 134 35.5"
          stroke="var(--text-primary)" stroke-width="0.8" stroke-linecap="round" opacity="0.5" />

        <!-- Paint Drips -->
        <path d="M34 32 V39 M76 31 V41 M112 32 V37"
          stroke="var(--accent-color)" stroke-width="1.9" stroke-linecap="round" opacity="0.85" />
        <circle cx="34" cy="42.2" r="1.2" fill="var(--accent-color)" opacity="0.8" />
        <circle cx="76" cy="43.8" r="1.3" fill="var(--accent-color)" opacity="0.85" />
      </svg>
    `;
  }

  function getRightGraffitiSvg() {
    return `
      <svg class="portfolio-footer-graffiti-svg" viewBox="0 0 170 46" fill="none"
        xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="gf-right-grad" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="var(--text-primary)" stop-opacity="0.95" />
            <stop offset="48%" stop-color="var(--accent-hover)" stop-opacity="0.95" />
            <stop offset="100%" stop-color="var(--accent-color)" stop-opacity="0.9" />
          </linearGradient>
        </defs>

        <!-- Spray aerosol splatter & mist backdrop -->
        <circle cx="140" cy="22" r="14" fill="var(--accent-color)" opacity="0.12" />
        <circle cx="62" cy="24" r="11" fill="var(--accent-color)" opacity="0.09" />
        <circle cx="16" cy="27" r="1.1" fill="var(--accent-color)" opacity="0.55" />
        <circle cx="24" cy="14" r="1.4" fill="var(--accent-color)" opacity="0.65" />
        <circle cx="34" cy="10" r="0.8" fill="var(--text-primary)" opacity="0.5" />
        <circle cx="96" cy="7" r="1.2" fill="var(--accent-color)" opacity="0.6" />
        <circle cx="155" cy="9" r="1.3" fill="var(--accent-color)" opacity="0.7" />
        <circle cx="161" cy="15" r="0.9" fill="var(--text-primary)" opacity="0.5" />

        <!-- Inward Kinetic Arrow Swoosh -->
        <path d="M164 36 C126 33, 76 34, 18 36 L26 32 M18 36 L25 40"
          stroke="var(--accent-color)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9" />
        <path d="M148 35 C110 33.5, 72 34, 34 35.5"
          stroke="var(--text-primary)" stroke-width="0.8" stroke-linecap="round" opacity="0.5" />

        <!-- Wildstyle Drop Shadow Layer -->
        <g transform="translate(2, 2)" opacity="0.45">
          <path d="M46 15 L44 28 C44 32, 54 32, 56 26 L58 15 M65 15 L63 31 M73 32 L85 13 M92 15 L90 28 C90 32, 100 32, 102 26 L104 15 M111 15 L125 31 M126 15 L110 31 M136 17 L142 13 M146 21 L153 16"
            stroke="#000000" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
        </g>

        <!-- Primary Brush Calligraphic Tag "UI/UX" + Spark Stripes -->
        <path d="M46 15 L44 28 C44 32, 54 32, 56 26 L58 15 M65 15 L63 31 M73 32 L85 13 M92 15 L90 28 C90 32, 100 32, 102 26 L104 15 M111 15 L125 31 M126 15 L110 31"
          stroke="url(#gf-right-grad)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
        <!-- Sharp Lightning / Graffiti Flare Accents -->
        <path d="M135 19 L144 10 L141 18 L151 12 M138 26 L154 22"
          stroke="var(--accent-color)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" opacity="0.92" />
        <!-- Inner Crisp White Marker Highlight -->
        <path d="M46.5 16 L45 27.5 M65 16 L63.5 30 M74 31 L84.5 14 M92.5 16 L91 27.5 M112 16 L124 30 M125 16 L111 30"
          stroke="var(--text-primary)" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round" opacity="0.72" />

        <!-- Starburst Tag Accent -->
        <path d="M34 19 L36 13 L38 19 L44 21 L38 23 L36 29 L34 23 L28 21 Z"
          fill="var(--text-primary)" opacity="0.78" />

        <!-- Paint Drips -->
        <path d="M63 32 V39 M102 30 V40 M125 32 V37"
          stroke="var(--accent-color)" stroke-width="1.9" stroke-linecap="round" opacity="0.85" />
        <circle cx="63" cy="42.2" r="1.1" fill="var(--accent-color)" opacity="0.8" />
        <circle cx="102" cy="43.2" r="1.3" fill="var(--accent-color)" opacity="0.85" />
      </svg>
    `;
  }

  function getFooterHtml() {
    return `
      <!-- ==================== FIXED GLOBAL FOOTER BAR ==================== -->
      <footer class="portfolio-footerbar" id="portfolio-footerbar" role="contentinfo" aria-label="Site Footer">
        <!-- Left Zone: Custom Graffiti Tag -->
        <div class="portfolio-footer-graffiti portfolio-footer-graffiti--left" aria-hidden="true">
          ${getLeftGraffitiSvg()}
        </div>

        <!-- Center Zone: Liquid Glass Centered Copyright Capsule -->
        <div class="portfolio-footer-copy-pill">
          <span class="portfolio-footer-dot" aria-hidden="true"></span>
          <p class="portfolio-footer-copy-text">
            &copy; 2023&ndash;2026 <strong>MANAV TYAGI</strong><span class="portfolio-footer-meta-ext"> &bull; UI/UX Designer &bull; All Rights Reserved</span>
          </p>
        </div>

        <!-- Right Zone: Custom Graffiti Tag -->
        <div class="portfolio-footer-graffiti portfolio-footer-graffiti--right" aria-hidden="true">
          ${getRightGraffitiSvg()}
        </div>
      </footer>
    `;
  }

  function mountFooter() {
    const placeholder = document.getElementById('footer-placeholder');
    if (!placeholder) return false;
    if (placeholder.dataset.mounted === 'true') return true;
    placeholder.dataset.mounted = 'true';

    const temp = document.createElement('div');
    temp.innerHTML = getFooterHtml().trim();
    const footerEl = temp.firstElementChild;
    if (!footerEl) return false;

    placeholder.replaceWith(footerEl);
    window.dispatchEvent(new CustomEvent('footerMounted'));
    return true;
  }

  window.mountCommonFooter = mountFooter;
  mountWithObserver(mountFooter);

  /* ==========================================================================
     5. SIDEBAR NAVIGATION HOVERCARD POPOVER
     ========================================================================== */
  // Section registries for each page
  const pageRegistries = {
    index: {
      '#section-profile': {
        num: '00',
        badge: 'BIO & OVERVIEW',
        tag: 'ABOUT MANAV',
        title: 'Profile & UI/UX Philosophy',
        desc: 'UI/UX Designer with 3.5 years experience designing scalable SaaS, FinTech, AI & enterprise software.',
        image: '/Images/profile/manav-portrait.webp',
        ctaText: 'Jump to Profile',
        target: '/index.html#section-profile'
      },
      '#section-experience': {
        num: '01',
        badge: 'CAREER HISTORY',
        tag: '3.5 YRS EXP',
        title: 'Professional Experience',
        desc: 'Track record across Techfleek, BharatEarns, and Ayushi Elevators delivering SaaS, FinTech, and B2B platforms.',
        image: '/Images/logo/index-hero-img.webp',
        ctaText: 'View Experience',
        target: '/index.html#section-experience'
      },
      '#section-skills': {
        num: '02',
        badge: 'EXPERTISE',
        tag: 'CORE ARSENAL',
        title: 'Skills, Tools & Design Stack',
        desc: 'UX research, information architecture, Figma design systems, responsive UI and developer handoff.',
        image: '/Images/img-case-study/Task-flow-AI/Taskflow AI — Enterprise Productivity Dashboard.webp',
        ctaText: 'Inspect Skill Matrix',
        target: '/index.html#section-skills'
      },
      '#section-projects': {
        num: '03',
        badge: 'SELECTED WORK',
        tag: '5 CASE STUDIES',
        title: 'Selected UX Case Studies',
        desc: '5 deep-dive product architectures: Ayushi Elevators, Canopy Paws, DKSS Legal, Manav A.I., & Taskflow AI.',
        image: '/Images/img-case-study/banner/ayushi-banner.webp',
        ctaText: 'Explore Projects Page',
        target: '/projects.html'
      },
      '/projects.html': {
        num: '03',
        badge: 'SELECTED WORK',
        tag: '5 CASE STUDIES',
        title: 'Selected UX Case Studies',
        desc: '5 deep-dive product architectures: Ayushi Elevators, Canopy Paws, DKSS Legal, Manav A.I., & Taskflow AI.',
        image: '/Images/img-case-study/banner/ayushi-banner.webp',
        ctaText: 'Explore Projects Page',
        target: '/projects.html'
      },
      '#section-education': {
        num: '04',
        badge: 'CREDENTIALS',
        tag: 'GOOGLE & IBM',
        title: 'Education & Certifications',
        desc: 'B.Tech Computer Science background paired with verified Google UI/UX & IBM enterprise certifications.',
        image: '/Images/Certifications/Google UX Design.webp',
        ctaText: 'View Certifications',
        target: '/certificates.html'
      },
      '/certificates.html': {
        num: '04',
        badge: 'CREDENTIALS',
        tag: 'GOOGLE & IBM',
        title: 'Education & Certifications',
        desc: 'B.Tech Computer Science background paired with verified Google UI/UX & IBM enterprise certifications.',
        image: '/Images/Certifications/Google UX Design.webp',
        ctaText: 'View Certifications',
        target: '/certificates.html'
      },
      '#section-references': {
        num: '05',
        badge: 'REFERENCES',
        tag: 'VERIFIED',
        title: 'References & Endorsements',
        desc: 'Reference notes from Techfleek, BharatEarns, Ayushi Elevators, and DSK Legal on shipped design work.',
        image: '/Images/Testimonials/a-k-tyagi.webp',
        ctaText: 'View References',
        target: '/index.html#section-references'
      },
      '#section-contact': {
        num: '06',
        badge: 'DIRECT CONNECT',
        tag: 'AVAILABLE',
        title: 'Contact & Direct Channels',
        desc: 'Email, phone, and LinkedIn channels to discuss 2026 roles and design collaborations.',
        image: '/Images/profile/manav-portrait.webp',
        ctaText: 'Get in Touch',
        target: '/index.html#section-contact'
      }
    },
    ayushi: {
      '#section-hero': {
        num: '01',
        badge: 'FULL OVERVIEW',
        tag: 'INDUSTRIAL B2B',
        title: 'Ayushi Elevators B2B Platform',
        desc: 'Interactive 3D configurator, cabin specs, and lead capture architecture with +140% lead surge.',
        image: '/Images/img-case-study/banner/ayushi-banner.webp',
        ctaText: 'Jump to Overview',
        target: '#section-hero'
      },
      '#section-problem-outcome': {
        num: '02',
        badge: 'PROBLEM & OUTCOME',
        tag: 'CHALLENGE',
        title: 'Offline Fragmentation Bottleneck',
        desc: '45-minute manual quoting cycle, fragmented catalog sheets, and technical UX barriers.',
        image: '/Images/img-case-study/ayushi/ayushi-home-page.webp',
        ctaText: 'Read Challenge',
        target: '#section-problem-outcome'
      },
      '#section-design-breakdown': {
        num: '03',
        badge: 'DESIGN SOLUTIONS',
        tag: 'WALKTHROUGH',
        title: 'Interactive 3D Cabin Configurator',
        desc: 'Step-by-step visual configuration workflow, material selectors, and instant PDF quotation.',
        image: '/Images/img-case-study/ayushi/services-page-design.webp',
        ctaText: 'Explore Walkthrough',
        target: '#section-design-breakdown'
      },
      '#section-design-system': {
        num: '04',
        badge: 'DESIGN SYSTEM',
        tag: 'TOKENS',
        title: 'Industrial High-Contrast Tokens',
        desc: 'Industrial high-contrast typography, accessibility compliance (WCAG AAA), and reusable UI tokens.',
        image: '/Images/img-case-study/ayushi/nav.webp',
        ctaText: 'Inspect Design System',
        target: '#section-design-system'
      },
      '#section-results': {
        num: '05',
        badge: 'RESULTS & IMPACT',
        tag: 'ROI',
        title: 'Quantitative Business Lift',
        desc: '+140% lead surge, quoting reduced from 45m to 3.2m, and verified leadership testimonials.',
        image: '/Images/img-case-study/ayushi/contact-ayushi.webp',
        ctaText: 'See Verified Impact',
        target: '#section-results'
      }
    },
    canopy: {
      '#section-hero': {
        num: '01',
        badge: 'FULL OVERVIEW',
        tag: 'MOBILE APP',
        title: 'Canopy Paws Mobile UX',
        desc: 'On-demand dog walking ecosystem with live GPS tracking, telemetry, and community pack hub.',
        image: '/Images/img-case-study/banner/canopy-paws-banner.webp',
        ctaText: 'Jump to Overview',
        target: '#section-hero'
      },
      '#section-problem-outcome': {
        num: '02',
        badge: 'PROBLEM & OUTCOME',
        tag: 'SAFETY & TRUST',
        title: 'High Anxiety & Trust Deficit',
        desc: 'Resolving owner anxiety with unvetted strangers and walkers juggling reactive leashes.',
        image: '/Images/img-case-study/Canopy-paws/first-time-user-welcome-dashboard.webp',
        ctaText: 'Read Challenge',
        target: '#section-problem-outcome'
      },
      '#section-design-breakdown': {
        num: '03',
        badge: 'DESIGN SOLUTIONS',
        tag: 'WALKTHROUGH',
        title: 'One-Handed Walk Command Center',
        desc: 'Live GPS route drawing, instant milestone tagging (pee/poo/hydration), and safety alerts.',
        image: '/Images/img-case-study/Canopy-paws/live_walk_tracker.webp',
        ctaText: 'Explore Walkthrough',
        target: '#section-design-breakdown'
      },
      '#section-design-system': {
        num: '04',
        badge: 'DESIGN SYSTEM',
        tag: 'CANINE TOKENS',
        title: 'Outdoor Sunlight-Readable UI',
        desc: 'Outdoor sunlight-readable contrast, 48px touch targets, and calming botanical sage palette.',
        image: '/Images/img-case-study/Canopy-paws/community_feed.webp',
        ctaText: 'Inspect Design System',
        target: '#section-design-system'
      },
      '#section-results': {
        num: '05',
        badge: 'RESULTS & IMPACT',
        tag: 'METRICS',
        title: 'Verified Performance ROI',
        desc: '99.2% GPS precision, 32+ custom mobile screens, and 4.9-star pet owner rating.',
        image: '/Images/img-case-study/Canopy-paws/walk_completed.webp',
        ctaText: 'See Verified Impact',
        target: '#section-results'
      }
    },
    dsk: {
      '#section-hero': {
        num: '01',
        badge: 'FULL OVERVIEW',
        tag: 'LEGAL PORTAL',
        title: 'DKSS Legal Web Redesign',
        desc: 'Practice area matrix, senior attorney credentials, and high-trust consultation portal.',
        image: '/Images/img-case-study/banner/dkss-banner.webp',
        ctaText: 'Jump to Overview',
        target: '#section-hero'
      },
      '#section-problem-outcome': {
        num: '02',
        badge: 'PROBLEM & OUTCOME',
        tag: 'HIGH-STAKES UX',
        title: 'Legacy Friction & Jargon',
        desc: 'Overcoming legacy legal jargon, low mobile inquiries, and slow partner discovery.',
        image: '/Images/img-case-study/dsk-legal/dsk-landing-page.webp',
        ctaText: 'Read Challenge',
        target: '#section-problem-outcome'
      },
      '#section-design-breakdown': {
        num: '03',
        badge: 'DESIGN SOLUTIONS',
        tag: 'WALKTHROUGH',
        title: 'Practice Area Matrix & Handoff',
        desc: 'Case-matched attorney matching, secure consultation intake, and credential verification.',
        image: '/Images/img-case-study/dsk-legal/dsk-practice-main.webp',
        ctaText: 'Explore Walkthrough',
        target: '#section-design-breakdown'
      },
      '#section-design-system': {
        num: '04',
        badge: 'DESIGN SYSTEM',
        tag: 'TRUST PALETTE',
        title: 'Authoritative Enterprise Tokens',
        desc: 'Deep navy and warm ivory palette, authoritative typography, and encrypted UI badges.',
        image: '/Images/img-case-study/dsk-legal/dsk-about-section.webp',
        ctaText: 'Inspect Design System',
        target: '#section-design-system'
      },
      '#section-results': {
        num: '05',
        badge: 'RESULTS & IMPACT',
        tag: 'CLIENT LIFT',
        title: 'Verified Engagement Growth',
        desc: '+185% retained client inquiries, 68% mobile engagement lift, and partner endorsement.',
        image: '/Images/img-case-study/dsk-legal/dsk-contact-page.webp',
        ctaText: 'See Verified Impact',
        target: '#section-results'
      }
    },
    manavAi: {
      '#section-hero': {
        num: '01',
        badge: 'FULL OVERVIEW',
        tag: 'LOCAL AI',
        title: 'Manav A.I. Private Assistant',
        desc: '100% on-device private conversational LLM workstation with zero cloud telemetry.',
        image: '/Images/img-case-study/banner/manav-ai-banner.webp',
        ctaText: 'Jump to Overview',
        target: '#section-hero'
      },
      '#section-problem-outcome': {
        num: '02',
        badge: 'PROBLEM & OUTCOME',
        tag: 'PRIVACY RISK',
        title: 'Cloud Leakage & Latency Barriers',
        desc: 'Eliminating enterprise IP leakage and latency by hosting local weights on personal silicon.',
        image: '/Images/img-case-study/manav-ai/home-screen.webp',
        ctaText: 'Read Challenge',
        target: '#section-problem-outcome'
      },
      '#section-design-breakdown': {
        num: '03',
        badge: 'DESIGN SOLUTIONS',
        tag: 'WALKTHROUGH',
        title: 'Air-Gapped Neural Workspace',
        desc: 'Live model switcher (Llama 3 / Mistral), local vector memory, and streaming code sandbox.',
        image: '/Images/img-case-study/manav-ai/chat-1.webp',
        ctaText: 'Explore Walkthrough',
        target: '#section-design-breakdown'
      },
      '#section-design-system': {
        num: '04',
        badge: 'DESIGN SYSTEM',
        tag: 'DARK NEURAL',
        title: 'Dark Terminal Aesthetic & Tokens',
        desc: 'Obsidian dark workspace, monospace telemetry readouts, and token-streaming indicators.',
        image: '/Images/img-case-study/manav-ai/model-seting.webp',
        ctaText: 'Inspect Design System',
        target: '#section-design-system'
      },
      '#section-results': {
        num: '05',
        badge: 'RESULTS & IMPACT',
        tag: 'PERFORMANCE',
        title: 'Local Silicon Adoption',
        desc: 'Zero cloud egress, 120ms token latency, and 100% private developer adoption.',
        image: '/Images/img-case-study/manav-ai/coding-exp.webp',
        ctaText: 'See Verified Impact',
        target: '#section-results'
      }
    },
    taskflowAi: {
      '#section-hero': {
        num: '01',
        badge: 'FULL OVERVIEW',
        tag: 'AI SAAS',
        title: 'Taskflow AI Productivity Workspace',
        desc: 'Unified 10-module local-first AI workspace combining tasks, projects, meetings, and Manav.AI.',
        image: '/Images/img-case-study/banner/task-flow-ai-banner.webp',
        ctaText: 'Jump to Overview',
        target: '#section-hero'
      },
      '#section-problem-outcome': {
        num: '02',
        badge: 'PROBLEM & OUTCOME',
        tag: 'WORKFLOW',
        title: 'Fragmented Tool Sprawl & Privacy',
        desc: 'Consolidating disconnected task boards, meeting notes, and cloud AI risks into one workspace.',
        image: '/Images/img-case-study/Task-flow-AI/Taskflow AI — Projects.webp',
        ctaText: 'Read Challenge',
        target: '#section-problem-outcome'
      },
      '#section-design-breakdown': {
        num: '03',
        badge: 'DESIGN SOLUTIONS',
        tag: 'WALKTHROUGH',
        title: '10 Integrated Workspace Modules',
        desc: 'Embedded Manav.AI assistant, meeting-to-action extraction, and role-based perspectives.',
        image: '/Images/img-case-study/Task-flow-AI/Taskflow AI — AI Assistant.webp',
        ctaText: 'Explore Walkthrough',
        target: '#section-design-breakdown'
      },
      '#section-design-system': {
        num: '04',
        badge: 'DESIGN SYSTEM',
        tag: 'WORKSPACE UI',
        title: 'Emerald & Navy Workspace Tokens',
        desc: 'Clean light workspace surfaces, high-contrast status indicators, and modular card hierarchy.',
        image: '/Images/img-case-study/Task-flow-AI/Taskflow AI — Calendar.webp',
        ctaText: 'Inspect Design System',
        target: '#section-design-system'
      },
      '#section-results': {
        num: '05',
        badge: 'RESULTS & IMPACT',
        tag: 'SYSTEM VISION',
        title: 'System Thinking & Roadmap',
        desc: '15+ high-fidelity screens across Employee, Admin, and CEO role perspectives.',
        image: '/Images/img-case-study/Task-flow-AI/Taskflow AI — Meetings Hub.webp',
        ctaText: 'See System Outcomes',
        target: '#section-results'
      }
    },
    projects: {
      '#section-intro': {
        num: '00',
        badge: 'ARCHIVE OVERVIEW',
        tag: 'CASE STUDIES',
        title: 'Selected Case Studies Archive',
        desc: 'Curated UI/UX case studies spanning enterprise B2B configurators, FinTech systems, mobile UX, LegalTech, and local AI.',
        image: '/Images/img-case-study/banner/ayushi-banner.webp',
        ctaText: 'Inspect Archive Intro',
        target: '#section-intro'
      },
      '#proj-ayushi': {
        num: '01',
        badge: 'B2B CPQ',
        tag: 'ELEVATORS',
        title: 'Ayushi Elevators Platform',
        desc: 'Interactive 3D configurator, cabin specs, and lead capture architecture with +140% lead surge.',
        image: '/Images/img-case-study/banner/ayushi-banner.webp',
        ctaText: 'View Case Study',
        target: '/case-study/ayushi-elevators.html'
      },
      '#proj-canopy': {
        num: '02',
        badge: 'MOBILE UX',
        tag: 'GEOLOCATION',
        title: 'Canopy Paws Mobile App',
        desc: 'Real-time GPS tracker, pet safety telemetry, and high-contrast mobile design system.',
        image: '/Images/img-case-study/banner/canopy-paws-banner.webp',
        ctaText: 'View Case Study',
        target: '/case-study/canopy-paws.html'
      },
      '#proj-dsk': {
        num: '03',
        badge: 'LEGALTECH',
        tag: 'PORTAL',
        title: 'DKSS Legal Practice Hub',
        desc: 'B2B client portal, automated consultation booking, and high-trust accessibility compliance.',
        image: '/Images/img-case-study/banner/dkss-banner.webp',
        ctaText: 'View Case Study',
        target: '/case-study/dsk-legal.html'
      },
      '#proj-manav-ai': {
        num: '04',
        badge: 'LOCAL AI',
        tag: 'PRIVATE ASSISTANT',
        title: 'Manav A.I. System Interface',
        desc: 'Local-first private AI assistant, hardware telemetry monitors, and sub-100ms response UX.',
        image: '/Images/img-case-study/banner/manav-ai-banner.webp',
        ctaText: 'View Case Study',
        target: '/case-study/manav-ai.html'
      },
      '#proj-taskflow-ai': {
        num: '06',
        badge: 'AI SAAS',
        tag: 'WORKSPACE',
        title: 'Taskflow AI Workspace',
        desc: 'Conceptual 10-module local-first AI productivity platform with contextual Manav.AI companion.',
        image: '/Images/img-case-study/banner/task-flow-ai-banner.webp',
        ctaText: 'View Case Study',
        target: '/case-study/taskflow-ai.html'
      },
      '#proj-selected-fintech': {
        num: '07',
        badge: 'FINTECH UX',
        tag: '42 SCREENS · 5 EXAMPLES',
        title: 'Selected FinTech Work',
        desc: 'Re-imagined, home-grown FinTech examples crafted around areas Manav worked on at BharatEarns — LendFlow (5), FinPulse CRM (12), Loan API (9), Credit API (8), and Insurance API (8).',
        image: '/Images/img-case-study/banner/selected-fintech-work.webp',
        ctaText: 'View Case Study',
        target: '/case-study/selected-fintech-work.html'
      }
    },
    selectedFintech: {
      '#section-hero': {
        num: '01',
        badge: 'HOME-GROWN EXAMPLES',
        tag: '42 SCREENS',
        title: 'Selected FinTech Work — Re-imagined Product Examples',
        desc: 'Re-imagined, home-grown visual examples crafted from scratch around only the fintech work areas I worked on at BharatEarns.',
        image: '/Images/img-case-study/banner/selected-fintech-work.webp',
        ctaText: 'Inspect Overview',
        target: '#section-hero'
      },
      '#example-lendflow': {
        num: '02',
        badge: 'EXAMPLE 01',
        tag: '5 SCREENS',
        title: 'LendFlow Enterprise Platform',
        desc: 'Home-grown interactive slider exploring command overview, leads pipeline, underwriting queue, lending schemes, and 8-step wizard.',
        image: '/Images/img-case-study/baharat-earns/lendSphere-enterprise/lend-flow-loan-application.webp',
        ctaText: 'Explore LendFlow Slider',
        target: '#example-lendflow'
      },
      '#example-finpulse': {
        num: '03',
        badge: 'EXAMPLE 02',
        tag: '12 SCREENS',
        title: 'FinPulse CRM Multi-Product Suite',
        desc: '12-screen re-imagined FinTech CRM covering loan pipelines, credit card programs, insurance workflows, unified KYC audit, and API cost governance.',
        image: '/Images/img-case-study/baharat-earns/fen-plus/fin-pulse-dashbourd.webp',
        ctaText: 'Explore FinPulse Slider',
        target: '#example-finpulse'
      },
      '#example-loan-api': {
        num: '04',
        badge: 'EXAMPLE 03',
        tag: '9 SCREENS',
        title: 'Loan API Form Builder',
        desc: '9-screen re-imagined JSON schema-to-form builder with invalid config recovery, loading/error runtime states, application summaries, raw JSON, API logs, and webhooks.',
        image: '/Images/img-case-study/baharat-earns/loan-api-json-response-img/valid-json-form-preview.webp',
        ctaText: 'Explore Loan API Slider',
        target: '#example-loan-api'
      },
      '#example-credit-api': {
        num: '05',
        badge: 'EXAMPLE 04',
        tag: '8 SCREENS',
        title: 'Credit Card API Form Builder',
        desc: '8-screen home-grown JSON Schema Draft 2020-12 credit card builder covering live preview states, 503 timeout recovery, summary dossier, raw JSON, and split Log Inspector.',
        image: '/Images/img-case-study/baharat-earns/credit-api-json-response-img/credit-card-application-builder.webp',
        ctaText: 'Explore Credit API Slider',
        target: '#example-credit-api'
      },
      '#example-insurance-api': {
        num: '06',
        badge: 'EXAMPLE 05',
        tag: '8 SCREENS',
        title: 'Insurance API Form Builder',
        desc: '8-screen re-imagined FormFlow Studio insurance builder pairing insurance-schema.json coverage controls with 102 runtime states, 503 recovery, summary, raw JSON, and webhook logs.',
        image: '/Images/img-case-study/baharat-earns/insurance-api-json-response-img/insurance-application-builder.webp',
        ctaText: 'Explore Insurance API Slider',
        target: '#example-insurance-api'
      },
      '#section-system-summary': {
        num: '07',
        badge: 'ARCHITECTURE',
        tag: 'SCOPE BOUNDARY',
        title: 'Re-imagined Home-Grown System Logic',
        desc: 'Consistent token hierarchy, tabular numerals, BRE states, recoverable API UX, and payload observability built solely around work areas I worked on.',
        image: '/Images/img-case-study/baharat-earns/lendSphere-enterprise/lend-flow-loan-application-Step-1.webp',
        ctaText: 'Read System Notes',
        target: '#section-system-summary'
      }
    },
    certificates: {
      '#section-intro': {
        num: '00',
        badge: 'CREDENTIALS ARCHIVE',
        tag: 'CREDLY VERIFIED',
        title: 'Certifications & Academic Foundation',
        desc: 'Computer Science degrees paired with verified Google UX, Google IT Support, IBM, and Python specializations.',
        image: '/Images/Certifications/Google UX Design.webp',
        ctaText: 'Inspect Credentials Intro',
        target: '#section-intro'
      },
      '#cert-bundle-ux': {
        num: '01',
        badge: 'GOOGLE SPECIALIZATION',
        tag: '7 COURSES',
        title: 'Google UX Design Professional',
        desc: 'Rigorous 7-course specialization covering design thinking, user research, wireframes, Figma, and usability.',
        image: '/Images/Certifications/Google UX Design.webp',
        ctaText: 'Inspect UX Credential',
        target: '#cert-bundle-ux'
      },
      '#cert-bundle-support': {
        num: '02',
        badge: 'GOOGLE SPECIALIZATION',
        tag: '5 COURSES',
        title: 'Google IT Support Professional',
        desc: 'Networking, operating systems, system administration, and enterprise security fundamentals.',
        image: '/Images/Certifications/Google IT Support.webp',
        ctaText: 'Inspect IT Credential',
        target: '#cert-bundle-support'
      },
      '#cert-bundle-ibm': {
        num: '03',
        badge: 'IBM SPECIALIZATION',
        tag: 'DESIGN THINKING',
        title: 'IBM Full-Stack & React',
        desc: 'Front-end web development with React, microservices, cloud applications, and IBM design thinking.',
        image: '/Images/Certifications/IBM Full Stack.webp',
        ctaText: 'Inspect IBM Credential',
        target: '#cert-bundle-ibm'
      },
      '#cert-bundle-python': {
        num: '04',
        badge: 'GOOGLE SPECIALIZATION',
        tag: '6 COURSES',
        title: 'Google IT Automation with Python',
        desc: 'Python scripting, Git/GitHub version control, OS interaction, and configuration management.',
        image: '/Images/Certifications/google IT Automation with python.webp',
        ctaText: 'Inspect Python Credential',
        target: '#cert-bundle-python'
      },
      '#cert-bundle-ai': {
        num: '05',
        badge: 'GOOGLE AI & CLOUD',
        tag: 'AI ESSENTIALS',
        title: 'Google AI Essentials & Cloud',
        desc: 'Prompt engineering, generative AI workflows, cloud computing fundamentals, and responsible AI.',
        image: '/Images/Certifications/Google AI Essensials.webp',
        ctaText: 'Inspect AI Credential',
        target: '#cert-bundle-ai'
      },
      '#academic-degrees': {
        num: '06',
        badge: 'ACADEMIC DEGREES',
        tag: 'B.TECH CSE',
        title: 'Formal Engineering Degrees',
        desc: 'Bachelor of Technology (B.Tech CSE) from Monad University & Diploma in Engineering from BTEUP.',
        image: '/Images/about-ed/monad-eu.webp',
        ctaText: 'View Academic Degrees',
        target: '#academic-degrees'
      }
    },
    contact: {
      '#section-intro': {
        num: '00',
        badge: 'SAY HELLO',
        tag: 'OPEN TO ROLES',
        title: 'Contact Manav Tyagi',
        desc: 'UI/UX Designer based in Vasundhara, Ghaziabad, India (IST) and Township of Washington, NJ, USA.',
        image: '/Images/profile/manav-portrait.webp',
        ctaText: 'Get in Touch',
        target: '/contact.html#section-intro'
      },
      '#section-channels': {
        num: '01',
        badge: 'DIRECT CHANNELS',
        tag: 'FASTEST BY EMAIL',
        title: 'Email, Phone & LinkedIn',
        desc: 'contact@manavportfolio.in, +91 73031 57792, and LinkedIn — with one-tap copy for the email address.',
        image: '/Images/profile/manav-portrait.webp',
        ctaText: 'Open Channels',
        target: '/contact.html#section-channels'
      },
      '#section-faq': {
        num: '02',
        badge: 'QUICK ANSWERS',
        tag: 'FAQ',
        title: 'Frequently Asked Questions',
        desc: 'Availability, locations and time zones, the fastest contact channel, and what to include in a first message.',
        image: '/Images/profile/manav-portrait.webp',
        ctaText: 'Read the FAQ',
        target: '/contact.html#section-faq'
      }
    }
  };

  function getCurrentRegistry() {
    const path = (window.location.pathname || '').toLowerCase();
    const cs = findCaseStudyRoute(path);
    if (cs && pageRegistries[cs.registryKey]) return pageRegistries[cs.registryKey];
    if (path.includes('projects')) return pageRegistries.projects;
    if (path.includes('contact')) return pageRegistries.contact;
    if (path.includes('certificat')) return pageRegistries.certificates;
    return pageRegistries.index;
  }

  function initHovercard() {
    // Only mount on screens where fixed sidebar is visible (>= 992px)
    if (window.innerWidth < 992) return;

    const navLinks = document.querySelectorAll('#sidebar-nav .cs-nav-link');
    if (!navLinks.length) return;

    const registry = getCurrentRegistry();

    // Pre-cache preview images in memory for frame-1 instant rendering
    Object.values(registry).forEach(item => {
      if (item.image) {
        const pre = new Image();
        pre.src = item.image;
      }
    });

    // Create or locate the single floating hovercard element in DOM
    let card = document.getElementById('cs-nav-hovercard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'cs-nav-hovercard';
      card.setAttribute('role', 'tooltip');
      card.setAttribute('aria-hidden', 'true');
      card.innerHTML = `
        <div class="cs-hovercard-media">
          <img src="" alt="Section Preview" class="cs-hovercard-img" decoding="async" />
          <span class="cs-hovercard-tag-pill" id="cs-hovercard-tag">SECTION</span>
        </div>
        <div class="cs-hovercard-body">
          <div class="cs-hovercard-meta-row">
            <span class="cs-hovercard-num" id="cs-hovercard-num">00</span>
            <span class="cs-hovercard-badge" id="cs-hovercard-badge">BIO</span>
          </div>
          <h4 class="cs-hovercard-title" id="cs-hovercard-title">Section Title</h4>
          <p class="cs-hovercard-desc" id="cs-hovercard-desc">Section Description</p>
          <a href="#" class="cs-hovercard-btn" id="cs-hovercard-cta">
            <span id="cs-hovercard-btn-text">Explore Section</span>
            <i class="bi bi-arrow-right"></i>
          </a>
        </div>
      `;
      document.body.appendChild(card);
    }

    const imgEl = card.querySelector('.cs-hovercard-img');
    const tagEl = card.querySelector('#cs-hovercard-tag');
    const numEl = card.querySelector('#cs-hovercard-num');
    const badgeEl = card.querySelector('#cs-hovercard-badge');
    const titleEl = card.querySelector('#cs-hovercard-title');
    const descEl = card.querySelector('#cs-hovercard-desc');
    const ctaEl = card.querySelector('#cs-hovercard-cta');
    const btnTextEl = card.querySelector('#cs-hovercard-btn-text');

    let hideTimer = null;
    let activeLink = null;

    function showCardForLink(link) {
      if (window.innerWidth < 992) return;

      const rawHref = link.getAttribute('href') || '';
      const hash = rawHref.includes('#') ? '#' + rawHref.split('#')[1] : rawHref;
      const data = registry[rawHref] || registry[hash] || pageRegistries.index[rawHref] || pageRegistries.index[hash];
      if (!data) return;

      activeLink = link;
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }

      // Populate content
      imgEl.src = data.image;
      imgEl.alt = data.title;
      tagEl.textContent = data.tag;
      numEl.textContent = data.num;
      badgeEl.textContent = data.badge;
      titleEl.textContent = data.title;
      descEl.textContent = data.desc;
      btnTextEl.textContent = data.ctaText;
      ctaEl.setAttribute('href', data.target);

      // Position card adjacent to sidebar link
      const linkRect = link.getBoundingClientRect();
      const sidebar = document.querySelector('.cs-sidebar');
      const sidebarRect = sidebar ? sidebar.getBoundingClientRect() : { right: 360 };

      const cardHeight = card.offsetHeight || 315;
      const viewportH = window.innerHeight;

      // Position horizontally: right of sidebar + 14px gap
      const leftPos = Math.round(sidebarRect.right + 14);

      // Position vertically: align center with link, clamped within viewport bounds
      const linkCenterY = linkRect.top + (linkRect.height / 2);
      let topPos = Math.round(linkCenterY - (cardHeight / 2));

      // Viewport safety margin (topbar height 72px + 12px, bottom 16px)
      const minTop = 84;
      const maxTop = viewportH - cardHeight - 16;
      topPos = Math.max(minTop, Math.min(topPos, maxTop));

      // Calculate arrow indicator Y relative to card
      const arrowRelY = Math.round(Math.max(24, Math.min(linkCenterY - topPos, cardHeight - 24)));
      card.style.setProperty('--hovercard-arrow-y', `${arrowRelY}px`);

      card.style.left = `${leftPos}px`;
      card.style.top = `${topPos}px`;

      card.classList.add('is-active');
      card.setAttribute('aria-hidden', 'false');
    }

    function scheduleHideCard() {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        card.classList.remove('is-active');
        card.setAttribute('aria-hidden', 'true');
        activeLink = null;
      }, 250);
    }

    // Bind link events
    navLinks.forEach(link => {
      link.addEventListener('mouseenter', () => showCardForLink(link));
      link.addEventListener('mouseleave', scheduleHideCard);
      link.addEventListener('focus', () => showCardForLink(link));
      link.addEventListener('blur', scheduleHideCard);

      // Close when clicking link
      link.addEventListener('click', () => {
        card.classList.remove('is-active');
        card.setAttribute('aria-hidden', 'true');
      });
    });

    // Keep card alive when cursor enters it (safe transit)
    card.addEventListener('mouseenter', () => {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    });

    card.addEventListener('mouseleave', scheduleHideCard);

    // Dismiss on clicking CTA
    ctaEl.addEventListener('click', () => {
      card.classList.remove('is-active');
      card.setAttribute('aria-hidden', 'true');
    });

    // Global keyboard accessibility: dismiss on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && card.classList.contains('is-active')) {
        card.classList.remove('is-active');
        card.setAttribute('aria-hidden', 'true');
        if (activeLink) activeLink.focus();
      }
    });

    // Dismiss on window resize
    window.addEventListener('resize', () => {
      if (window.innerWidth < 992) {
        card.classList.remove('is-active');
      }
    }, { passive: true });

    // Auto-hover support for testing & preview via ?autohover=... query param
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const autoHover = urlParams.get('autohover');
      if (autoHover) {
        const trigger = () => {
          const targetLink = document.querySelector(`#sidebar-nav .cs-nav-link[href="#${autoHover}"]`);
          if (targetLink) showCardForLink(targetLink);
        };
        if (document.body && document.body.classList.contains('preloader-active')) {
          window.addEventListener('preloaderDismissed', () => {
            setTimeout(trigger, 1400);
          }, { once: true });
        } else {
          setTimeout(trigger, 500);
        }
      }
    } catch (_) { }
  }

  /* ==========================================================================
     6. GLOBAL UI CONTROLLERS
     ========================================================================== */
  const DEFAULT_LIGHTFALL_CONFIG = {
    colors: ['#ff5757', '#ff7070', '#ff3344', '#ff8a8a', '#e04848'],
    backgroundColor: '#200608',
    speed: 0.05,
    streakCount: 2,
    streakWidth: 0.45,
    twinkle: 0.25,
    backgroundGlow: 0.08,
    headGlow: 0.6,
    bloom: 0.22,
    mouseInteraction: false,
    holdToWarp: false,
    intro: true,
    streakLength: 1.0,
    density: 0.38,
    glow: 0.75,
    depth: 0.5,
    zoom: 3.0,
    fade: 0.1,
    opacity: 0.72,
    lightMode: false
  };

  function getScrollBehavior() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
  }

  function getHeaderOffset() {
    const styles = getComputedStyle(document.documentElement);
    const raw =
      styles.getPropertyValue('--portfolio-header-h') ||
      styles.getPropertyValue('--cs-navbar-h');
    const parsed = parseInt(raw, 10);
    return (isNaN(parsed) || parsed <= 0 ? 72 : parsed) + 20;
  }

  /* ── 1. Lightfall WebGL2 Backdrop ─────────────────────────────────────── */
  function initLightfallBackground() {
    const container = document.getElementById('cs-lightfall-bg');
    if (!container || typeof window.initLightfall !== 'function') return;

    const run = () => {
      if (container.dataset.lightfallInit === 'true') return;
      container.dataset.lightfallInit = 'true';
      window.initLightfall('#cs-lightfall-bg', DEFAULT_LIGHTFALL_CONFIG);
    };

    if (document.body && document.body.classList.contains('preloader-active')) {
      window.addEventListener('preloaderDismissed', run, { once: true });
    } else {
      run();
    }
  }

  /* ── 2. Copy Email to Clipboard ───────────────────────────────────────── */
  function initCopyEmail() {
    const copyBtns = document.querySelectorAll('#copy-email-btn, #contact-copy-email-btn, .copy-email-btn');
    if (!copyBtns.length) return;

    copyBtns.forEach((copyBtn) => {
      if (copyBtn.dataset.copyBound === 'true') return;
      copyBtn.dataset.copyBound = 'true';

      const icon = copyBtn.querySelector('i');
      const email = copyBtn.getAttribute('data-copy-email') || 'contact@manavportfolio.in';
      const setCopied = () => {
        if (icon) icon.className = 'bi bi-check2 text-accent';
        copyBtn.setAttribute('title', 'Copied to clipboard!');
        setTimeout(() => {
          if (icon) icon.className = 'bi bi-clipboard';
          copyBtn.setAttribute('title', 'Copy email address');
        }, 2200);
      };

      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(email);
          setCopied();
        } catch (_) {
          const textarea = document.createElement('textarea');
          textarea.value = email;
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
          setCopied();
        }
      });
    });
  }

  /* ── 3. Sidebar Scrollspy & Smooth Anchor Navigation ──────────────────── */
  function initSidebarScrollspy() {
    const sidebarNav = document.getElementById('sidebar-nav');
    if (!sidebarNav || sidebarNav.getAttribute('data-scrollspy') === 'custom') return;

    const navLinks = Array.from(sidebarNav.querySelectorAll('.cs-nav-link'));
    if (!navLinks.length) return;

    const observedTargets = [];
    const seenIds = new Set();

    navLinks.forEach((link) => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const target = document.getElementById(href.slice(1));
      if (target && !seenIds.has(target.id)) {
        seenIds.add(target.id);
        observedTargets.push(target);
      }
    });

    if (!observedTargets.length) return;

    const updateActiveLink = (activeId) => {
      navLinks.forEach((link) => {
        const matches = link.getAttribute('href') === '#' + activeId;
        link.classList.toggle('active', matches);
        link.setAttribute('aria-current', matches ? 'true' : 'false');
        const numSpan = link.querySelector('.cs-nav-num');
        if (numSpan) numSpan.classList.toggle('active-num', matches);
      });
    };

    if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('scroll-target-group: auto')) {
      const syncFromTargetCurrent = () => {
        const currentLink = sidebarNav.querySelector('a:target-current');
        const activeId = currentLink && currentLink.getAttribute('href')?.slice(1);
        if (activeId) updateActiveLink(activeId);
      };
      syncFromTargetCurrent();
      document.addEventListener('scrollend', syncFromTargetCurrent, { passive: true });
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              updateActiveLink(entry.target.id);
            }
          });
        },
        {
          root: null,
          rootMargin: '-80px 0px -55% 0px',
          threshold: 0
        }
      );

      observedTargets.forEach((section) => observer.observe(section));
    }
  }

  /* ── 3b. Lenis Inertial Smooth Scroll (mouse-wheel trigger) ──────────────
     Wheel input drives a lerped native scroll position, so the page keeps its
     real scrollbar/offsets (scrollspy, fixed sidebar/topbar, anchor math all
     keep working). Touch stays native (syncTouch off). Nested scrollers
     (sidebar, lightbox, drawer, dialogs, shelves) are exempt via `prevent`
     + data-lenis-prevent. Skipped entirely for reduced-motion users and when
     the CDN script failed to load — native scroll + CSS smooth anchors remain. */
  function initSmoothScroll() {
    if (window.__csSmoothScrollBound) return;
    window.__csSmoothScrollBound = true;

    if (typeof window.Lenis !== 'function') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    /* Touch devices keep native scrolling — no Lenis rAF loop, no scroll hijack */
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    document.querySelectorAll('.cs-sidebar').forEach((el) => {
      el.setAttribute('data-lenis-prevent', '');
    });

    const lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
      prevent: (node) =>
        !!(
          node &&
          node.closest &&
          node.closest('.cs-sidebar, .cs-lightbox, dialog, .portfolio-mobile-drawer, .apple-shelf-mode, [data-lenis-prevent]')
        )
    });

    smoothLenis = lenis;
    window.__csLenis = lenis;

    /* Drive Lenis from the GSAP ticker when GSAP + ScrollTrigger are present
       (case-study pages), otherwise from its own rAF loop (Lenis docs pattern). */
    if (window.gsap && window.ScrollTrigger) {
      lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }

    /* Hold scroll while the shutter preloader owns the page, release on dismiss */
    if (document.body && document.body.classList.contains('preloader-active')) {
      lenis.stop();
      window.addEventListener('preloaderDismissed', () => lenis.start(), { once: true });
    }
  }

  function initSmoothAnchorScroll() {
    if (window.__csSmoothAnchorBound) return;
    window.__csSmoothAnchorBound = true;

    document.addEventListener('click', (e) => {
      if (e.defaultPrevented) return;
      const anchor = e.target.closest('a[href^="#"]');
      if (!anchor) return;

      const href = anchor.getAttribute('href');
      if (!href || href === '#' || href === '#!') return;

      const targetId = href.slice(1);
      const target = document.getElementById(targetId);
      if (!target) return;

      e.preventDefault();
      const offset = getHeaderOffset();
      const targetTop = target.getBoundingClientRect().top + window.pageYOffset - offset;

      if (smoothLenis) {
        smoothLenis.scrollTo(target, { offset: -offset, duration: 1.15 });
      } else {
        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: getScrollBehavior()
        });
      }

      if (history.replaceState) {
        history.replaceState(null, null, '#' + targetId);
      }

      if (target.hasAttribute('tabindex')) {
        target.focus({ preventScroll: true });
      }
    });
  }

  /* ── 4. Case Study Suite (Unified Zoom Lightbox + Tech Filter + Design Deck) */
  window.initCaseStudyLightbox = function (items) {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox || !Array.isArray(items) || !items.length) return;

    let currentIndex = 0;
    let isZoomed = false;
    let wheelLock = false;
    let isProgrammaticScroll = false;
    let syncTimer = null;

    // Build unified Apple Liquid Glass lightbox DOM
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-labelledby', 'lightbox-title');
    lightbox.innerHTML = `
      <div class="cs-lightbox-glow" aria-hidden="true">
        <div class="cs-lightbox-glow-orb"></div>
      </div>
      <div class="cs-lightbox-panel" id="cs-lightbox-panel">
        <header class="cs-lightbox-header">
          <div class="cs-lightbox-header-left">
            <span class="cs-lightbox-caption-dot" aria-hidden="true"></span>
            <span class="cs-lightbox-title" id="lightbox-title"></span>
          </div>
          <div class="cs-lightbox-controls">
            <div class="cs-lightbox-mode-pill" role="tablist" aria-label="Image view mode">
              <button type="button" class="cs-lightbox-mode-btn active" id="lb-mode-fit" role="tab" aria-selected="true" title="Fit image to viewport">
                <i class="bi bi-aspect-ratio" aria-hidden="true"></i>
                <span>Fit</span>
              </button>
              <button type="button" class="cs-lightbox-mode-btn" id="lb-mode-scroll" role="tab" aria-selected="false" title="Zoom &amp; Scroll full image">
                <i class="bi bi-arrows-vertical" aria-hidden="true"></i>
                <span>Scroll</span>
              </button>
            </div>
            <span class="cs-lightbox-index" id="lightbox-index">01 / ${String(items.length).padStart(2, '0')}</span>
            <a id="lb-open-raw" href="#" target="_blank" rel="noopener noreferrer" class="cs-lightbox-nav-btn" title="Open full image in new tab" aria-label="Open full image in new tab">
              <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i>
            </a>
            <button type="button" class="cs-lightbox-close" id="lb-close-btn" aria-label="Close lightbox">
              <span>ESC</span>
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
        </header>

        <div class="cs-lightbox-body" id="cs-lightbox-body">
          <button type="button" class="cs-lightbox-side-btn cs-lightbox-side-btn--prev" id="lb-prev-btn" aria-label="Previous image" title="Previous (←)">
            <i class="bi bi-chevron-left" aria-hidden="true"></i>
          </button>

          <div class="cs-lightbox-track" id="cs-lightbox-track" tabindex="0" aria-label="Scrollable case study screenshots">
            ${items.map((item, idx) => `
              <div class="cs-lightbox-slide" data-lb-slide="${idx}">
                <div class="cs-lightbox-img-scroller">
                  <img
                    src="${escapeHtml(item.src)}"
                    alt="${escapeHtml(item.title || 'Case study figure')}"
                    class="cs-lightbox-slide-img"
                    decoding="async"
                    draggable="false"
                  />
                </div>
              </div>
            `).join('')}
          </div>

          <button type="button" class="cs-lightbox-side-btn cs-lightbox-side-btn--next" id="lb-next-btn" aria-label="Next image" title="Next (→)">
            <i class="bi bi-chevron-right" aria-hidden="true"></i>
          </button>
        </div>

        <nav class="cs-lightbox-thumbs-bar" aria-label="Select figure thumbnail">
          <div class="cs-lightbox-thumbs" id="cs-lightbox-thumbs">
            ${items.map((item, idx) => `
              <button type="button" class="cs-lightbox-thumb-btn${idx === 0 ? ' active' : ''}" data-lb-thumb="${idx}" title="${escapeHtml(item.title || '')}" aria-label="View figure ${idx + 1}">
                <img src="${escapeHtml(item.src)}" alt="" class="cs-lightbox-thumb-img" loading="lazy" decoding="async" />
                <span class="cs-lightbox-thumb-num">${String(idx + 1).padStart(2, '0')}</span>
              </button>
            `).join('')}
          </div>
        </nav>

        <footer class="cs-lightbox-footer">
          <div class="cs-lightbox-footer-meta">
            <div class="cs-lightbox-caption">
              <span class="cs-lightbox-caption-dot" aria-hidden="true"></span>
              <span id="lightbox-caption"></span>
            </div>
            <div class="cs-lightbox-tech" id="lightbox-tech"></div>
          </div>
          <div class="cs-lightbox-hint">
            <span>WHEEL / DRAG: SCROLL</span>
            <span>CLICK IMG: ZOOM</span>
            <span>←/→: NAV</span>
          </div>
        </footer>
      </div>
    `;

    const panel = document.getElementById('cs-lightbox-panel');
    const track = document.getElementById('cs-lightbox-track');
    const thumbsWrap = document.getElementById('cs-lightbox-thumbs');
    const thumbBtns = Array.from(thumbsWrap.querySelectorAll('.cs-lightbox-thumb-btn'));
    const slides = Array.from(track.querySelectorAll('.cs-lightbox-slide'));
    const slideImgs = Array.from(track.querySelectorAll('.cs-lightbox-slide-img'));
    const titleEl = document.getElementById('lightbox-title');
    const indexEl = document.getElementById('lightbox-index');
    const captionEl = document.getElementById('lightbox-caption');
    const techEl = document.getElementById('lightbox-tech');
    const rawLinkEl = document.getElementById('lb-open-raw');
    const prevBtn = document.getElementById('lb-prev-btn');
    const nextBtn = document.getElementById('lb-next-btn');
    const closeBtn = document.getElementById('lb-close-btn');
    const btnFit = document.getElementById('lb-mode-fit');
    const btnScroll = document.getElementById('lb-mode-scroll');

    function setZoomMode(zoomed) {
      isZoomed = !!zoomed;
      lightbox.classList.toggle('is-zoomed', isZoomed);
      btnFit.classList.toggle('active', !isZoomed);
      btnFit.setAttribute('aria-selected', !isZoomed ? 'true' : 'false');
      btnScroll.classList.toggle('active', isZoomed);
      btnScroll.setAttribute('aria-selected', isZoomed ? 'true' : 'false');

      const activeSlide = slides[currentIndex];
      if (activeSlide) {
        const scroller = activeSlide.querySelector('.cs-lightbox-img-scroller');
        if (scroller) scroller.scrollTop = 0;
      }
    }

    function syncMetadata(index) {
      currentIndex = ((index % items.length) + items.length) % items.length;
      const data = items[currentIndex];

      slideImgs.forEach((img, i) => {
        if (i === currentIndex) {
          img.id = 'lightbox-img';
        } else if (img.id === 'lightbox-img') {
          img.removeAttribute('id');
        }
      });

      titleEl.textContent = data.title || '';
      captionEl.textContent = data.caption || '';
      techEl.textContent = data.tech || '';
      indexEl.textContent =
        String(currentIndex + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
      if (rawLinkEl) rawLinkEl.href = data.src;

      thumbBtns.forEach((btn, i) => {
        const active = i === currentIndex;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-current', active ? 'true' : 'false');
      });

      const activeThumb = thumbBtns[currentIndex];
      if (activeThumb && lightbox.classList.contains('open')) {
        activeThumb.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }

    function goToSlide(index, smooth = true) {
      const targetIdx = ((index % items.length) + items.length) % items.length;
      syncMetadata(targetIdx);
      const targetSlide = slides[targetIdx];
      if (!targetSlide) return;

      isProgrammaticScroll = true;
      clearTimeout(syncTimer);
      track.scrollTo({
        left: targetSlide.offsetLeft,
        behavior: smooth ? 'smooth' : 'auto'
      });
      syncTimer = setTimeout(() => {
        isProgrammaticScroll = false;
      }, smooth ? 420 : 50);
    }

    window.openLightbox = function (index) {
      setZoomMode(false);
      lightbox.classList.add('open');
      document.body.style.overflow = 'hidden';
      if (window.__csLenis) window.__csLenis.stop();
      requestAnimationFrame(() => {
        goToSlide(index || 0, false);
        track.focus({ preventScroll: true });
      });
    };

    window.closeLightbox = function () {
      lightbox.classList.remove('open');
      document.body.style.overflow = '';
      if (window.__csLenis) window.__csLenis.start();
    };

    window.closeLightboxOnBackdrop = function (e) {
      if (e.target === lightbox || (e.target && e.target.classList.contains('cs-lightbox-glow'))) {
        window.closeLightbox();
      }
    };

    window.nextImage = function () {
      goToSlide(currentIndex + 1, true);
    };

    window.prevImage = function () {
      goToSlide(currentIndex - 1, true);
    };

    panel.addEventListener('click', (e) => e.stopPropagation());
    if (lightbox.dataset.lbBackdropBound !== 'true') {
      lightbox.dataset.lbBackdropBound = 'true';
      lightbox.addEventListener('click', (e) => window.closeLightboxOnBackdrop(e));
    }

    closeBtn.addEventListener('click', window.closeLightbox);
    prevBtn.addEventListener('click', window.prevImage);
    nextBtn.addEventListener('click', window.nextImage);
    btnFit.addEventListener('click', () => setZoomMode(false));
    btnScroll.addEventListener('click', () => setZoomMode(true));

    slideImgs.forEach((img) => {
      img.addEventListener('click', () => {
        setZoomMode(!isZoomed);
      });
    });

    thumbBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-lb-thumb'), 10);
        if (!isNaN(idx)) goToSlide(idx, true);
      });
    });

    track.addEventListener('scroll', () => {
      if (isProgrammaticScroll) return;
      const w = track.clientWidth || 1;
      const approxIdx = Math.round(track.scrollLeft / w);
      if (approxIdx !== currentIndex && approxIdx >= 0 && approxIdx < items.length) {
        syncMetadata(approxIdx);
      }
    }, { passive: true });

    track.addEventListener('wheel', (e) => {
      if (!lightbox.classList.contains('open')) return;

      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);

      if (isZoomed) {
        const scroller = slides[currentIndex]?.querySelector('.cs-lightbox-img-scroller');
        const canScrollY = scroller && scroller.scrollHeight > scroller.clientHeight + 2;
        if (canScrollY && absY >= absX) {
          return;
        }
      }

      const delta = absX > absY ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 18) return;

      e.preventDefault();
      if (wheelLock) return;
      wheelLock = true;
      goToSlide(delta > 0 ? currentIndex + 1 : currentIndex - 1, true);
      setTimeout(() => {
        wheelLock = false;
      }, 280);
    }, { passive: false });

    thumbsWrap.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        thumbsWrap.scrollLeft += e.deltaY;
      }
    }, { passive: false });

    if (!window.__csCaseLightboxKeyBound) {
      window.__csCaseLightboxKeyBound = true;
      document.addEventListener('keydown', (e) => {
        if (!lightbox.classList.contains('open')) return;
        if (e.key === 'Escape') {
          window.closeLightbox();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          window.nextImage();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          window.prevImage();
        } else if (e.key === '+' || e.key === '=') {
          btnScroll.click();
        } else if (e.key === '-' || e.key === '0') {
          btnFit.click();
        }
      });
    }

    syncMetadata(0);
  };

  function initTechFilter(cfg) {
    if (!cfg) return;
    const activeClass = cfg.activeClass || 'active';
    const dimOpacity = cfg.dimOpacity || '0.2';
    const dimFilter = cfg.dimFilter || 'grayscale(80%)';
    const filterNames = cfg.filterNames || null;
    const defaultIndicator = cfg.defaultIndicator || '';
    const activeIndicatorPrefix = cfg.activeIndicatorPrefix || 'FILTERED: ';
    const countLabel = cfg.countLabel || 'sections highlighted';

    window.setTechFilter = function (filter) {
      const items = document.querySelectorAll('.filterable-item');
      const buttons = document.querySelectorAll('.cs-filter-btn');
      const banner = document.getElementById('filter-banner');
      const bannerName = document.getElementById('filter-banner-name');
      const matchCount = document.getElementById('filter-match-count');
      const indicator = document.getElementById('filter-status-indicator');

      buttons.forEach((btn) => {
        const isActive = btn.getAttribute('data-filter') === filter;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });

      if (filter === 'all') {
        items.forEach((item) => {
          item.style.display = '';
          item.style.opacity = '1';
          item.style.filter = 'none';
        });
        if (banner) banner.classList.remove(activeClass);
        if (indicator && defaultIndicator) indicator.textContent = defaultIndicator;
        return;
      }

      let matches = 0;
      const needle = String(filter).toLowerCase();
      items.forEach((item) => {
        const techList = (item.getAttribute('data-tech') || '').toLowerCase();
        const isMatch = cfg.exactWordMatch
          ? techList.split(/\s+/).includes(needle)
          : techList.includes(needle);
        if (isMatch) {
          item.style.display = '';
          item.style.opacity = '1';
          item.style.filter = 'none';
          matches += 1;
        } else {
          item.style.opacity = dimOpacity;
          if (dimFilter) item.style.filter = dimFilter;
        }
      });

      const resolvedName = (filterNames && filterNames[filter]) || String(filter).toUpperCase();
      if (banner) banner.classList.add(activeClass);
      if (bannerName) bannerName.textContent = resolvedName;
      if (matchCount) {
        if (countLabel === 'MATCHING SECTION') {
          matchCount.textContent = `(${matches} MATCHING SECTION${matches === 1 ? '' : 'S'})`;
        } else {
          matchCount.textContent = `(${matches} ${countLabel})`;
        }
      }
      if (indicator) {
        indicator.textContent = `${activeIndicatorPrefix}${resolvedName}`;
      }
    };
  }

  function initDesignDeck() {
    const deckContainer = document.getElementById('csDesignDeck');
    if (!deckContainer || deckContainer.dataset.deckBound === 'true') return;
    deckContainer.dataset.deckBound = 'true';

    const tabs = deckContainer.querySelectorAll('.cs-deck-tab');
    const cards = deckContainer.querySelectorAll('.cs-split-card');
    const dots = deckContainer.querySelectorAll('.cs-deck-dot');
    const prevBtn = document.getElementById('csDeckPrev');
    const nextBtn = document.getElementById('csDeckNext');
    const counter = document.getElementById('csDeckCounter');

    const total = cards.length;
    if (!total) return;

    /* Accessibility: tab semantics for tabs + panels (markup stays button-based) */
    const tabsWrap = deckContainer.querySelector('.cs-deck-tabs-wrap');
    if (tabsWrap) tabsWrap.setAttribute('role', 'tablist');
    tabs.forEach((tab, idx) => {
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
      tab.tabIndex = idx === 0 ? 0 : -1;
    });
    cards.forEach((card, idx) => {
      /* Keep native article semantics; the tablist owns navigation, panels own content. */
      card.removeAttribute('role');
      const cardTitle = card.querySelector('.cs-card-title');
      if (cardTitle) card.setAttribute('aria-label', cardTitle.textContent.trim());
      /* Image priority: active slide high, the rest low until stepped to */
      const img = card.querySelector('.cs-media-frame img');
      if (img) img.fetchPriority = idx === 0 ? 'high' : 'low';
    });
    dots.forEach((dot, idx) => {
      if (!dot.hasAttribute('aria-label')) dot.setAttribute('aria-label', 'Go to slide ' + (idx + 1));
      dot.setAttribute('role', 'button');
      dot.tabIndex = 0;
    });

    let activeIndex = 0;
    let isTransitioning = false;
    let wheelDebounceTimer = null;

    function setCard(newIndex) {
      if (newIndex < 0 || newIndex >= total || newIndex === activeIndex) return;
      activeIndex = newIndex;

      cards.forEach((card, idx) => card.classList.toggle('active', idx === activeIndex));
      tabs.forEach((tab, idx) => {
        tab.classList.toggle('active', idx === activeIndex);
        tab.setAttribute('aria-selected', idx === activeIndex ? 'true' : 'false');
        tab.tabIndex = idx === activeIndex ? 0 : -1;
      });
      dots.forEach((dot, idx) => dot.classList.toggle('active', idx === activeIndex));

      /* Preload the next slide's screenshot so transitions never flash empty */
      const nextCard = cards[activeIndex + 1];
      if (nextCard) {
        const nextImg = nextCard.querySelector('.cs-media-frame img');
        if (nextImg && !nextImg.complete) nextImg.fetchPriority = 'high';
      }

      if (tabs[activeIndex]) {
        tabs[activeIndex].scrollIntoView({
          behavior: getScrollBehavior(),
          inline: 'nearest',
          block: 'nearest'
        });
      }

      if (counter) {
        counter.innerHTML =
          String(activeIndex + 1).padStart(2, '0') +
          ' <span style="opacity: 0.4;">/ ' +
          String(total).padStart(2, '0') +
          '</span>';
      }

      if (prevBtn) prevBtn.disabled = activeIndex === 0;
      if (nextBtn) nextBtn.disabled = activeIndex === total - 1;
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const idx = parseInt(tab.getAttribute('data-card-index'), 10);
        if (!isNaN(idx)) setCard(idx);
      });
    });

    dots.forEach((dot) => {
      function activateDot() {
        const idx = parseInt(dot.getAttribute('data-index'), 10);
        if (!isNaN(idx)) setCard(idx);
      }
      dot.addEventListener('click', activateDot);
      dot.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activateDot();
        }
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => setCard(activeIndex - 1));
      prevBtn.disabled = activeIndex === 0;
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => setCard(activeIndex + 1));
    }

    /* Horizontal wheel / trackpad swipe steps the deck; vertical wheel keeps
       scrolling the page (no scroll trapping over the deck, Lenis-friendly) */
    deckContainer.addEventListener(
      'wheel',
      (e) => {
        if (isTransitioning) return;
        const deltaX = e.deltaX;
        const deltaY = e.deltaY;
        if (Math.abs(deltaX) <= Math.abs(deltaY) || Math.abs(deltaX) <= 25) return;
        if (deltaX > 0 && activeIndex < total - 1) {
          e.preventDefault();
          setCard(activeIndex + 1);
        } else if (deltaX < 0 && activeIndex > 0) {
          e.preventDefault();
          setCard(activeIndex - 1);
        } else {
          return;
        }
        isTransitioning = true;
        clearTimeout(wheelDebounceTimer);
        wheelDebounceTimer = setTimeout(() => {
          isTransitioning = false;
        }, 420);
      },
      { passive: false }
    );

    let touchStartX = 0;
    let touchStartY = 0;
    deckContainer.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches && e.touches[0]) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      },
      { passive: true }
    );

    deckContainer.addEventListener(
      'touchend',
      (e) => {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const deltaX = e.changedTouches[0].clientX - touchStartX;
        const deltaY = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
          if (deltaX < 0 && activeIndex < total - 1) setCard(activeIndex + 1);
          else if (deltaX > 0 && activeIndex > 0) setCard(activeIndex - 1);
        }
      },
      { passive: true }
    );

    let isHovered = false;
    deckContainer.addEventListener('mouseenter', () => {
      isHovered = true;
    });
    deckContainer.addEventListener('mouseleave', () => {
      isHovered = false;
    });

    document.addEventListener('keydown', (e) => {
      if (!isHovered) return;
      if (e.key === 'ArrowRight' && activeIndex < total - 1) setCard(activeIndex + 1);
      else if (e.key === 'ArrowLeft' && activeIndex > 0) setCard(activeIndex - 1);
    });

    /* Tabs: Arrow/Home/End keys move focus + selection (roving tabindex) */
    tabs.forEach((tab, idx) => {
      tab.addEventListener('keydown', (e) => {
        let target = null;
        if (e.key === 'ArrowRight') target = Math.min(total - 1, idx + 1);
        else if (e.key === 'ArrowLeft') target = Math.max(0, idx - 1);
        else if (e.key === 'Home') target = 0;
        else if (e.key === 'End') target = total - 1;
        if (target === null) return;
        e.preventDefault();
        setCard(target);
        if (tabs[target]) tabs[target].focus();
      });
    });
  }

  window.initClassicCaseStudy = function (options) {
    const opts = options || {};
    if (opts.lightboxData) {
      window.initCaseStudyLightbox(opts.lightboxData);
    }
    initTechFilter(opts.techFilter);
    initDesignDeck();
  };

  /* ── 5. Shared Horizontal Drag-to-Scroll (Shelves & Case Study Sliders) ─ */
  window.enableAppleDragScroll = function (track, options) {
    if (!track || track.dataset.dragScrollBound === 'true') return;
    track.dataset.dragScrollBound = 'true';

    const opts = options || {};
    const useMomentum = opts.momentum !== false;
    const activeClass = opts.activeClass || '';
    const ignoreSelector = opts.ignoreSelector || '';
    const shouldIgnore = typeof opts.shouldIgnore === 'function' ? opts.shouldIgnore : null;
    const onDragStart = typeof opts.onDragStart === 'function' ? opts.onDragStart : null;

    let isDown = false;
    let isDragging = false;
    let startX = 0;
    let scrollStart = 0;
    let velocity = 0;
    let lastX = 0;
    let lastTime = 0;
    let momentumAnimId = null;

    if (!opts.preserveCursor) {
      track.style.cursor = 'grab';
    }

    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (opts.mouseOnly && e.pointerType !== 'mouse') return;
      if (shouldIgnore && shouldIgnore()) return;
      if (ignoreSelector && e.target.closest(ignoreSelector)) return;

      isDown = true;
      isDragging = false;
      startX = e.pageX;
      scrollStart = track.scrollLeft;
      lastX = e.pageX;
      lastTime = performance.now();
      velocity = 0;
      if (momentumAnimId) cancelAnimationFrame(momentumAnimId);
      if (onDragStart) onDragStart();
    }, { passive: true });

    window.addEventListener('pointermove', (e) => {
      if (!isDown) return;
      const currentX = e.pageX;
      const diff = currentX - startX;

      if (!isDragging && Math.abs(diff) > 6) {
        isDragging = true;
        if (activeClass) track.classList.add(activeClass);
        track.style.cursor = 'grabbing';
        track.style.userSelect = 'none';
        if (useMomentum) track.style.scrollSnapType = 'none';
      }

      if (isDragging) {
        track.scrollLeft = scrollStart - diff;
        if (useMomentum) {
          const now = performance.now();
          const dt = now - lastTime;
          if (dt > 8) {
            velocity = (currentX - lastX) / dt;
            lastX = currentX;
            lastTime = now;
          }
        }
      }
    }, { passive: true });

    function endDrag() {
      if (!isDown) return;
      isDown = false;
      track.style.cursor = opts.preserveCursor ? '' : 'grab';
      track.style.removeProperty('user-select');

      if (isDragging) {
        if (activeClass) track.classList.remove(activeClass);

        if (useMomentum) {
          let currentVelocity = velocity * 16;
          const decay = 0.92;
          const step = () => {
            if (Math.abs(currentVelocity) > 0.35) {
              track.scrollLeft -= currentVelocity;
              currentVelocity *= decay;
              momentumAnimId = requestAnimationFrame(step);
            } else {
              track.style.removeProperty('scroll-snap-type');
            }
          };

          if (Math.abs(currentVelocity) > 0.8) {
            momentumAnimId = requestAnimationFrame(step);
          } else {
            track.style.removeProperty('scroll-snap-type');
          }
        }

        track.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
        }, { capture: true, once: true });
        isDragging = false;
      }
    }

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  };

  /* ── 6. Unified Certificate Lightbox Modal (<dialog>) ────────────────── */
  function initCertModal() {
    const modal = document.getElementById('portfolio-cert-modal');
    if (!modal || modal.dataset.certModalBound === 'true') return;
    modal.dataset.certModalBound = 'true';

    const modalImg = document.getElementById('cert-modal-img');
    const modalTitle = document.getElementById('cert-modal-title');
    const modalIssuer = document.getElementById('cert-modal-issuer');
    const modalLink = document.getElementById('cert-modal-link');
    const modalSkills = document.getElementById('cert-modal-skills');

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      modal.addEventListener('click', (event) => {
        if (event.target !== modal) return;
        const rect = modal.getBoundingClientRect();
        const isContent = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (!isContent) modal.close();
      });
    }

    document.querySelectorAll('[data-cert-open]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        const imgSrc = trigger.getAttribute('data-cert-img') || trigger.dataset.certImg || '';
        const title = trigger.getAttribute('data-cert-title') || trigger.dataset.certTitle || 'Certificate';
        const issuer = trigger.getAttribute('data-cert-issuer') || trigger.dataset.certIssuer || 'Verified Credential';
        const skillsStr = trigger.getAttribute('data-cert-skills') || trigger.dataset.certSkills || '';

        if (modalImg) {
          modalImg.src = imgSrc;
          modalImg.alt = title + ' - Manav Tyagi';
        }
        if (modalTitle) modalTitle.textContent = title;
        if (modalIssuer) modalIssuer.innerHTML = issuer;
        if (modalLink) modalLink.href = imgSrc;

        if (modalSkills) {
          modalSkills.innerHTML = '';
          if (skillsStr) {
            skillsStr.split(',').forEach((skill) => {
              const tag = document.createElement('span');
              tag.className = 'portfolio-cert-tag';
              tag.textContent = skill.trim();
              modalSkills.appendChild(tag);
            });
          }
        }

        modal.showModal();
      });
    });
  }

  /* ── 7. Unified Apple Scroll Shelf & Bento Grid Toggle Controller ────── */
  window.initAppleShelf = function (cfg) {
    if (!cfg) return;
    const container = cfg.containerId ? document.getElementById(cfg.containerId) : null;
    const track = cfg.trackId
      ? document.getElementById(cfg.trackId)
      : (container && cfg.trackSelector ? container.querySelector(cfg.trackSelector) : null);
    if (!track || track.dataset.shelfBound === 'true') return;
    track.dataset.shelfBound = 'true';

    const btnPrev = cfg.prevBtnId ? document.getElementById(cfg.prevBtnId) : null;
    const btnNext = cfg.nextBtnId ? document.getElementById(cfg.nextBtnId) : null;
    const btnScroll = cfg.scrollBtnId ? document.getElementById(cfg.scrollBtnId) : null;
    const btnGrid = cfg.gridBtnId ? document.getElementById(cfg.gridBtnId) : null;
    const itemSelector = cfg.itemSelector || '.apple-bento-card';
    const fallbackStep = cfg.defaultStep || 360;

    function getScrollStep() {
      const card = track.querySelector(itemSelector);
      if (!card) return fallbackStep;
      const gap = parseFloat(window.getComputedStyle(track).columnGap || '24') || 24;
      return card.getBoundingClientRect().width + gap;
    }

    function updateNavState() {
      if (!btnPrev || !btnNext) return;
      const sl = track.scrollLeft;
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth - 4);
      const atStart = sl <= 2;
      const atEnd = sl >= maxScroll;
      btnPrev.disabled = atStart;
      btnNext.disabled = atEnd;
      btnPrev.style.opacity = atStart ? '0.35' : '1';
      btnNext.style.opacity = atEnd ? '0.35' : '1';
    }

    if (btnPrev) {
      btnPrev.addEventListener('click', () => {
        track.scrollBy({ left: -getScrollStep(), behavior: getScrollBehavior() });
      });
    }
    if (btnNext) {
      btnNext.addEventListener('click', () => {
        track.scrollBy({ left: getScrollStep(), behavior: getScrollBehavior() });
      });
    }

    track.addEventListener('scroll', updateNavState, { passive: true });
    window.addEventListener('resize', updateNavState, { passive: true });
    setTimeout(updateNavState, 100);

    window.enableAppleDragScroll(track);

    if (btnScroll && btnGrid) {
      btnScroll.addEventListener('click', () => {
        track.classList.add('apple-shelf-mode');
        track.classList.remove('apple-grid-mode');
        if (container) container.classList.add('is-shelf-active');
        btnScroll.classList.add('active');
        btnScroll.setAttribute('aria-pressed', 'true');
        btnGrid.classList.remove('active');
        btnGrid.setAttribute('aria-pressed', 'false');
        if (btnPrev) btnPrev.style.display = '';
        if (btnNext) btnNext.style.display = '';
        setTimeout(updateNavState, 50);
      });

      btnGrid.addEventListener('click', () => {
        track.classList.remove('apple-shelf-mode');
        track.classList.add('apple-grid-mode');
        if (container) container.classList.remove('is-shelf-active');
        btnGrid.classList.add('active');
        btnGrid.setAttribute('aria-pressed', 'true');
        btnScroll.classList.remove('active');
        btnScroll.setAttribute('aria-pressed', 'false');
        if (btnPrev) btnPrev.style.display = 'none';
        if (btnNext) btnNext.style.display = 'none';
      });
    }
  };

  function initHomeShelves() {
    window.initAppleShelf({
      containerId: 'projects-scroll-container',
      trackId: 'projects-card-track',
      prevBtnId: 'btn-shelf-prev',
      nextBtnId: 'btn-shelf-next',
      scrollBtnId: 'btn-view-scroll',
      gridBtnId: 'btn-view-grid',
      itemSelector: '.apple-bento-card',
      defaultStep: 360
    });

    window.initAppleShelf({
      containerId: 'references-scroll-container',
      trackSelector: '.portfolio-testimonials-scroll-tray',
      prevBtnId: 'btn-ref-prev',
      nextBtnId: 'btn-ref-next',
      itemSelector: '.apple-testimonial-card',
      defaultStep: 640
    });
  }

  /* ==========================================================================
     7. SEO & PERFORMANCE ENHANCER
     ========================================================================== */
  // 1. DYNAMIC TAB ATTENTION / RE-ENGAGEMENT
  const originalTitle = document.title;
  let attentionTimeout = null;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      attentionTimeout = setTimeout(() => {
        document.title = '✨ Looking for a UI/UX Designer? | Manav Tyagi';
      }, 2500);
    } else {
      clearTimeout(attentionTimeout);
      document.title = originalTitle;
    }
  });

  // 2. SPEED ACCELERATOR: INSTANT PREFETCH FOR HIGH ENGAGEMENT
  // Prefetch internal case studies on link hover to achieve near-instantaneous page transitions
  function initHoverPrefetch() {
    const prefetchedUrls = new Set();

    function prefetchUrl(url) {
      if (!url || prefetchedUrls.has(url)) return;
      if (!url.startsWith('/') && !url.includes(window.location.hostname)) return;
      if (url.endsWith('.pdf') || url.includes('#') && url.split('#')[0] === window.location.pathname) return;

      const targetPath = url.split('#')[0];
      if (prefetchedUrls.has(targetPath)) return;
      prefetchedUrls.add(targetPath);

      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = targetPath;
      link.as = 'document';
      document.head.appendChild(link);
    }

    document.addEventListener('mouseover', (e) => {
      const anchor = e.target.closest('a');
      if (anchor && anchor.getAttribute('href')) {
        prefetchUrl(anchor.getAttribute('href'));
      }
    }, { passive: true });
  }

  // 3. CORE WEB VITALS MONITORING FOR SEARCH ENGINE EXPERIENCE SCORE
  function initWebVitalsObserver() {
    if (!('PerformanceObserver' in window)) return;

    try {
      // Largest Contentful Paint (LCP)
      const lcpObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        const lastEntry = entries[entries.length - 1];
        if (lastEntry) {
          const lcpScore = (lastEntry.renderTime || lastEntry.loadTime).toFixed(1);
          if (window.__SEO_DEBUG__) {
            console.log(`%c[SEO/CWV] LCP: ${lcpScore}ms (Target: < 2500ms)`, 'color: #10b981;');
          }
        }
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });

      // Cumulative Layout Shift (CLS)
      let clsValue = 0;
      const clsObserver = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        }
        if (window.__SEO_DEBUG__) {
          console.log(`%c[SEO/CWV] CLS: ${clsValue.toFixed(4)} (Target: < 0.1)`, 'color: #06b6d4;');
        }
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });
    } catch (e) {
      // PerformanceObserver error fallback (silent)
    }
  }

  // 4. IMAGE SEO & ACCESSIBILITY AUDIT
  function auditImageSEO() {
    const images = document.querySelectorAll('img');
    let missingAlts = 0;

    images.forEach((img) => {
      // Ensure lazy loading for below-the-fold images to optimize LCP
      if (!img.hasAttribute('loading') && !img.closest('#section-hero') && !img.closest('.sidebar-portrait-stage')) {
        img.setAttribute('loading', 'lazy');
      }
      if (!img.getAttribute('alt') || img.getAttribute('alt').trim() === '') {
        missingAlts++;
        img.setAttribute('alt', 'Manav Tyagi UI/UX Designer Portfolio Visual');
      }
    });

    return { totalImages: images.length, missingAltsFixed: missingAlts };
  }

  // 5. RUNTIME METADATA & SCHEMA INTEGRITY AUDIT
  function logSeoDiagnostics() {
    const title = document.title;
    const metaDesc = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '';
    const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
    const jsonLd = document.querySelectorAll('script[type="application/ld+json"]');

    const isUiUxFocused = title.includes('UI/UX Designer') || metaDesc.includes('UI/UX Designer');
    const { totalImages, missingAltsFixed } = auditImageSEO();

    console.groupCollapsed(
      '%c⚡ [SEO Engine Active] Manav Tyagi — UI/UX Designer Portfolio',
      'background: #111; color: #10b981; font-weight: bold; padding: 4px 8px; border-radius: 4px; border: 1px solid #10b981;'
    );
    console.log('%cPage Title:', 'font-weight: bold; color: #a5f3fc;', title, `(${title.length} chars)`);
    console.log('%cMeta Description:', 'font-weight: bold; color: #a5f3fc;', metaDesc, `(${metaDesc.length} chars)`);
    console.log('%cCanonical URL:', 'font-weight: bold; color: #a5f3fc;', canonical);
    console.log('%cOpen Graph:', 'font-weight: bold; color: #a5f3fc;', { ogTitle, ogImage });
    console.log('%cSchema.org Graphs:', 'font-weight: bold; color: #a5f3fc;', `${jsonLd.length} script(s) found`);
    console.log('%cTarget Keyword Density:', 'font-weight: bold; color: #a5f3fc;', isUiUxFocused ? '✅ UI/UX Designer Verified' : '⚠️ Review keywords');
    console.log('%cImage SEO Status:', 'font-weight: bold; color: #a5f3fc;', `${totalImages} total, ${missingAltsFixed} missing alts patched`);
    console.groupEnd();
  }

  /* ==========================================================================
     UNIFIED BOOTSTRAP
     ========================================================================== */
  function bootCommonUI() {
    initHovercard();
    initLightfallBackground();
    initCopyEmail();
    initSidebarScrollspy();
    initSmoothScroll();
    initSmoothAnchorScroll();
    initHomeShelves();
    initCertModal();
    initHoverPrefetch();
    initWebVitalsObserver();
    logSeoDiagnostics();
  }

  onDomReady(bootCommonUI);
})();
