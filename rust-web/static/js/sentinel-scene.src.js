/**
 * SENTINEL — Three.js GPU Particle Distillation Field
 * Pure custom GLSL shader particle system (1 draw call, zero solid 3D models).
 * Reacts live to readiness score, resolved blockers, activeNode, activeStep,
 * scroll stage, pointer lens, HiDPI switches, and Light/Dark themes with zero shader recompiles.
 * Self-hosted ES module (zero CDN, strict CSP safe).
 */
import * as THREE from '../vendor/three.module.js';

const PARTICLE_COUNT = 12000;
const CAMERA_FOV_DEG = 42;
const CAMERA_Z = 7.2;

const NODE_ORDER = ['edge', 'auth', 'billing', 'ledger', 'stripe', 'release'];
const NODE_DIRS = NODE_ORDER.map((_, idx) => {
  const a = (idx / NODE_ORDER.length) * Math.PI * 2;
  const y = idx % 2 === 0 ? 0.22 : -0.22;
  return new THREE.Vector3(Math.cos(a), y, Math.sin(a)).normalize();
});

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aChaos;
  attribute vec3 aRing;
  attribute vec3 aLattice;
  attribute float aSize;
  attribute float aSeed;
  attribute float aLayer;
  attribute float aNodeGroup;

  uniform float uTime;
  uniform float uScroll;
  uniform float uDistill;
  uniform float uPixelRatio;
  uniform vec2 uPointer;
  uniform float uPointerActive;
  uniform vec2 uViewHalf;
  uniform float uMobile;
  uniform float uReduced;
  uniform vec3 uFocusDir;
  uniform float uActiveStep;
  uniform vec4 uResolved;

  varying float vSeed;
  varying float vOrder;
  varying float vDepth;
  varying float vFocus;
  varying float vResolved;

  void main() {
    float t = uReduced > 0.5 ? 0.0 : uTime;

    // Clean 3-act choreography: Chaos -> Orbital Shell -> 5 Stratified Pipeline Layers
    float stageA = smoothstep(0.08, 0.42, uScroll);
    float stageB = smoothstep(0.46, 0.86, uScroll);

    float orderHero = mix(0.34, 0.96, uDistill);
    vec3 heroPos = mix(aChaos, aRing, orderHero);
    vec3 pos = mix(heroPos, aRing * vec3(1.06, 0.96, 1.06), stageA);
    pos = mix(pos, aLattice, stageB);

    // Branchless resolved state matching orbital node chips (ledger healthy)
    float isEdge    = 1.0 - step(0.5, abs(aNodeGroup - 0.0));
    float isAuth    = 1.0 - step(0.5, abs(aNodeGroup - 1.0));
    float isBilling = 1.0 - step(0.5, abs(aNodeGroup - 2.0));
    float isLedger  = 1.0 - step(0.5, abs(aNodeGroup - 3.0));
    float isStripe  = 1.0 - step(0.5, abs(aNodeGroup - 4.0));
    float isRelease = 1.0 - step(0.5, abs(aNodeGroup - 5.0));
    float nodeResolved = clamp(
      isEdge * uResolved.z + isAuth * uResolved.x + isLedger +
      (isBilling + isStripe) * uResolved.y + isRelease * uResolved.w,
      0.0, 1.0
    );

    // Directional focus on orbital shell + Gaussian spotlight on active pipeline layer
    vec3 ringNorm = normalize(aRing + vec3(0.0001));
    float dirMatch = pow(max(0.0, dot(ringNorm, normalize(uFocusDir + vec3(0.0001)))), 4.0);
    float layerDiff = aLayer - uActiveStep;
    float layerMatch = exp(-(layerDiff * layerDiff) * 1.85);
    float focus = mix(dirMatch * (0.45 + 0.55 * stageA), layerMatch, stageB);

    pos += ringNorm * focus * 0.14 * (1.0 - stageB);
    pos.x *= 1.0 + layerMatch * 0.04 * stageB;

    // Gentle orbital distillation drift (calmer when resolved/distilled)
    float angle = t * (0.045 + aSeed * 0.05) + aSeed * 6.28318;
    float driftAmp = mix(0.30, 0.045, max(max(orderHero, stageA), nodeResolved * 0.65));
    pos.x += sin(angle + pos.y * 0.7) * driftAmp;
    pos.y += cos(angle * 0.8 + pos.x * 0.6) * driftAmp;
    pos.z += sin(angle * 0.6 + pos.x * 0.4) * driftAmp * 0.7;

    // Responsive portrait scaling on mobile viewports
    float aspect = uViewHalf.x / max(0.001, uViewHalf.y);
    float fieldScale = mix(1.0, clamp(aspect * 1.18, 0.56, 0.84), uMobile);
    pos *= fieldScale;

    // Slow whole-field axial turn
    float rotY = t * 0.05 + uPointer.x * 0.22 - 0.14;
    float rotX = uPointer.y * 0.13 + stageA * 0.42 - stageB * 0.26;
    float cy = cos(rotY), sy = sin(rotY);
    float cx = cos(rotX), sx = sin(rotX);
    pos.xz = mat2(cy, -sy, sy, cy) * pos.xz;
    pos.yz = mat2(cx, -sx, sx, cx) * pos.yz;

    // Aspect-accurate pointer lens displacement in screen-space plane
    vec2 pWorld = vec2(uPointer.x, -uPointer.y) * uViewHalf;
    vec2 delta = pos.xy - pWorld;
    float dist = length(delta);
    float push = exp(-dist * dist * 0.65) * 0.34 * uPointerActive;
    pos.xy += normalize(delta + vec2(0.0001)) * push * (1.0 - uReduced);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = clamp(7.2 / max(1.5, -mvPos.z), 0.35, 2.2);
    gl_PointSize = clamp(aSize * uPixelRatio * depthScale * fieldScale * (1.0 + focus * 0.22), 1.0, 14.0 * uPixelRatio);

    vSeed = aSeed;
    vOrder = clamp(max(orderHero, stageA), 0.0, 1.0);
    vDepth = clamp((-mvPos.z - 2.0) / 10.0, 0.0, 1.0);
    vFocus = focus;
    vResolved = nodeResolved;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uAccentColor;
  uniform vec3 uMutedColor;
  uniform vec3 uResolvedColor;
  uniform float uDark;
  uniform float uScroll;
  uniform float uPixelRatio;

  varying float vSeed;
  varying float vOrder;
  varying float vDepth;
  varying float vFocus;
  varying float vResolved;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp anti-aliased ink disc on light theme; controlled optical glow on dark theme
    float aaWidth = mix(0.18, 0.10, clamp(uPixelRatio - 1.0, 0.0, 1.0));
    float lightDisc = smoothstep(0.48, 0.48 - aaWidth, d);
    float darkCore = smoothstep(0.48, 0.06, d);
    float darkSpark = pow(darkCore, 2.05) + 0.28 * smoothstep(0.24, 0.0, d);
    float shape = uDark > 0.5 ? darkSpark : pow(lightDisc, 1.15);

    vec3 col = mix(uMutedColor, uBaseColor, smoothstep(0.12, 0.72, vSeed));
    float isSignal = smoothstep(0.76, 0.96, vSeed) * mix(0.55, 1.0, vOrder);
    vec3 signalCol = mix(uAccentColor, uResolvedColor, vResolved);
    col = mix(col, signalCol, clamp(isSignal * 0.82 + vFocus * 0.58, 0.0, 0.95));

    float scrollFade = mix(1.0, 0.62, smoothstep(0.62, 0.96, uScroll));
    float depthCue = 1.0 - vDepth * 0.62;
    float alpha = uDark > 0.5
      ? shape * mix(0.09, 0.44, depthCue) * (1.0 + vFocus * 0.35) * scrollFade
      : shape * mix(0.14, 0.54, depthCue) * (1.0 + vFocus * 0.28) * scrollFade;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
  }
