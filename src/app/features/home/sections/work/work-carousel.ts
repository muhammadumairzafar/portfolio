import * as THREE from 'three';
import gsap from 'gsap';
import type { WorkProject } from './work-projects';

export interface WorkCarouselEvents {
  /** Fires when the rounded centre index changes. */
  onActiveChange?: (index: number, previous: number) => void;
  /** Fires every frame with 0..1 travel through the collection. */
  onProgress?: (progress: number) => void;
  /** A side card was clicked while the carousel is idle. */
  onSelect?: (index: number) => void;
  /** The centred card was activated. */
  onOpen?: (
    project: WorkProject,
    index: number,
    uv: { x: number; y: number } | null,
  ) => void;
  /** The expanded card has folded back into its carousel slot. */
  onClosed?: () => void;
}

interface Slide {
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
  project: WorkProject;
  texture: THREE.Texture | null;
  cover: { x: number; y: number; ox: number; oy: number };
  fullCover: { x: number; y: number; ox: number; oy: number };
}

interface MeshTransform {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scaleX: number;
  scaleY: number;
  curve: number;
  dim: number;
}

interface ScratchTransform {
  x: number;
  z: number;
  rotY: number;
  scaleX: number;
  scaleY: number;
  curve: number;
  dim: number;
  alpha: number;
}

/** Ratios lifted from the reference implementation. */
const CFG = {
  fov: 45,
  maxSlideWidth: 1280,
  widthFactorDesktop: 0.7,
  widthFactorCompact: 0.84,
  widthFactorMobile: 0.88,
  compactBreakpoint: 1024,
  mobileBreakpoint: 640,
  aspectDesktop: 0.5625,
  // Match the 16:9 desktop screenshots on phones: aspect is height / width,
  // so 9/16 keeps the card landscape and prevents cover-cropping the image.
  aspectMobile: 9 / 16,
  maxSlideHeightFactor: 0.62,
  gapDesktop: 50,
  gapCompact: 25,
  gapMobile: 18,
  totalArcDeg: 180,
  radiusZRatio: 1,
  lightZ: 0.5853,
  lightRadiusFactor: 0.8,
  lightIntensity: 0.4,
  cornerRadiusFactor: 0.013,
  cornerRadiusMin: 3,
  bgColor: [8 / 255, 8 / 255, 8 / 255] as const,
  bgOpacity: 0,
  lightColor: [1, 1, 1] as const,
  alphaCutoff: 0.01,
  smoothing: 0.085,
  velocitySmoothing: 0.085,
  scaleSmoothing: 0.15,
  edgeScale: 0.65,
  edgeScaleRange: 0.35,
  maxCurve: 0.4,
  hoverPull: 20,
  hoverSmoothing: 0.17,
  maxVelocity: 70,
  tiltAmount: 42,
  lightShift: 0.0808,
  arcIntroDuration: 1.75,
  arcIntroEase: 'expo.out',
  arcClosedScale: 0.75,
  velocityStretch: 0.0016,
  velocityStretchMax: 0.045,
  velocitySquash: 0.6,
  motionShift: 0.06,
  motionSquash: 0.008,
  chroma: 0.0012,
  chromaMax: 0.008,
  curveFactor: 0.0006,
  // Card → case-study expansion (timings mirror the reference site).
  heroOpenDuration: 0.75,
  heroCloseDuration: 0.375,
  heroCoverOvershoot: 1.05,
  heroPull: 50,
  heroEdgeSmoothing: 0.085,
  heroLerp: 0.6,
} as const;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Frame-rate independent version of the reference's per-frame easing. */
const easeTo = (factor: number, dt: number) =>
  1 - Math.pow(1 - factor, Math.min(dt, 0.05) * 60);

const VERTEX_SHADER = /* glsl */ `
  uniform float uPanelRadius;
  uniform float uPanelOvalRatio;
  uniform float uWrapAmount;
  uniform float uWrapAxis;
  uniform float uCurve;
  uniform float uVelocity;
  uniform float uPullAmount;
  uniform vec2 uPullOrigin;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vec3 p = position;

    // Bend the plane onto the same circular arc as the carousel itself, so
    // the card does not read as a stiff, flat quad on a curve.
    float panelAngle = (uWrapAxis < 0.5 ? p.x : p.y) / uPanelRadius;
    float wrapped = sin(panelAngle) * uPanelRadius;
    float depth = -(1.0 - cos(panelAngle)) * uPanelRadius * uPanelOvalRatio;

    if (uWrapAxis < 0.5) {
      p.x = mix(p.x, wrapped, uWrapAmount);
    } else {
      p.y = mix(p.y, wrapped, uWrapAmount);
    }
    p.z += depth * uWrapAmount;

    // A tiny barrel push towards the edges keeps the panels convex.
    p.z -= (p.x * p.x + p.y * p.y * 0.3) * uCurve * ${CFG.curveFactor.toFixed(4)};

    // Velocity warp: the middle of the card stretches along travel.
    float v = (uv.y - 0.5) * 2.0;
    float band = 1.0 - v * v;
    p.x += uVelocity * ${CFG.motionShift.toFixed(3)} * band;
    p.y *= 1.0 - abs(uVelocity) * ${CFG.motionSquash.toFixed(3)} * band;

    float pullMask = 1.0 - smoothstep(0.0, 0.9, distance(uv, uPullOrigin));
    p.z += uPullAmount * pullMask;

    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorldPos = world.xyz;
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uCoverScale;
  uniform vec2 uCoverOffset;
  uniform vec2 uSlideSize;
  uniform float uCornerRadius;
  uniform float uDim;
  uniform float uAlpha;
  uniform float uVelocity;
  uniform float uContentAlpha;
  uniform float uBgOpacity;
  uniform float uLightIntensity;
  uniform float uLightRadius;
  uniform vec3 uLightPos;
  uniform vec3 uLightColor;
  uniform vec3 uBgColor;
  uniform vec3 uProjectBg;
  uniform float uBlackout;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 coverUv = vUv * uCoverScale + uCoverOffset;
    vec4 tex = texture2D(uMap, coverUv);
    vec3 color = tex.rgb;

    // Chromatic split that only appears while the carousel is moving.
    float chroma = clamp(uVelocity * ${CFG.chroma.toFixed(4)}, -${CFG.chromaMax.toFixed(3)}, ${CFG.chromaMax.toFixed(3)});
    if (abs(chroma) > 0.0001) {
      color.r = texture2D(uMap, coverUv + vec2(chroma, 0.0)).r;
      color.b = texture2D(uMap, coverUv - vec2(chroma, 0.0)).b;
    }

    color *= uDim;

    float light = 1.0 - smoothstep(0.0, uLightRadius, distance(vWorldPos, uLightPos));
    color += uLightColor * light * uLightIntensity;

    float dither = (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
    vec3 baseColor = mix(uBgColor, color, uContentAlpha);
    // Fade the expanding card to the case-study backdrop, then back to the
    // image as it folds into its slot.
    vec3 finalColor = mix(baseColor, uProjectBg, uBlackout) + dither;
    float alpha = mix(uBgOpacity, 1.0, uContentAlpha);

    // Rounded rectangle in local slide units (1 unit == 1 CSS pixel).
    float sd = sdRoundBox((vUv - 0.5) * uSlideSize, uSlideSize * 0.5, uCornerRadius);
    float mask = 1.0 - smoothstep(-0.75, 0.75, sd);

    gl_FragColor = vec4(finalColor, alpha * uAlpha * mask);
  }
`;

