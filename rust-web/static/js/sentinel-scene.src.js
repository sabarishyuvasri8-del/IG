/**
 * SENTINEL — Three.js GPU Particle Distillation Field
 * Pure custom GLSL shader particle system (1 draw call, zero solid 3D models).
 * Scattered raw signals distill into calm, ordered certainty with scroll & readiness score.
 * Self-hosted ES module (zero CDN, strict CSP safe).
 */
import * as THREE from '../vendor/three.module.js';

const PARTICLE_COUNT = 12000;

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

  uniform float uTime;
  uniform float uScroll;
  uniform float uDistill;
  uniform float uPixelRatio;
  uniform vec2 uPointer;
  uniform float uMobile;
  uniform float uReduced;

  varying float vSeed;
  varying float vOrder;
  varying float vDepth;

  void main() {
    float t = uReduced > 0.5 ? 0.0 : uTime;

    // Distillation blend driven by both readiness score & scroll stage
    float stageA = smoothstep(0.0, 0.38, uScroll);
    float stageB = smoothstep(0.32, 0.80, uScroll);

    // Hero mixes scattered chaos -> refined orbital distillation proportional to readiness score
    float orderHero = mix(0.34, 0.96, uDistill);
    vec3 heroPos = mix(aChaos, aRing, orderHero);
    vec3 midPos = mix(aRing, aLattice, 0.65);
    vec3 pos = mix(heroPos, midPos, stageA);
    pos = mix(pos, aRing * vec3(1.18, 0.92, 0.6) + aLattice * 0.28, stageB);

    // Gentle orbital distillation drift (no bouncy loops)
    float angle = t * (0.045 + aSeed * 0.05) + aSeed * 6.28318;
    float driftAmp = mix(0.32, 0.06, max(orderHero, stageA));
    pos.x += sin(angle + pos.y * 0.7) * driftAmp;
    pos.y += cos(angle * 0.8 + pos.x * 0.6) * driftAmp;
    pos.z += sin(angle * 0.6 + pos.x * 0.4) * driftAmp * 0.7;

    // Slow whole-field axial turn
    float rotY = t * 0.055 + uPointer.x * 0.24 - 0.18;
    float rotX = uPointer.y * 0.14 + stageA * 0.42 - stageB * 0.26;
    float cy = cos(rotY), sy = sin(rotY);
    float cx = cos(rotX), sx = sin(rotX);
    pos.xz = mat2(cy, -sy, sy, cy) * pos.xz;
    pos.yz = mat2(cx, -sx, sx, cx) * pos.yz;

    // Subtle pointer lens displacement in screen-space plane
    vec2 pWorld = vec2(uPointer.x * 3.8, -uPointer.y * 2.2);
    vec2 delta = pos.xy - pWorld;
    float dist = length(delta);
    float push = exp(-dist * dist * 0.65) * 0.42;
    pos.xy += normalize(delta + vec2(0.0001)) * push * (1.0 - uReduced);

    // Keep particle distillation centered symmetrically behind the monumental hero wordmark
    pos.x += 0.0;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depthScale = clamp(7.2 / max(1.5, -mvPos.z), 0.35, 2.2);
    gl_PointSize = aSize * uPixelRatio * depthScale;

    vSeed = aSeed;
    vOrder = clamp(max(orderHero, stageA), 0.0, 1.0);
    vDepth = clamp((-mvPos.z - 2.0) / 10.0, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uAccentColor;
  uniform vec3 uMutedColor;
  uniform float uDark;
  uniform float uScroll;

  varying float vSeed;
  varying float vOrder;
  varying float vDepth;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Razor-soft optical disc falloff (crisp, never muddy blobs)
    float core = smoothstep(0.5, 0.08, d);
    float spark = pow(core, 1.85);

    // Sparse semantic accent highlights — calm, restrained, Apple-grade
    float isAccent = smoothstep(0.72, 0.94, vSeed) * mix(0.65, 1.0, vOrder);
    vec3 col = mix(uMutedColor, uBaseColor, smoothstep(0.15, 0.75, vSeed));
    col = mix(col, uAccentColor, isAccent * 0.9);

    float scrollFade = mix(1.0, 0.52, smoothstep(0.55, 0.95, uScroll));
    float baseAlpha = uDark > 0.5 ? 0.88 : 0.72;
    float alpha = spark * mix(0.28, baseAlpha, 1.0 - vDepth * 0.65) * scrollFade;

    gl_FragColor = vec4(col, alpha);
  }
`;

class SentinelParticleDistillation {
  constructor() {
    this.mounted = false;
    this.rafId = null;
    this.state = { score: 61, resolved: [], activeNode: 'auth', activeStep: 0 };
    this.animScore = 61;
    this.pointer = { tx: 0, ty: 0, x: 0, y: 0 };
    this.scroll = { target: 0, current: 0 };
    this.themeDark = true;
    this.reducedMotion = false;
    this.hidden = false;
    this.elapsed = 0;
    this.lastTime = 0;
  }

  getPaletteColors(score) {
    if (this.themeDark) {
      const accent = score >= 85 ? 0x34d399 : score >= 70 ? 0xfbbf24 : 0xf87171;
      return { base: 0xe6e8ee, muted: 0x5d6372, accent };
    }
    const accent = score >= 85 ? 0x16a34a : score >= 70 ? 0xd97706 : 0xdc2626;
    return { base: 0x1f2229, muted: 0x9aa0ad, accent };
  }

  buildGeometry() {
    const rand = seededRandom(20260280);
    const dummyPos = new Float32Array(PARTICLE_COUNT * 3);
    const chaos = new Float32Array(PARTICLE_COUNT * 3);
    const ring = new Float32Array(PARTICLE_COUNT * 3);
    const lattice = new Float32Array(PARTICLE_COUNT * 3);
    const sizes = new Float32Array(PARTICLE_COUNT);
    const seeds = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const seed = rand();
      seeds[i] = seed;
      sizes[i] = seed > 0.94 ? 3.2 + rand() * 2.2 : 1.4 + rand() * 1.9;

      // 1. Scattered raw signal cloud (chaos)
      const cr = 1.4 + Math.pow(rand(), 0.72) * 3.8;
      const ct = rand() * Math.PI * 2;
      const cp = Math.acos(2 * rand() - 1);
      chaos[i3] = cr * Math.sin(cp) * Math.cos(ct);
      chaos[i3 + 1] = cr * Math.sin(cp) * Math.sin(ct) * 0.78;
      chaos[i3 + 2] = cr * Math.cos(cp) * 0.85;

      // 2. Distilled Fibonacci sphere shell + subtle equatorial stream (certainty)
      const yNorm = 1 - (i / (PARTICLE_COUNT - 1)) * 2;
      if (seed < 0.74) {
        const radAtY = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
        const theta = i * 2.399963229728653; // Golden angle
        const shellR = 1.88 + (rand() - 0.5) * 0.08;
        ring[i3] = Math.cos(theta) * radAtY * shellR;
        ring[i3 + 1] = yNorm * shellR;
        ring[i3 + 2] = Math.sin(theta) * radAtY * shellR;
      } else {
        // Fine horizontal orbital veil
        const theta = rand() * Math.PI * 2;
        const rr = 2.25 + Math.pow(rand(), 1.4) * 1.15;
        ring[i3] = Math.cos(theta) * rr;
        ring[i3 + 1] = (rand() - 0.5) * 0.14;
        ring[i3 + 2] = Math.sin(theta) * rr;
      }

      // 3. Precision horizontal stratified plane (pipeline distillation layers)
      const layer = Math.floor(rand() * 5);
      const u = (rand() - 0.5) * 7.6;
      const v = (rand() - 0.5) * 4.2;
      lattice[i3] = u;
      lattice[i3 + 1] = (layer - 2) * 0.42 + (rand() - 0.5) * 0.03;
      lattice[i3 + 2] = v * 0.55;

      dummyPos[i3] = ring[i3];
      dummyPos[i3 + 1] = ring[i3 + 1];
      dummyPos[i3 + 2] = ring[i3 + 2];
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
    geo.setAttribute('aChaos', new THREE.BufferAttribute(chaos, 3));
    geo.setAttribute('aRing', new THREE.BufferAttribute(ring, 3));
    geo.setAttribute('aLattice', new THREE.BufferAttribute(lattice, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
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

    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      0.1,
      40
    );
    this.camera.position.set(0, 0, 7.2);

    this.update(initialState);
    this.animScore = this.state.score;
    const pal = this.getPaletteColors(this.animScore);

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
        uMobile: { value: window.innerWidth < 900 ? 1 : 0 },
        uReduced: { value: this.reducedMotion ? 1 : 0 },
        uBaseColor: { value: new THREE.Color(pal.base) },
        uMutedColor: { value: new THREE.Color(pal.muted) },
        uAccentColor: { value: new THREE.Color(pal.accent) },
        uDark: { value: this.themeDark ? 1 : 0 },
      },
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);

    this.syncScrollTarget();
    this.scroll.current = this.scroll.target;

    this._onResize = () => this.handleResize();
    this._onPointer = (e) => {
      this.pointer.tx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.pointer.ty = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    this._onScroll = () => this.syncScrollTarget();
    this._onVisibility = () => {
      this.hidden = document.hidden;
      if (!this.hidden && !this.reducedMotion && this.mounted) {
        this.lastTime = performance.now();
        this.scheduleFrame();
      }
    };
    this._onThemeChange = () => {
      this.themeDark = this.resolveThemeDark(mqlDark);
      this.applyTheme();
      this.renderOnce();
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
    this._onMotionChange = (e) => {
      this.reducedMotion = e.matches;
      this.material.uniforms.uReduced.value = this.reducedMotion ? 1 : 0;
      if (!this.reducedMotion && this.mounted) {
        this.lastTime = performance.now();
        this.scheduleFrame();
      } else {
        this.renderOnce();
      }
    };

    this._mqlDark = mqlDark;
    this._mqlReduce = mqlReduce;
    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('pointermove', this._onPointer, { passive: true });
    window.addEventListener('scroll', this._onScroll, { passive: true });
    document.addEventListener('visibilitychange', this._onVisibility);
    mqlDark.addEventListener('change', this._onThemeChange);
    mqlReduce.addEventListener('change', this._onMotionChange);

    this.lastTime = performance.now();
    this.renderOnce();
    if (!this.reducedMotion) {
      this.scheduleFrame();
    }
    return true;
  }

  resolveThemeDark(mqlDark) {
    const forced = document.documentElement.getAttribute('data-theme');
    if (forced === 'light') return false;
    if (forced === 'dark') return true;
    return mqlDark ? mqlDark.matches : true;
  }

  applyTheme() {
    if (!this.material) return;
    const pal = this.getPaletteColors(this.animScore);
    this.material.blending = this.themeDark ? THREE.AdditiveBlending : THREE.NormalBlending;
    this.material.needsUpdate = true;
    this.material.uniforms.uDark.value = this.themeDark ? 1 : 0;
    this.material.uniforms.uBaseColor.value.setHex(pal.base);
    this.material.uniforms.uMutedColor.value.setHex(pal.muted);
    this.material.uniforms.uAccentColor.value.setHex(pal.accent);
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
    if (typeof nextState.activeStep === 'number') {
      this.state.activeStep = nextState.activeStep;
    }
    if (this.mounted && this.reducedMotion) {
      this.animScore = this.state.score;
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
    if (!this.mounted) return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.material.uniforms.uPixelRatio.value = pr;
    this.material.uniforms.uMobile.value = w < 900 ? 1 : 0;
    this.renderOnce();
  }

  stepUniforms(dt) {
    this.pointer.x = lerp(this.pointer.x, this.pointer.tx, Math.min(1, dt * 4.5));
    this.pointer.y = lerp(this.pointer.y, this.pointer.ty, Math.min(1, dt * 4.5));
    this.scroll.current = lerp(this.scroll.current, this.scroll.target, Math.min(1, dt * 6));
    this.animScore = lerp(this.animScore, this.state.score, Math.min(1, dt * 5));

    const pal = this.getPaletteColors(this.animScore);
    const u = this.material.uniforms;
    u.uTime.value = this.elapsed;
    u.uScroll.value = this.scroll.current;
    u.uDistill.value = clamp01((this.animScore - 20) / 80);
    u.uPointer.value.set(this.pointer.x, this.pointer.y);
    u.uAccentColor.value.lerp(new THREE.Color(pal.accent), Math.min(1, dt * 6));
  }

  renderOnce() {
    if (!this.mounted) return;
    this.stepUniforms(0.05);
    const pal = this.getPaletteColors(this.animScore);
    this.material.uniforms.uAccentColor.value.setHex(pal.accent);
    this.renderer.render(this.scene, this.camera);
  }

  scheduleFrame() {
    if (this.rafId !== null || this.hidden || this.reducedMotion || !this.mounted) return;
    this.rafId = requestAnimationFrame((now) => this.tick(now));
  }

  tick(now) {
    this.rafId = null;
    if (!this.mounted || this.hidden || this.reducedMotion) return;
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
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointer);
    window.removeEventListener('scroll', this._onScroll);
    document.removeEventListener('visibilitychange', this._onVisibility);
    if (this._mqlDark) this._mqlDark.removeEventListener('change', this._onThemeChange);
    if (this._mqlReduce) this._mqlReduce.removeEventListener('change', this._onMotionChange);
    if (this._themeObserver) { this._themeObserver.disconnect(); this._themeObserver = null; }
    if (this.geometry) { this.geometry.dispose(); this.geometry = null; }
    if (this.material) { this.material.dispose(); this.material = null; }
    if (this.renderer) { this.renderer.dispose(); this.renderer = null; }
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