`;

class SentinelParticleDistillation {
  constructor() {
    this.mounted = false;
    this.contextLost = false;
    this.rafId = null;
    this.state = { score: 61, resolved: [], activeNode: 'auth', activeStep: 0 };
    this.animScore = 61;
    this.animStep = 0;
    this.targetResolved = new THREE.Vector4(0, 0, 0, 0);
    this.animResolved = new THREE.Vector4(0, 0, 0, 0);
    this._tmpAccent = new THREE.Color();
    this.pointer = { tx: 0, ty: 0, x: 0, y: 0, active: 0, targetActive: 0 };
    this.scroll = { target: 0, current: 0 };
    this.themeDark = true;
    this.reducedMotion = false;
    this.hidden = false;
    this.elapsed = 0;
    this.lastTime = 0;
  }

  resolveThemeDark(mqlDark) {
    const forced = document.documentElement.getAttribute('data-theme');
    if (forced === 'light') return false;
    if (forced === 'dark') return true;
    return mqlDark ? mqlDark.matches : true;
  }

  getPaletteColors(score) {
    if (this.themeDark) {
      const accent = score >= 85 ? 0x34d399 : score >= 70 ? 0xfbbf24 : 0xf87171;
      return { base: 0xe6e8ee, muted: 0x5d6372, accent, resolved: 0x34d399 };
    }
    const accent = score >= 85 ? 0x16a34a : score >= 70 ? 0xd97706 : 0xdc2626;
    return { base: 0x111318, muted: 0x6f7785, accent, resolved: 0x16a34a };
  }

  buildGeometry() {
    const rand = seededRandom(20260280);
    const dummyPos = new Float32Array(PARTICLE_COUNT * 3);
    const chaos = new Float32Array(PARTICLE_COUNT * 3);
    const ring = new Float32Array(PARTICLE_COUNT * 3);
    const lattice = new Float32Array(PARTICLE_COUNT * 3);
    const sizes = new Float32Array(PARTICLE_COUNT);
    const seeds = new Float32Array(PARTICLE_COUNT);
    const layers = new Float32Array(PARTICLE_COUNT);
    const nodeGroups = new Float32Array(PARTICLE_COUNT);

    // Fisher-Yates shuffle draw order to eliminate top-to-bottom banding under NormalBlending
    const order = new Uint32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) order[i] = i;
    for (let i = PARTICLE_COUNT - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }

    const tmpVec = new THREE.Vector3();

    for (let src = 0; src < PARTICLE_COUNT; src++) {
      const dst = order[src];
      const i3 = dst * 3;
      const seed = rand();
      seeds[dst] = seed;
      sizes[dst] = seed > 0.94 ? 3.0 + rand() * 2.1 : 1.35 + rand() * 1.85;

      // 1. Scattered raw signal cloud (chaos)
      const cr = 1.4 + Math.pow(rand(), 0.72) * 3.8;
      const ct = rand() * Math.PI * 2;
      const cp = Math.acos(2 * rand() - 1);
      chaos[i3] = cr * Math.sin(cp) * Math.cos(ct);
      chaos[i3 + 1] = cr * Math.sin(cp) * Math.sin(ct) * 0.78;
      chaos[i3 + 2] = cr * Math.cos(cp) * 0.85;

      // 2. Distilled Fibonacci sphere shell + equatorial stream (certainty)
      const yNorm = 1 - (src / (PARTICLE_COUNT - 1)) * 2;
      let rx, ry, rz;
      if (seed < 0.74) {
        const radAtY = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
        const theta = src * 2.399963229728653;
        const shellR = 1.88 + (rand() - 0.5) * 0.08;
        rx = Math.cos(theta) * radAtY * shellR;
        ry = yNorm * shellR;
        rz = Math.sin(theta) * radAtY * shellR;
      } else {
        const theta = rand() * Math.PI * 2;
        const rr = 2.25 + Math.pow(rand(), 1.4) * 1.15;
        rx = Math.cos(theta) * rr;
        ry = (rand() - 0.5) * 0.14;
        rz = Math.sin(theta) * rr;
      }
      ring[i3] = rx;
      ring[i3 + 1] = ry;
      ring[i3 + 2] = rz;

      // Assign nearest orbital node sector (0..5)
      tmpVec.set(rx, ry, rz).normalize();
      let bestNode = 0;
      let bestDot = -2;
      for (let k = 0; k < NODE_DIRS.length; k++) {
        const d = tmpVec.dot(NODE_DIRS[k]);
        if (d > bestDot) {
          bestDot = d;
          bestNode = k;
        }
      }
      nodeGroups[dst] = bestNode;

      // 3. Stratified 5-layer pipeline lattice
      const layer = Math.floor(rand() * 5);
      layers[dst] = layer;
      lattice[i3] = (rand() - 0.5) * 7.6;
      lattice[i3 + 1] = (layer - 2) * 0.42 + (rand() - 0.5) * 0.03;
      lattice[i3 + 2] = (rand() - 0.5) * 4.2 * 0.55;

      dummyPos[i3] = rx;
      dummyPos[i3 + 1] = ry;
      dummyPos[i3 + 2] = rz;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
    geo.setAttribute('aChaos', new THREE.BufferAttribute(chaos, 3));
    geo.setAttribute('aRing', new THREE.BufferAttribute(ring, 3));
    geo.setAttribute('aLattice', new THREE.BufferAttribute(lattice, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aLayer', new THREE.BufferAttribute(layers, 1));
    geo.setAttribute('aNodeGroup', new THREE.BufferAttribute(nodeGroups, 1));
    return geo;
  }

  mount(canvasId, initialState = {}) {
    if (this.mounted) {
      this.update(initialState);
      return true;
    }
    const canvas = document.getElementById(canvasId);
    if (!canvas) return false;

    const mqlDark = window.matchMedia('(prefers-color-scheme: dark)');
    const mqlReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.themeDark = this.resolveThemeDark(mqlDark);
    this.reducedMotion = mqlReduce.matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      canvas.dataset.webgl = 'unavailable';
      return false;
    }

    this.canvas = canvas;
    this.renderer = renderer;
    this.mounted = true;
    this.contextLost = false;

    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    const halfH = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV_DEG * 0.5)) * CAMERA_Z;

    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEG, w / h, 0.1, 40);
    this.camera.position.set(0, 0, CAMERA_Z);

    this.update(initialState);
    this.animScore = this.state.score;
    this.animStep = clamp01(this.state.activeStep / 4) * 4;
    this.syncTargetResolved();
    this.animResolved.copy(this.targetResolved);

    const pal = this.getPaletteColors(this.animScore);
    const nodeIdx = Math.max(0, NODE_ORDER.indexOf(this.state.activeNode));

    this.geometry = this.buildGeometry();
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: this.themeDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uDistill: { value: clamp01((this.animScore - 20) / 80) },
        uPixelRatio: { value: pr },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uPointerActive: { value: 0 },
        uViewHalf: { value: new THREE.Vector2(halfH * (w / h), halfH) },
        uMobile: { value: w < 900 ? 1 : 0 },
        uReduced: { value: this.reducedMotion ? 1 : 0 },
        uFocusDir: { value: NODE_DIRS[nodeIdx].clone() },
        uActiveStep: { value: this.animStep },
        uResolved: { value: this.animResolved.clone() },
        uBaseColor: { value: new THREE.Color(pal.base) },
        uMutedColor: { value: new THREE.Color(pal.muted) },
        uAccentColor: { value: new THREE.Color(pal.accent) },
        uResolvedColor: { value: new THREE.Color(pal.resolved) },
        uDark: { value: this.themeDark ? 1 : 0 },
      },
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);

    this.syncScrollTarget();
    this.scroll.current = this.scroll.target;

    this._onResize = () => this.handleResize();
    this._onPointer = (e) => {
      if (e.pointerType === 'touch') return;
      this.pointer.tx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.pointer.ty = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.pointer.targetActive = 1;
    };
    this._onPointerLeave = () => {
      this.pointer.tx = 0;
      this.pointer.ty = 0;
      this.pointer.targetActive = 0;
    };
    this._onScroll = () => this.syncScrollTarget();
    this._onVisibility = () => {
      this.hidden = document.hidden;
      if (this.hidden) {
        this.cancelFrame();
      } else if (!this.reducedMotion && this.mounted && !this.contextLost) {
        this.lastTime = performance.now();
        this.scheduleFrame();
      }
    };
    this._onThemeChange = () => {
      this.themeDark = this.resolveThemeDark(mqlDark);
      this.applyTheme();
      this.renderOnce();
    };
    this._onMotionChange = (e) => {
      this.reducedMotion = e.matches;
      if (this.material) this.material.uniforms.uReduced.value = this.reducedMotion ? 1 : 0;
      if (this.reducedMotion) {
        this.cancelFrame();
        this.animScore = this.state.score;
        this.animStep = clamp01(this.state.activeStep / 4) * 4;
        this.animResolved.copy(this.targetResolved);
        this.renderOnce();
      } else if (this.mounted && !this.contextLost) {
        this.lastTime = performance.now();
        this.scheduleFrame();
      }
    };
    this._onContextLost = (e) => {
      e.preventDefault();
      this.contextLost = true;
      this.cancelFrame();
    };
    this._onContextRestored = () => {
      this.contextLost = false;
      this.applyTheme();
      this.renderOnce();
      if (!this.reducedMotion && !this.hidden) {
        this.lastTime = performance.now();
        this.scheduleFrame();
      }
    };
    this._onDprChange = () => {
      this._watchDpr();
      this.handleResize();
    };
    this._watchDpr = () => {
      if (this._mqlDpr) this._mqlDpr.removeEventListener('change', this._onDprChange);
      this._mqlDpr = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      this._mqlDpr.addEventListener('change', this._onDprChange);
    };

    this._themeObserver = new MutationObserver(() => {
      const nextDark = this.resolveThemeDark(mqlDark);
      if (nextDark !== this.themeDark) {
        this.themeDark = nextDark;
        this.applyTheme();
        this.renderOnce();
      }
    });
    this._themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    if (typeof ResizeObserver !== 'undefined') {
      this._docResizeObserver = new ResizeObserver(() => this.syncScrollTarget());
      this._docResizeObserver.observe(document.documentElement);
    }

    this._mqlDark = mqlDark;
    this._mqlReduce = mqlReduce;
    this._watchDpr();
    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('pointermove', this._onPointer, { passive: true });
    window.addEventListener('blur', this._onPointerLeave);
    document.documentElement.addEventListener('pointerleave', this._onPointerLeave);
    window.addEventListener('scroll', this._onScroll, { passive: true });
    document.addEventListener('visibilitychange', this._onVisibility);
    canvas.addEventListener('webglcontextlost', this._onContextLost);
    canvas.addEventListener('webglcontextrestored', this._onContextRestored);
    mqlDark.addEventListener('change', this._onThemeChange);
    mqlReduce.addEventListener('change', this._onMotionChange);

    this.lastTime = performance.now();
    this.renderOnce();
    if (!this.reducedMotion) {
      this.scheduleFrame();
    }
    return true;
  }

  syncTargetResolved() {
    const res = this.state.resolved || [];
    this.targetResolved.set(
      res.includes('act-1') ? 1 : 0,
      res.includes('act-2') ? 1 : 0,
      res.includes('act-3') ? 1 : 0,
      res.includes('act-4') ? 1 : 0
    );
  }

  applyTheme() {
    if (!this.material) return;
    const pal = this.getPaletteColors(this.animScore);
    this.material.blending = this.themeDark ? THREE.AdditiveBlending : THREE.NormalBlending;
    this.material.uniforms.uDark.value = this.themeDark ? 1 : 0;
    this.material.uniforms.uBaseColor.value.setHex(pal.base);
    this.material.uniforms.uMutedColor.value.setHex(pal.muted);
    this.material.uniforms.uAccentColor.value.setHex(pal.accent);
    this.material.uniforms.uResolvedColor.value.setHex(pal.resolved);
  }

  update(nextState = {}) {
    if (typeof nextState.score === 'number' && Number.isFinite(nextState.score)) {
      this.state.score = Math.max(0, Math.min(100, nextState.score));
    }
    if (Array.isArray(nextState.resolved)) {
      this.state.resolved = nextState.resolved;
    }
    if (typeof nextState.activeNode === 'string') {
      this.state.activeNode = nextState.activeNode;
    }
    if (typeof nextState.activeStep === 'number' && Number.isFinite(nextState.activeStep)) {
      this.state.activeStep = Math.max(0, Math.min(4, nextState.activeStep));
    }
    this.syncTargetResolved();
    if (this.mounted && this.reducedMotion) {
      this.animScore = this.state.score;
      this.animStep = this.state.activeStep;
      this.animResolved.copy(this.targetResolved);
      const nodeIdx = Math.max(0, NODE_ORDER.indexOf(this.state.activeNode));
      this.material.uniforms.uFocusDir.value.copy(NODE_DIRS[nodeIdx]);
      const pal = this.getPaletteColors(this.animScore);
      this.material.uniforms.uAccentColor.value.setHex(pal.accent);
      this.renderOnce();
    }
  }

  syncScrollTarget() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    this.scroll.target = clamp01(window.scrollY / maxScroll);
    if (this.reducedMotion && this.mounted) {
      this.scroll.current = this.scroll.target;
      this.renderOnce();
    }
  }

  handleResize() {
    if (!this.mounted || !this.material) return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    const halfH = Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV_DEG * 0.5)) * CAMERA_Z;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.material.uniforms.uPixelRatio.value = pr;
    this.material.uniforms.uViewHalf.value.set(halfH * (w / h), halfH);
    this.material.uniforms.uMobile.value = w < 900 ? 1 : 0;
    this.renderOnce();
  }

  syncUniformsOnly() {
    if (!this.material) return;
    const u = this.material.uniforms;
    u.uTime.value = this.elapsed;
    u.uScroll.value = this.scroll.current;
    u.uDistill.value = clamp01((this.animScore - 20) / 80);
    u.uPointer.value.set(this.pointer.x, this.pointer.y);
    u.uPointerActive.value = this.pointer.active;
    u.uActiveStep.value = this.animStep;
    u.uResolved.value.copy(this.animResolved);
  }

  stepUniforms(dt) {
    const nodeIdx = Math.max(0, NODE_ORDER.indexOf(this.state.activeNode));
    this.pointer.x = lerp(this.pointer.x, this.pointer.tx, Math.min(1, dt * 4.5));
    this.pointer.y = lerp(this.pointer.y, this.pointer.ty, Math.min(1, dt * 4.5));
    this.pointer.active = lerp(this.pointer.active, this.pointer.targetActive, Math.min(1, dt * 5));
    this.scroll.current = lerp(this.scroll.current, this.scroll.target, Math.min(1, dt * 6));
    this.animScore = lerp(this.animScore, this.state.score, Math.min(1, dt * 5));
    this.animStep = lerp(this.animStep, this.state.activeStep, Math.min(1, dt * 7));
    this.animResolved.lerp(this.targetResolved, Math.min(1, dt * 5));

    const pal = this.getPaletteColors(this.animScore);
    const u = this.material.uniforms;
    u.uFocusDir.value.lerp(NODE_DIRS[nodeIdx], Math.min(1, dt * 6)).normalize();
    this._tmpAccent.setHex(pal.accent);
    u.uAccentColor.value.lerp(this._tmpAccent, Math.min(1, dt * 6));
    this.syncUniformsOnly();
  }

  renderOnce() {
    if (!this.mounted || this.contextLost) return;
    this.syncUniformsOnly();
    this.renderer.render(this.scene, this.camera);
  }

  cancelFrame() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  scheduleFrame() {
    if (this.rafId !== null || this.hidden || this.reducedMotion || !this.mounted || this.contextLost) return;
    this.rafId = requestAnimationFrame((now) => this.tick(now));
  }

  tick(now) {
    this.rafId = null;
    if (!this.mounted || this.hidden || this.reducedMotion || this.contextLost) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;
    this.stepUniforms(dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleFrame();
  }

  dispose() {
    if (!this.mounted) return;
    this.mounted = false;
    this.cancelFrame();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointer);
    window.removeEventListener('blur', this._onPointerLeave);
    document.documentElement.removeEventListener('pointerleave', this._onPointerLeave);
    window.removeEventListener('scroll', this._onScroll);
    document.removeEventListener('visibilitychange', this._onVisibility);
    if (this.canvas) {
      this.canvas.removeEventListener('webglcontextlost', this._onContextLost);
      this.canvas.removeEventListener('webglcontextrestored', this._onContextRestored);
    }
    if (this._mqlDark) this._mqlDark.removeEventListener('change', this._onThemeChange);
    if (this._mqlReduce) this._mqlReduce.removeEventListener('change', this._onMotionChange);
    if (this._mqlDpr) this._mqlDpr.removeEventListener('change', this._onDprChange);
    if (this._themeObserver) { this._themeObserver.disconnect(); this._themeObserver = null; }
    if (this._docResizeObserver) { this._docResizeObserver.disconnect(); this._docResizeObserver = null; }
    if (this.geometry) { this.geometry.dispose(); this.geometry = null; }
    if (this.material) { this.material.dispose(); this.material = null; }
    if (this.renderer) {
      if (typeof this.renderer.forceContextLoss === 'function') this.renderer.forceContextLoss();
      this.renderer.dispose();
      this.renderer = null;
    }
    this._onResize = this._onPointer = this._onPointerLeave = this._onScroll = null;
    this._onVisibility = this._onThemeChange = this._onMotionChange = null;
    this._onContextLost = this._onContextRestored = this._onDprChange = this._watchDpr = null;
    this._mqlDark = this._mqlReduce = this._mqlDpr = null;
    this.scene = null;
    this.camera = null;
    this.points = null;
    this.canvas = null;
  }
}

const controller = new SentinelParticleDistillation();
window.sentinelScene = {
  mount: (canvasId, state) => controller.mount(canvasId, state),
  update: (state) => controller.update(state),
  dispose: () => controller.dispose(),
};
if (window.__sentinelPendingMount) {
  const { canvasId, state } = window.__sentinelPendingMount;
  window.__sentinelPendingMount = null;
  controller.mount(canvasId, state);
}