export class WorkCarousel {
  private readonly host: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly projects: WorkProject[];
  private readonly events: WorkCarouselEvents;

  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly touchLayout = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private geometry!: THREE.PlaneGeometry;
  private slides: Slide[] = [];

  private width = 1;
  private height = 1;
  private cameraDistance = 1;
  private slideWidth = 1;
  private slideHeight = 1;
  private spacing = 1;
  private loopWidth = 1;
  private totalArcRad = Math.PI;
  private halfArcRad = Math.PI / 2;
  private radiusX = 1;
  private radiusZ = 1;
  private ovalRatio = 1;
  /** Distance from the first to the last centred slide. */
  private travel = 1;

  private pos = 0;
  private target = 0;
  private prevPos = 0;
  private velocity = 0;
  private currentScale: number[] = [];
  private currentCurve: number[] = [];
  private hoverPull: number[] = [];
  private hoverOriginX: number[] = [];
  private hoverOriginY: number[] = [];

  private readonly lightPos = new THREE.Vector3();
  private lightRadius = 1;
  private tiltTargetX = 0;
  private tiltTargetY = 0;
  private tiltX = 0;
  private tiltY = 0;
  private lightTargetX = 0;
  private lightTargetY = 0;
  private lightX = 0;
  private lightY = 0;

  private activeIndex = 0;
  private started = false;
  private isVisible = false;
  private disposed = false;
  private prepared = false;
  private dragging = false;
  private rafId = 0;
  private lastTime = 0;
  private resizeRaf = 0;
  private warmRaf = 0;
  private uploadRaf = 0;
  private readonly uploadQueue: THREE.Texture[] = [];
  private warmed = false;

  private readonly arc = { value: this.reducedMotion ? 1 : 0 };

  private suppressClick = false;
  private hasPointer = false;
  private hoverNdcX = 0;
  private hoverNdcY = 0;
  private hoveredIndex: number | null = null;
  private cursor = '';

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly scratch: ScratchTransform = {
    x: 0,
    z: 0,
    rotY: 0,
    scaleX: 1,
    scaleY: 1,
    curve: 0,
    dim: 1,
    alpha: 0,
  };

  private visibilityObserver?: IntersectionObserver;
  private resizeObserver?: ResizeObserver;
  private arcTween?: gsap.core.Tween;

  // ── card ⇄ case-study expansion ─────────────────────────────
  private transitionIndex: number | null = null;
  private closing = false;
  private closeNotified = false;
  private heroOpenAmount = 0;
  private heroTween?: gsap.core.Tween;
  private closeSettleTimer = 0;
  private edgeProgress = 0;
  private readonly pullOrigin = { x: 0.5, y: 0.5 };
  private readonly projectBg = new THREE.Vector3(247 / 255, 247 / 255, 247 / 255);
  private readonly transitionStart: MeshTransform = {
    x: 0, y: 0, z: 0, rotY: 0, scaleX: 1, scaleY: 1, curve: 0, dim: 1,
  };
  private readonly transitionState = {
    x: 0, y: 0, z: 0, rotY: 0, scaleX: 1, scaleY: 1, curve: 0, dim: 1,
    wrap: 1, pull: 0,
  };
  private readonly coverScratch = {
    x: 0, y: 0, z: 0, rotY: 0, scaleX: 1, scaleY: 1, curve: 0, dim: 1,
  };
  private closeSnapshot: (MeshTransform & { wrap: number; pull: number }) | null = null;

  constructor(
    host: HTMLElement,
    stage: HTMLElement,
    projects: WorkProject[],
    events: WorkCarouselEvents = {},
  ) {
    this.host = host;
    this.stage = stage;
    this.projects = projects;
    this.events = events;

    const projectBg = this.readCssColor('--project-bg');
    if (projectBg) this.projectBg.set(...projectBg);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.host.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    this.currentScale = new Array(projects.length).fill(1);
    this.currentCurve = new Array(projects.length).fill(0);
    this.hoverPull = new Array(projects.length).fill(0);
    this.hoverOriginX = new Array(projects.length).fill(0.5);
    this.hoverOriginY = new Array(projects.length).fill(0.5);

    this.layout();
    this.createSlides();
    this.attachEvents();
    this.observe();

    // Pay for the card shader now, while the section is still below the fold.
    // Compiling it lazily on the first visible frame stalls the scroll exactly
    // when the about section hands over to work.
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.frame);

    if (this.reducedMotion) this.started = true;
  }

  // ── public API ───────────────────────────────────────────────

  /** 0 = first slide centred, 1 = last slide centred. */
  setProgress(progress: number): void {
    this.target = -clamp(progress, 0, 1) * this.travel;
  }

  get currentProgress(): number {
    return this.travel > 0 ? clamp(-this.pos / this.travel, 0, 1) : 0;
  }

  /** Total carousel distance between the first and last slide, in px. */
  get slideTravel(): number {
    return this.travel;
  }

  startIntro(): void {
    if (this.started) return;
    this.started = true;
    if (this.reducedMotion) {
      this.arc.value = 1;
      return;
    }
    this.arcTween?.kill();
    this.arcTween = gsap.to(this.arc, {
      value: 1,
      duration: CFG.arcIntroDuration,
      ease: CFG.arcIntroEase,
    });
  }

  /**
   * Uploads the textures and compiles the shader. Triggered roughly 1200px
   * before the work section: doing this at page load makes the visible hero
   * canvas compete for the GPU (it flickers on phones), and doing it on the
   * first visible frame stalls the scroll.
   */
  prepare(): void {
    if (this.prepared || this.disposed) return;
    this.prepared = true;

    // Upload the textures one per frame instead of in a single burst: six
    // texture uploads plus mipmaps in one frame is a several-hundred-ms
    // freeze, and that freeze is very visible inside the about section.
    for (const slide of this.slides) {
      if (slide.texture) this.uploadQueue.push(slide.texture);
    }
    if (!this.uploadQueue.length) {
      this.warmUp();
      return;
    }
    this.pumpUploads();
  }

  /** Uploads at most one queued texture per frame. */
  private pumpUploads(): void {
    if (this.disposed || this.uploadRaf) return;
    this.uploadRaf = requestAnimationFrame(() => {
      this.uploadRaf = 0;
      if (this.disposed) return;
      const texture = this.uploadQueue.shift();
      if (texture) this.renderer.initTexture(texture);
      if (this.uploadQueue.length) {
        this.pumpUploads();
      } else {
        this.warmUp();
      }
    });
  }

  setDragging(dragging: boolean): void {
    this.dragging = dragging;
    if (dragging) {
      this.hoveredIndex = null;
      this.setCursor('grabbing');
    } else {
      this.setCursor('');
    }
  }

  /** Called after a real drag so the trailing click is not treated as a tap. */
  notifyDrag(): void {
    this.suppressClick = true;
    window.setTimeout(() => {
      this.suppressClick = false;
    }, 150);
  }

  // ── card expansion / collapse ───────────────────────────────

  /** Expand a slide into the full-viewport holder cover. */
  expand(
    index: number,
    uv: { x: number; y: number } | null,
    animate: boolean,
  ): void {
    const slide = this.slides[index];
    if (!slide) return;
    if (this.transitionIndex !== null && this.transitionIndex !== index) {
      this.releaseTransition();
    }

    this.transitionIndex = index;
    this.closing = false;
    this.closeNotified = false;
    this.closeSnapshot = null;
    this.heroTween?.kill();
    this.heroTween = undefined;

    const mesh = slide.mesh;
    const uniforms = slide.uniforms;
    const start = {
      x: mesh.position.x,
      y: mesh.position.y,
      z: mesh.position.z,
      rotY: mesh.rotation.y,
      scaleX: mesh.scale.x,
      scaleY: mesh.scale.y,
      curve: uniforms['uCurve'].value as number,
      dim: uniforms['uDim'].value as number,
    };
    Object.assign(this.transitionStart, start);
    Object.assign(this.transitionState, start, {
      wrap: uniforms['uWrapAmount'].value as number,
      pull: 0,
    });

    this.pullOrigin.x = uv?.x ?? 0.5;
    this.pullOrigin.y = uv?.y ?? 0.5;
    this.edgeProgress = this.heroOpenAmount;
    this.hoveredIndex = null;
    this.setCursor('');

    if (!animate || this.reducedMotion) {
      this.heroOpenAmount = 1;
      this.edgeProgress = 1;
      this.closing = false;
      this.snapTransitionToCover();
      return;
    }

    const { heroOpenDuration } = CFG;
    const state = { v: this.heroOpenAmount };
    this.heroTween = gsap.to(state, {
      v: 1,
      duration: heroOpenDuration,
      ease: 'expo.out',
      onUpdate: () => {
        this.heroOpenAmount = state.v;
      },
    });
  }

  /** Fold the expanded slide back into the slot it came from. */
  collapse(animate: boolean): void {
    if (this.transitionIndex === null) {
      this.events.onClosed?.();
      return;
    }
    if (this.closing) return;

    const index = this.transitionIndex;
    this.closing = true;
    this.closeNotified = false;
    this.heroTween?.kill();
    this.heroTween = undefined;

    this.computeTransform(index, 0, this.scratch);
    this.closeSnapshot = {
      x: this.scratch.x,
      y: 0,
      z: this.scratch.z,
      rotY: this.scratch.rotY,
      scaleX: this.scratch.scaleX,
      scaleY: this.scratch.scaleY,
      curve: this.scratch.curve,
      dim: this.scratch.dim,
      wrap: 1,
      pull: 0,
    };

    const from = this.heroOpenAmount;
    if (!animate || this.reducedMotion || from <= 0.0001) {
      this.heroOpenAmount = 0;
      this.edgeProgress = 0;
      this.snapTransitionToSnapshot(this.closeSnapshot);
      this.finishCollapse();
      return;
    }

    const state = { v: from };
    this.heroTween = gsap.to(state, {
      v: 0,
      duration: Math.max(0.05, CFG.heroCloseDuration * from),
      ease: 'expo.out',
      onUpdate: () => {
        this.heroOpenAmount = state.v;
      },
      onComplete: () => {
        this.heroOpenAmount = 0;
        // The frame loop normally settles first; this guards against a hidden
        // or throttled frame loop leaving the overlay mounted forever.
        window.clearTimeout(this.closeSettleTimer);
        this.closeSettleTimer = window.setTimeout(() => {
          if (this.closing && this.closeSnapshot) {
            this.snapTransitionToSnapshot(this.closeSnapshot);
            this.finishCollapse();
          }
        }, 220);
      },
    });
  }

  /** Swap which slide is expanded while the case study is already open. */
  swapExpanded(index: number): void {
    const slide = this.slides[index];
    if (!slide) return;
    const same = this.transitionIndex === index;
    this.heroTween?.kill();
    this.heroTween = undefined;
    this.closing = false;
    this.closeNotified = false;
    this.closeSnapshot = null;
    this.transitionIndex = index;
    this.heroOpenAmount = 1;
    this.edgeProgress = 1;
    this.pullOrigin.x = 0.5;
    this.pullOrigin.y = 0.5;

    if (!same) {
      Object.assign(this.transitionStart, this.holderCoverTarget());
    }
    Object.assign(this.transitionState, this.holderCoverTarget(), {
      wrap: 0,
      pull: 0,
    });
    this.snapTransitionToCover();
  }

  /** Jump the carousel (and its easing target) to a progress immediately. */
  snapToProgress(progress: number): void {
    const clamped = clamp(progress, 0, 1);
    this.target = -clamped * this.travel;
    this.pos = this.target;
    this.prevPos = this.pos;
    this.velocity = 0;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    cancelAnimationFrame(this.rafId);
    cancelAnimationFrame(this.resizeRaf);
    cancelAnimationFrame(this.warmRaf);
    cancelAnimationFrame(this.uploadRaf);
    this.arcTween?.kill();
    this.heroTween?.kill();
    window.clearTimeout(this.closeSettleTimer);

    this.visibilityObserver?.disconnect();
    this.resizeObserver?.disconnect();
    this.detachEvents();

    for (const slide of this.slides) {
      gsap.killTweensOf(slide.uniforms['uContentAlpha']);
      slide.texture?.dispose();
      (slide.mesh.material as THREE.Material).dispose();
      this.scene.remove(slide.mesh);
    }
    this.slides = [];
    this.geometry?.dispose();

    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  // ── setup ────────────────────────────────────────────────────

  private layout(): void {
    const width = Math.max(1, this.host.clientWidth || window.innerWidth);
    const height = Math.max(1, this.host.clientHeight || window.innerHeight);
    this.width = width;
    this.height = height;

    // Preserve how far through the collection we are across resizes.
    const positionProgress = this.travel > 0 ? clamp(-this.pos / this.travel, 0, 1) : 0;
    const targetProgress = this.travel > 0 ? clamp(-this.target / this.travel, 0, 1) : 0;

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);

    const fovRad = THREE.MathUtils.degToRad(CFG.fov);
    this.cameraDistance = height / (2 * Math.tan(fovRad / 2));

    if (!this.camera) {
      this.camera = new THREE.PerspectiveCamera(
        CFG.fov,
        width / height,
        0.1,
        this.cameraDistance * 6,
      );
    } else {
      this.camera.aspect = width / height;
      this.camera.far = this.cameraDistance * 6;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(0, 0, this.cameraDistance);
    this.camera.lookAt(0, 0, 0);

    const compact = width < CFG.compactBreakpoint;
    const mobile = width < CFG.mobileBreakpoint;
    const factor = mobile
      ? CFG.widthFactorMobile
      : compact
        ? CFG.widthFactorCompact
        : CFG.widthFactorDesktop;
    const gap = mobile ? CFG.gapMobile : compact ? CFG.gapCompact : CFG.gapDesktop;

    this.slideWidth = Math.min(CFG.maxSlideWidth, width * factor);
    this.slideHeight = this.slideWidth * (mobile ? CFG.aspectMobile : CFG.aspectDesktop);

    // Never let a card eat the strip reserved for the dock on short screens.
    const maxHeight = height * CFG.maxSlideHeightFactor;
    if (this.slideHeight > maxHeight) {
      this.slideHeight = maxHeight;
      this.slideWidth = this.slideHeight / (mobile ? CFG.aspectMobile : CFG.aspectDesktop);
    }

    this.spacing = this.slideWidth + gap;

    this.totalArcRad = THREE.MathUtils.degToRad(CFG.totalArcDeg);
    this.halfArcRad = this.totalArcRad / 2;
    this.loopWidth = this.projects.length * this.spacing;
    // Keep the arc radius matched to a six-card collection even when there are
    // fewer projects, so the centred card stays large and the side cards keep
    // their open, expanded spread instead of curling in tightly.
    const arcSlides = Math.max(this.projects.length, 6);
    this.radiusX = (arcSlides * this.spacing) / this.totalArcRad;
    this.radiusZ = this.radiusX * CFG.radiusZRatio;
    this.ovalRatio = this.radiusZ / this.radiusX;

    this.travel = Math.max(1, (this.projects.length - 1) * this.spacing);
    this.pos = -positionProgress * this.travel;
    this.target = -targetProgress * this.travel;
    this.prevPos = this.pos;

    this.lightRadius = this.slideWidth * CFG.lightRadiusFactor;
    this.lightPos.set(this.lightX, this.lightY, this.slideWidth * CFG.lightZ);

    this.syncThemeColors();

    this.geometry?.dispose();
    this.geometry = new THREE.PlaneGeometry(this.slideWidth, this.slideHeight, 32, 16);

    const cornerRadius = Math.max(CFG.cornerRadiusMin, this.slideWidth * CFG.cornerRadiusFactor);

    for (const slide of this.slides) {
      slide.mesh.geometry = this.geometry;
      slide.uniforms['uPanelRadius'].value = this.radiusX;
      slide.uniforms['uPanelOvalRatio'].value = this.ovalRatio;
      slide.uniforms['uSlideSize'].value.set(this.slideWidth, this.slideHeight);
      slide.uniforms['uCornerRadius'].value = cornerRadius;
      slide.uniforms['uLightRadius'].value = this.lightRadius;
      this.refreshCover(slide);
    }

    if (this.transitionIndex !== null && !this.closing && this.heroOpenAmount > 0.999) {
      this.snapTransitionToCover();
    }
  }

  private createSlides(): void {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.projects.forEach((project, index) => {
      const uniforms = this.createUniforms();
      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(this.geometry, material);
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.userData['index'] = index;
      mesh.userData['project'] = project;
      this.scene.add(mesh);

      const slide: Slide = {
        mesh,
        uniforms,
        project,
        texture: null,
        cover: { x: 1, y: 1, ox: 0, oy: 0 },
        fullCover: { x: 1, y: 1, ox: 0, oy: 0 },
      };
      this.slides.push(slide);

      loader.load(
        this.textureUrl(project.image),
        (texture) => {
          if (this.disposed) {
            texture.dispose();
            return;
          }
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = anisotropy;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;
          texture.generateMipmaps = true;
          texture.needsUpdate = true;

          slide.texture?.dispose();
          slide.texture = texture;
          slide.uniforms['uMap'].value = texture;
          // Only touch the GPU once the section has been prepared, so the
          // upload cannot interrupt the hero while the page is at the top.
          if (this.prepared) {
            this.uploadQueue.push(texture);
            this.pumpUploads();
          }
          this.refreshCover(slide);
          this.revealContent(slide, index);
        },
        undefined,
        () => {
          if (this.disposed) return;
          const texture = this.createFallbackTexture(project, index);
          slide.texture?.dispose();
          slide.texture = texture;
          slide.uniforms['uMap'].value = texture;
          if (this.prepared) {
            this.uploadQueue.push(texture);
            this.pumpUploads();
          }
          this.refreshCover(slide);
          this.revealContent(slide, index);
        },
      );
    });
  }

  private warmUp(): void {
    if (this.disposed) return;
    if (this.warmed) {
      this.scheduleWarmRender();
      return;
    }
    this.warmed = true;
    // Compile asynchronously where the browser supports it, so the shader
    // build does not block the main thread during page load either.
    const draw = () => this.scheduleWarmRender();
    this.renderer.compileAsync(this.scene, this.camera).then(draw, () => {
      if (this.disposed) return;
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        return;
      }
      draw();
    });
  }

  /**
   * Draws the scene once while the section is still below the fold, so the
   * first visible frame does not pay for pipeline warm-up. Skipped once the
   * user has actually reached the carousel.
   */
  private scheduleWarmRender(): void {
    if (this.disposed || this.isVisible || this.warmRaf) return;
    this.warmRaf = requestAnimationFrame(() => {
      this.warmRaf = 0;
      if (this.disposed || this.isVisible) return;
      this.renderSlides(1 / 60, 0);
      this.renderer.render(this.scene, this.camera);
    });
  }

  private createUniforms(): Record<string, THREE.IUniform> {
    return {
      uMap: { value: null },
      uCoverScale: { value: new THREE.Vector2(1, 1) },
      uCoverOffset: { value: new THREE.Vector2(0, 0) },
      uSlideSize: { value: new THREE.Vector2(this.slideWidth, this.slideHeight) },
      uCornerRadius: { value: this.slideWidth * CFG.cornerRadiusFactor },
      uDim: { value: 1 },
      uAlpha: { value: 0 },
      uCurve: { value: 0 },
      uVelocity: { value: 0 },
      uWrapAmount: { value: 1 },
      uWrapAxis: { value: 0 },
      uPanelRadius: { value: this.radiusX },
      uPanelOvalRatio: { value: this.ovalRatio },
      uPullAmount: { value: 0 },
      uPullOrigin: { value: new THREE.Vector2(0.5, 0.5) },
      uLightPos: { value: this.lightPos },
      uLightColor: { value: new THREE.Vector3(...CFG.lightColor) },
      uLightIntensity: { value: CFG.lightIntensity },
      uLightRadius: { value: this.lightRadius },
      uBgColor: { value: new THREE.Vector3(...this.readBgColor()) },
      uProjectBg: { value: this.projectBg.clone() },
      uBlackout: { value: 0 },
      uBgOpacity: { value: CFG.bgOpacity },
      uContentAlpha: { value: 0 },
    };
  }

  private revealContent(slide: Slide, index: number): void {
    if (this.reducedMotion) {
      slide.uniforms['uContentAlpha'].value = 1;
      return;
    }
    gsap.to(slide.uniforms['uContentAlpha'], {
      value: 1,
      duration: 1.1,
      delay: index * 0.045,
      ease: 'power2.out',
      overwrite: true,
    });
  }

  private refreshCover(slide: Slide): void {
    const texture = slide.texture;
    if (!texture) return;
    const image = texture.image as { width?: number; height?: number } | undefined;
    if (!image?.width || !image?.height) return;

    const imageAspect = image.width / image.height;
    const slotAspect = this.slideWidth / this.slideHeight;

    if (imageAspect > slotAspect) {
      const scale = slotAspect / imageAspect;
      slide.cover = { x: scale, y: 1, ox: (1 - scale) / 2, oy: 0 };
    } else {
      const scale = imageAspect / slotAspect;
      slide.cover = { x: 1, y: scale, ox: 0, oy: (1 - scale) / 2 };
    }

    // Full-viewport cover for the expanded card, so the photo fills the screen
    // without stretching once the card stretches past its landscape aspect.
    const viewAspect = this.width / Math.max(1, this.height);
    if (imageAspect > viewAspect) {
      const scale = viewAspect / imageAspect;
      slide.fullCover = { x: scale, y: 1, ox: (1 - scale) / 2, oy: 0 };
    } else {
      const scale = imageAspect / viewAspect;
      slide.fullCover = { x: 1, y: scale, ox: 0, oy: (1 - scale) / 2 };
    }

    (slide.uniforms['uCoverScale'].value as THREE.Vector2).set(slide.cover.x, slide.cover.y);
    (slide.uniforms['uCoverOffset'].value as THREE.Vector2).set(slide.cover.ox, slide.cover.oy);
  }

  private readCssColor(variable: string): [number, number, number] | null {
    const raw = getComputedStyle(document.documentElement)
      .getPropertyValue(variable)
      .trim();
    const hex = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hex) {
      const value = hex[1].length === 3
        ? hex[1].split('').map((c) => c + c).join('')
        : hex[1];
      return [
        parseInt(value.slice(0, 2), 16) / 255,
        parseInt(value.slice(2, 4), 16) / 255,
        parseInt(value.slice(4, 6), 16) / 255,
      ];
    }
    const rgb = raw.match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/);
    if (rgb) return [+rgb[1] / 255, +rgb[2] / 255, +rgb[3] / 255];
    return null;
  }

  /**
   * Phones draw each card at roughly 800 device pixels, so pulling (and
   * uploading) the full 1600px image is wasted bandwidth and GPU time.
   */
  private textureUrl(url: string): string {
    const narrow =
      typeof window !== 'undefined' &&
      window.matchMedia(`(max-width: ${CFG.mobileBreakpoint}px)`).matches;
    return narrow ? url.replace('w=1600', 'w=900') : url;
  }

  private createFallbackTexture(project: WorkProject, index: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    const gradient = ctx.createLinearGradient(0, 0, 1600, 900);
    gradient.addColorStop(0, project.accent[0]);
    gradient.addColorStop(1, project.accent[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1600, 900);

    const glow = ctx.createRadialGradient(1180, 220, 20, 1180, 220, 720);
    glow.addColorStop(0, 'rgba(255,255,255,0.32)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1600, 900);

    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1;
    for (let x = -900; x < 1800; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 900, 900);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.font = '600 240px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(index + 1).padStart(2, '0'), 1520, 300);

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.font = '600 112px Inter, system-ui, sans-serif';
    ctx.fillText(project.title, 92, 760);
    ctx.font = '500 30px Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.fillText(`${project.category.toUpperCase()}  ·  ${project.year}`, 96, 818);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    return texture;
  }

  // ── interaction ──────────────────────────────────────────────

  private attachEvents(): void {
    this.stage.addEventListener('pointermove', this.onPointerMove);
    this.stage.addEventListener('pointerleave', this.onPointerLeave);
    this.stage.addEventListener('click', this.onClick);
  }

  private detachEvents(): void {
    this.stage.removeEventListener('pointermove', this.onPointerMove);
    this.stage.removeEventListener('pointerleave', this.onPointerLeave);
    this.stage.removeEventListener('click', this.onClick);
  }

  private readBgColor(): [number, number, number] {
    const raw = getComputedStyle(this.host).backgroundColor;
    const match = raw.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!match) return [181 / 255, 181 / 255, 173 / 255];
    return [+match[1] / 255, +match[2] / 255, +match[3] / 255];
  }

  private syncThemeColors(): void {
    const bg = this.readBgColor();
    for (const slide of this.slides) {
      (slide.uniforms['uBgColor'].value as THREE.Vector3).set(bg[0], bg[1], bg[2]);
    }
  }

  private observe(): void {
    this.visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const wasVisible = this.isVisible;
        this.isVisible = entry.isIntersecting;
        if (this.isVisible && !wasVisible) {
          this.lastTime = performance.now();
          this.prevPos = this.pos;
          this.velocity = 0;
          this.startIntro();
        }
        if (!this.isVisible) {
          this.hoveredIndex = null;
          this.hasPointer = false;
          this.tiltTargetX = 0;
          this.tiltTargetY = 0;
        }
      },
      { threshold: 0.12 },
    );
    this.visibilityObserver.observe(this.stage);

    this.resizeObserver = new ResizeObserver(() => {
      if (this.resizeRaf) return;
      this.resizeRaf = requestAnimationFrame(() => {
        this.resizeRaf = 0;
        if (this.disposed) return;
        this.layout();
      });
    });
    this.resizeObserver.observe(this.host);
  }

  private onPointerMove = (event: PointerEvent): void => {
    if (this.dragging || this.touchLayout || !this.isVisible) return;

    const rect = this.stage.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    this.hoverNdcX = x;
    this.hoverNdcY = -y;
    this.hasPointer = true;
    this.tiltTargetX = x * CFG.tiltAmount;
    this.tiltTargetY = -y * CFG.tiltAmount;
    this.lightTargetX = -x * this.slideWidth * CFG.lightShift;
    this.lightTargetY = y * this.slideWidth * CFG.lightShift;
  };

  private onPointerLeave = (): void => {
    this.hasPointer = false;
    this.hoveredIndex = null;
    this.tiltTargetX = 0;
    this.tiltTargetY = 0;
    this.lightTargetX = 0;
    this.lightTargetY = 0;
    if (!this.dragging) this.setCursor('');
  };

  private onClick = (event: MouseEvent): void => {
    if (this.suppressClick || this.dragging || this.transitionIndex !== null) return;
    const target = event.target as Element | null;
    if (target?.closest('button, a')) return;

    const rect = this.stage.getBoundingClientRect();
    this.pointerNdc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -(((event.clientY - rect.top) / rect.height) * 2 - 1),
    );
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(
      this.slides.filter((slide) => slide.mesh.visible).map((slide) => slide.mesh),
      false,
    );
    if (!hits.length) return;

    const index = hits[0].object.userData['index'] as number;
    const project = hits[0].object.userData['project'] as WorkProject;

    if (index === this.activeIndex) {
      const uv = hits[0].uv;
      this.events.onOpen?.(project, index, uv ? { x: uv.x, y: uv.y } : null);
      return;
    }
    this.events.onSelect?.(index);
  };

  // ── motion ───────────────────────────────────────────────────

  private computeTransform(index: number, velocity: number, out: ScratchTransform): void {
    const loopWidth = this.loopWidth;
    let position = index * this.spacing + this.pos;
    position = ((position % loopWidth) + loopWidth) % loopWidth;
    if (position > loopWidth / 2) position -= loopWidth;

    const angle = position / this.radiusX;
    const arcX = Math.sin(angle) * this.radiusX;
    const arcZ = (Math.cos(angle) - 1) * this.radiusZ;
    const arcRotY = angle * this.ovalRatio;
    const open = this.arc.value;

    out.x = lerp(position, arcX, open);
    out.z = lerp(0, arcZ, open);
    out.rotY = lerp(0, arcRotY, open);

    const edge = Math.min(1, Math.abs(angle) / this.halfArcRad);
    const scale = Math.max(CFG.edgeScale, 1 - edge * CFG.edgeScaleRange);
    const scaleTarget = lerp(1, scale, open);
    this.currentScale[index] += (scaleTarget - this.currentScale[index]) * CFG.scaleSmoothing;

    const closedScale = lerp(CFG.arcClosedScale, 1, open);
    const stretch = Math.min(Math.abs(velocity) * CFG.velocityStretch, CFG.velocityStretchMax);

    out.scaleX = this.currentScale[index] * (1 + stretch) * closedScale;
    out.scaleY = this.currentScale[index] * (1 - stretch * CFG.velocitySquash) * closedScale;
    out.dim = 0.55 + 0.45 * this.currentScale[index];

    const curve = lerp(0, edge * CFG.maxCurve, open);
    this.currentCurve[index] += (curve - this.currentCurve[index]) * CFG.scaleSmoothing;
    out.curve = this.currentCurve[index];

    // Keep side cards fully opaque: they simply leave the viewport as they
    // travel around the arc, with no edge-dissolve transparency.
    out.alpha = 1;
  }

  private frame = (time: number): void => {
    this.rafId = requestAnimationFrame(this.frame);
    if (this.disposed) return;

    const dt = Math.min((time - this.lastTime) / 1000, 0.05) || 1 / 60;
    this.lastTime = time;

    if (document.hidden) return;
    if (!this.isVisible && this.transitionIndex === null) return;

    const smoothing = this.reducedMotion ? 1 : easeTo(CFG.smoothing, dt);
    this.pos += (this.target - this.pos) * smoothing;

    const delta = this.pos - this.prevPos;
    this.prevPos = this.pos;
    const frameDelta = (delta * (1 / 60)) / dt;
    this.velocity +=
      (frameDelta - this.velocity) * (this.reducedMotion ? 1 : easeTo(CFG.velocitySmoothing, dt));
    const smoothedVelocity = this.reducedMotion
      ? 0
      : clamp(this.velocity, -CFG.maxVelocity, CFG.maxVelocity);

    if (!this.touchLayout && !this.reducedMotion) {
      const tiltEase = easeTo(CFG.smoothing, dt);
      const expanded = this.heroOpenAmount > 0.5;
      const tiltTargetX = expanded ? 0 : this.tiltTargetX;
      const tiltTargetY = expanded ? 0 : this.tiltTargetY;
      const lightTargetX = expanded ? 0 : this.lightTargetX;
      const lightTargetY = expanded ? 0 : this.lightTargetY;
      this.tiltX += (tiltTargetX - this.tiltX) * tiltEase;
      this.tiltY += (tiltTargetY - this.tiltY) * tiltEase;
      this.lightX += (lightTargetX - this.lightX) * tiltEase;
      this.lightY += (lightTargetY - this.lightY) * tiltEase;
      this.camera.position.x = this.tiltX;
      this.camera.position.y = this.tiltY;
      this.camera.lookAt(0, 0, 0);
      this.lightPos.x = this.lightX;
      this.lightPos.y = this.lightY;
    }

    this.updateHover(dt);
    this.renderSlides(dt, smoothedVelocity);
    this.renderer.render(this.scene, this.camera);
    this.emitState();
  };

  private updateHover(dt: number): void {
    if (
      this.touchLayout ||
      !this.hasPointer ||
      this.dragging ||
      this.reducedMotion ||
      this.transitionIndex !== null ||
      this.heroOpenAmount > 0.01
    ) {
      if (!this.dragging) this.setCursor('');
      this.hoveredIndex = null;
      return;
    }

    this.pointerNdc.set(this.hoverNdcX, this.hoverNdcY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const visible = this.slides.filter((slide) => slide.mesh.visible).map((slide) => slide.mesh);
    const hits = this.raycaster.intersectObjects(visible, false);

    if (hits.length) {
      const hit = hits[0];
      const index = hit.object.userData['index'] as number;
      this.hoveredIndex = index;
      this.setCursor('pointer');
      if (hit.uv) {
        const ease = easeTo(CFG.hoverSmoothing, dt);
        this.hoverOriginX[index] += (hit.uv.x - this.hoverOriginX[index]) * ease;
        this.hoverOriginY[index] += (hit.uv.y - this.hoverOriginY[index]) * ease;
      }
    } else {
      this.hoveredIndex = null;
      this.setCursor('');
    }
  }

  private renderSlides(dt: number, velocity: number): void {
    const hoverEase = easeTo(CFG.hoverSmoothing, dt);
    const heroAlpha = 1 - clamp(this.heroOpenAmount, 0, 1);
    const baseCorner = Math.max(CFG.cornerRadiusMin, this.slideWidth * CFG.cornerRadiusFactor);

    for (let index = 0; index < this.slides.length; index++) {
      const slide = this.slides[index];
      const mesh = slide.mesh;
      this.computeTransform(index, velocity, this.scratch);

      if (index === this.transitionIndex) {
        this.updateTransition(dt, velocity);
        continue;
      }

      mesh.position.set(this.scratch.x, 0, this.scratch.z);
      mesh.rotation.y = this.scratch.rotY;
      mesh.scale.set(this.scratch.scaleX, this.scratch.scaleY, 1);
      mesh.renderOrder = 0;

      const uniforms = slide.uniforms;
      const alpha = this.scratch.alpha * heroAlpha;
      uniforms['uCurve'].value = this.scratch.curve;
      uniforms['uDim'].value = this.scratch.dim;
      uniforms['uVelocity'].value = velocity;
      uniforms['uWrapAmount'].value = 1;
      uniforms['uAlpha'].value = alpha;
      uniforms['uBlackout'].value = 0;
      uniforms['uCornerRadius'].value = baseCorner;
      (uniforms['uCoverScale'].value as THREE.Vector2).set(slide.cover.x, slide.cover.y);
      (uniforms['uCoverOffset'].value as THREE.Vector2).set(slide.cover.ox, slide.cover.oy);
      mesh.visible = alpha > CFG.alphaCutoff;

      const pullTarget = !this.touchLayout && this.hoveredIndex === index ? CFG.hoverPull : 0;
      this.hoverPull[index] += (pullTarget - this.hoverPull[index]) * hoverEase;
      if (this.hoverPull[index] < 0.05) this.hoverPull[index] = 0;
      uniforms['uPullAmount'].value = this.hoverPull[index];
      (uniforms['uPullOrigin'].value as THREE.Vector2).set(
        this.hoverOriginX[index],
        this.hoverOriginY[index],
      );
    }
  }

  // ── expansion internals ─────────────────────────────────────

  private holderCoverTarget(): MeshTransform {
    const fovRad = THREE.MathUtils.degToRad(CFG.fov);
    const visibleHeight = 2 * this.cameraDistance * Math.tan(fovRad / 2);
    const overshoot = CFG.heroCoverOvershoot;
    return {
      x: 0,
      y: 0,
      z: 0,
      rotY: 0,
      scaleX: (visibleHeight * this.camera.aspect * overshoot) / this.slideWidth,
      scaleY: (visibleHeight * overshoot) / this.slideHeight,
      curve: 0,
      dim: 1,
    };
  }

  private snapTransitionToCover(): void {
    const cover = this.holderCoverTarget();
    Object.assign(this.transitionState, cover, {
      wrap: this.closing ? 1 : 0,
      pull: 0,
    });
    this.edgeProgress = this.heroOpenAmount;
  }

  private snapTransitionToSnapshot(
    snapshot: MeshTransform & { wrap: number; pull: number },
  ): void {
    Object.assign(this.transitionState, snapshot);
    this.edgeProgress = this.heroOpenAmount;
  }

  private releaseTransition(): void {
    window.clearTimeout(this.closeSettleTimer);
    this.closeSettleTimer = 0;
    this.transitionIndex = null;
    this.closing = false;
    this.closeNotified = false;
    this.closeSnapshot = null;
    this.heroOpenAmount = 0;
    this.edgeProgress = 0;
    this.heroTween?.kill();
    this.heroTween = undefined;
  }

  private finishCollapse(): void {
    if (this.transitionIndex === null || this.closeNotified) return;
    this.closeNotified = true;
    window.clearTimeout(this.closeSettleTimer);
    this.closeSettleTimer = 0;
    this.transitionIndex = null;
    this.closing = false;
    this.closeSnapshot = null;
    this.heroOpenAmount = 0;
    this.edgeProgress = 0;
    this.hoverPull[this.activeIndex] = 0;
    this.events.onClosed?.();
  }

  private updateTransition(dt: number, speed: number): void {
    const index = this.transitionIndex;
    if (index === null) return;
    const slide = this.slides[index];
    if (!slide) return;

    const state = this.transitionState;
    const cover = this.holderCoverTarget();
    const target = this.coverScratch;

    if (this.closing && this.closeSnapshot) {
      const snap = this.closeSnapshot;
      const amount = clamp(this.heroOpenAmount, 0, 1);
      target.x = lerp(snap.x, cover.x, amount);
      target.y = lerp(snap.y, cover.y, amount);
      target.z = lerp(snap.z, cover.z, amount);
      target.rotY = snap.rotY;
      target.scaleX = lerp(snap.scaleX, cover.scaleX, amount);
      target.scaleY = lerp(snap.scaleY, cover.scaleY, amount);
      target.curve = snap.curve;
      target.dim = snap.dim;
    } else {
      const start = this.transitionStart;
      const amount = clamp(this.heroOpenAmount, 0, 1);
      target.x = lerp(start.x, cover.x, amount);
      target.y = lerp(start.y, cover.y, amount);
      target.z = lerp(start.z, cover.z, amount);
      target.rotY = 0;
      target.scaleX = lerp(start.scaleX, cover.scaleX, amount);
      target.scaleY = lerp(start.scaleY, cover.scaleY, amount);
      target.curve = 0;
      target.dim = 1;
    }

    const wrapTarget = this.closing ? 1 : 0;
    const velocityTarget = this.closing ? 0 : speed;

    const k = this.reducedMotion ? 1 : easeTo(CFG.heroLerp, dt);
    state.x += (target.x - state.x) * k;
    state.y += (target.y - state.y) * k;
    state.z += (target.z - state.z) * k;
    state.rotY += (target.rotY - state.rotY) * k;
    state.scaleX += (target.scaleX - state.scaleX) * k;
    state.scaleY += (target.scaleY - state.scaleY) * k;
    state.curve += (target.curve - state.curve) * k;
    state.dim += (target.dim - state.dim) * k;
    state.wrap += (wrapTarget - state.wrap) * k;
    state.pull += (velocityTarget - state.pull) * k;

    const edgeEase = this.reducedMotion ? 1 : easeTo(CFG.heroEdgeSmoothing, dt);
    this.edgeProgress += (this.heroOpenAmount - this.edgeProgress) * edgeEase;
    let pull = (this.heroOpenAmount - this.edgeProgress) * CFG.heroPull;
    if (Math.abs(this.heroOpenAmount - this.edgeProgress) < 0.01) {
      this.edgeProgress = this.heroOpenAmount;
      pull = 0;
    }

    if (this.closing && this.heroOpenAmount <= 0.0005 && this.closeSnapshot) {
      const snap = this.closeSnapshot;
      const settled =
        Math.abs(snap.x - state.x) < 0.15 &&
        Math.abs(snap.z - state.z) < 0.15 &&
        Math.abs(snap.rotY - state.rotY) < 0.0015 &&
        Math.abs(1 - state.wrap) < 0.002 &&
        Math.abs(snap.curve - state.curve) < 0.002 &&
        Math.abs(snap.dim - state.dim) < 0.002 &&
        Math.abs(snap.scaleX - state.scaleX) < 0.002 &&
        Math.abs(snap.scaleY - state.scaleY) < 0.002 &&
        Math.abs(pull) < 0.05;
      if (settled) {
        this.snapTransitionToSnapshot(snap);
        this.finishCollapse();
        return;
      }
    }

    const mesh = slide.mesh;
    mesh.position.set(state.x, state.y, state.z);
    mesh.rotation.y = state.rotY;
    mesh.scale.set(state.scaleX, state.scaleY, 1);
    mesh.visible = true;
    mesh.renderOrder = 1;

    const uniforms = slide.uniforms;
    uniforms['uCurve'].value = state.curve;
    uniforms['uDim'].value = state.dim;
    uniforms['uVelocity'].value = state.pull;
    uniforms['uWrapAmount'].value = state.wrap;
    uniforms['uAlpha'].value = 1;
    uniforms['uPullAmount'].value = pull;
    (uniforms['uPullOrigin'].value as THREE.Vector2).set(
      this.pullOrigin.x,
      this.pullOrigin.y,
    );

    const amount = clamp(this.heroOpenAmount, 0, 1);
    const baseCorner = Math.max(CFG.cornerRadiusMin, this.slideWidth * CFG.cornerRadiusFactor);
    uniforms['uCornerRadius'].value = baseCorner * clamp(1 - amount * 1.6, 0, 1);

    const coverScale = uniforms['uCoverScale'].value as THREE.Vector2;
    const coverOffset = uniforms['uCoverOffset'].value as THREE.Vector2;
    coverScale.set(
      lerp(slide.cover.x, slide.fullCover.x, amount),
      lerp(slide.cover.y, slide.fullCover.y, amount),
    );
    coverOffset.set(
      lerp(slide.cover.ox, slide.fullCover.ox, amount),
      lerp(slide.cover.oy, slide.fullCover.oy, amount),
    );

    const blackout = this.closing
      ? clamp((amount - 0.12) / 0.3, 0, 1)
      : clamp(amount / 0.5, 0, 1);
    uniforms['uBlackout'].value = blackout;
  }

  private emitState(): void {
    const n = this.projects.length;
    const progress = this.currentProgress;
    const index = clamp(Math.round(progress * (n - 1)), 0, n - 1);
    if (index !== this.activeIndex) {
      const previous = this.activeIndex;
      this.activeIndex = index;
      this.events.onActiveChange?.(index, previous);
    }
    this.events.onProgress?.(progress);
  }

  private setCursor(cursor: string): void {
    if (this.cursor === cursor) return;
    this.cursor = cursor;
    this.stage.style.cursor = cursor;
  }
}
