import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  NgZone,
} from '@angular/core';
import * as THREE from 'three';
import gsap from 'gsap';

@Component({
  selector: 'app-three-scene',
  template: `<canvas #canvas class="three-canvas"></canvas>`,
  styles: [`
    :host { display: block; width: 100%; height: 100%; }
    .three-canvas { display: block; width: 100% !important; height: 100% !important; }
  `],
})
export class ThreeSceneComponent implements OnInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;

  private solidMesh!: THREE.Mesh;
  private wireMesh!: THREE.LineSegments;
  private ballGroup!: THREE.Group;
  private cueGroup!: THREE.Group;

  private animFrameId!: number;
  private resizeObserver!: ResizeObserver;
  private visibilityObserver?: IntersectionObserver;
  private loopTimer!: ReturnType<typeof setTimeout>;
  private idleEnabled = false;
  private running = false;
  private inView = true;
  private lastW = 0;
  private lastH = 0;

  // ─── The ball rests at this world-space X ───────────────────
  // Slightly left of center so the right side is open for the cue
  private readonly BALL_REST_X = 0.0;
  private readonly BALL_RADIUS = 1.2;

  // On phones the sphere fills most of the width, so it is drawn at 85%.
  // Desktop keeps the original size.
  private ballSizeFactor = 1;

  // ─── Cue geometry constants ──────────────────────────────────
  // The cue cylinder is 7 units long. We place the group origin
  // at the TIP end, so the butt extends 7 units to the right.
  // No mesh offset needed — cylinder center is at group origin
  // but we shift the mesh right by half-length so tip = origin.
  private readonly CUE_LENGTH = 7.0;

  private state = {
    ballPosX:     0.0,   // matches BALL_REST_X
    ballPosY:    -3.2,
    ballScale:    0.0,
    ballRotZ:     0,
    wireOpacity:  1.0,
    solidOpacity: 0.0,
    cueTipX:     18.0,   // world X of the cue tip — this is what we animate
  };

  constructor(private ngZone: NgZone) {}

  ngOnInit(): void {
    this.ngZone.runOutsideAngular(() => this.init());
  }

  private init(): void {
    const canvas = this.canvasRef.nativeElement;
    const parent = canvas.parentElement!;

    // ── Renderer ─────────────────────────────────────────────
    // preserveDrawingBuffer prevents mobile Safari from flashing a blank
    // canvas between compositor commits while scrolling.
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);

    // ── Scene ─────────────────────────────────────────────────
    this.scene = new THREE.Scene();

    // ── Camera ───────────────────────────────────────────────
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    this.camera.position.set(0, 0, 7);

    // ── Ball ─────────────────────────────────────────────────
    const geo = new THREE.IcosahedronGeometry(this.BALL_RADIUS, 6);

    const solidMat = new THREE.MeshStandardMaterial({
      color: 0x111111, roughness: 0.25, metalness: 0.80,
      transparent: true, opacity: 0.0,
    });
    this.solidMesh = new THREE.Mesh(geo, solidMat);

    const wireGeo = new THREE.WireframeGeometry(geo);
    const wireMat = new THREE.LineBasicMaterial({
      color: 0x1a1a1a, transparent: true, opacity: 0.75,
    });
    this.wireMesh = new THREE.LineSegments(wireGeo, wireMat);

    this.ballGroup = new THREE.Group();
    this.ballGroup.add(this.solidMesh);
    this.ballGroup.add(this.wireMesh);
    this.scene.add(this.ballGroup);

    // ── Cue stick ────────────────────────────────────────────
    //
    // Strategy: group origin = tip of the cue.
    // The cylinder's own origin is at its center, so we shift the
    // mesh right by half the cue length so the LEFT end (tip) aligns
    // with the group origin at x=0.
    //
    //   group.position.x  →  world position of the TIP
    //   mesh.position.x = CUE_LENGTH/2  →  centers cylinder so left=0
    //
    const half = this.CUE_LENGTH / 2;

    const cueGeo = new THREE.CylinderGeometry(0.028, 0.072, this.CUE_LENGTH, 12);
    const cueMat = new THREE.MeshStandardMaterial({
      color: 0xc8a96e, roughness: 0.55, metalness: 0.1,
    });
    const cueMesh = new THREE.Mesh(cueGeo, cueMat);
    cueMesh.rotation.z = Math.PI / 2;   // lay horizontal
    cueMesh.position.x = half;           // shift right so tip is at group origin

    // Rubber tip cap — sits exactly at group origin (tip)
    const tipGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10);
    const tipMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
    const tipMesh = new THREE.Mesh(tipGeo, tipMat);
    tipMesh.rotation.z = Math.PI / 2;
    tipMesh.position.x = 0.045;         // just right of origin so it caps the tip

    this.cueGroup = new THREE.Group();
    this.cueGroup.add(cueMesh);
    this.cueGroup.add(tipMesh);
    this.cueGroup.rotation.z = -0.03;  // very slight downward angle
    this.cueGroup.visible = false;
    this.scene.add(this.cueGroup);

    // ── Lights ───────────────────────────────────────────────
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    const key = new THREE.DirectionalLight(0xffffff, 3.0);
    key.position.set(4, 5, 3);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xb5b5ad, 1.4);
    fill.position.set(-4, 1, 2);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffffff, 1.0);
    rim.position.set(0, -4, -3);
    this.scene.add(rim);

    // ── Resize ───────────────────────────────────────────────
    this.resizeObserver = new ResizeObserver(() => this.onResize(parent));
    this.resizeObserver.observe(parent);
    this.onResize(parent);

    this.playEntrance();
    this.startLoop();
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    // Stop the WebGL loop once the hero has fully left the viewport. The
    // sphere is heavy (tens of thousands of triangles) and would otherwise
    // keep rendering every frame underneath the about and work sections. A
    // small margin past the edge keeps it running until it is truly out of
    // sight, so scrolling never catches a blank canvas.
    this.visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        this.inView = entry.isIntersecting;
        if (entry.isIntersecting) this.startLoop();
        else this.stopLoop();
      },
      { threshold: 0, rootMargin: '120px 0px 120px 0px' },
    );
    this.visibilityObserver.observe(canvas);
  }

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) {
      this.stopLoop();
    } else if (this.inView) {
      this.startLoop();
    }
  };

  // ─────────────────────────────────────────────────────────────
  // ENTRANCE
  // ─────────────────────────────────────────────────────────────
  private playEntrance(): void {
    // Rotation starts immediately so the wireframe spins during entrance
    this.idleEnabled = true;

    const tl = gsap.timeline({
      delay: 0.2,
      onComplete: () => {
        // Play pool shot shortly after the entrance settles
        this.loopTimer = setTimeout(() => this.playPoolShot(), 250);
      },
    });

    tl.to(this.state, {
      ballPosY: 0, ballScale: 1.0,
      duration: 2.0, ease: 'elastic.out(1, 0.55)',
    }, 0);

    tl.to(this.state, {
      wireOpacity: 0,
      duration: 2.0, ease: 'power1.inOut',
    }, 0.4);

    tl.to(this.state, {
      solidOpacity: 1,
      duration: 1.4, ease: 'power2.inOut',
    }, 1.4);
  }

  // ─────────────────────────────────────────────────────────────
  // POOL SHOT
  // ─────────────────────────────────────────────────────────────
  private playPoolShot(): void {
    this.idleEnabled = false;

    // ── Hard-reset state to known values ─────────────────────
    this.state.ballPosX = this.BALL_REST_X;   // -1.0
    this.state.ballPosY = 0.0;
    this.state.ballRotZ = 0;

    // Cue tip starts off screen to the right. The ball is slightly smaller on
    // phones, so the contact points follow its actually rendered radius.
    const radius        = this.BALL_RADIUS * this.ballSizeFactor;
    const ballRightEdge = this.BALL_REST_X + radius;
    const aimPos        = ballRightEdge + 0.25;                 // resting aim
    const pullbackPos   = aimPos + 0.55;                        // pulled back
    const strikePos     = ballRightEdge - 0.08;                 // contact

    this.state.cueTipX = 18.0;
    this.cueGroup.visible = true;

    const tl = gsap.timeline({
      onComplete: () => {
        this.cueGroup.visible = false;
        // No re-schedule — plays once only
      },
    });

    // ── 1. Cue tip slides in from right to aim position ──────
    tl.to(this.state, {
      cueTipX: aimPos,
      duration: 0.7, ease: 'power3.out',
    }, 0);

    // ── 2. Pull back ─────────────────────────────────────────
    tl.to(this.state, {
      cueTipX: pullbackPos,
      duration: 0.22, ease: 'power2.inOut',
    }, 0.72);

    // ── 3. Strike — fast thrust ──────────────────────────────
    tl.to(this.state, {
      cueTipX: strikePos,
      duration: 0.08, ease: 'power4.in',
    }, 0.94);

    // ── 4. Ball rolls left off screen ────────────────────────
    tl.to(this.state, {
      ballPosX: -14.0,
      ballRotZ: -24,
      duration: 0.85, ease: 'power2.in',
    }, 1.02);

    // ── 5. Cue retreats right ────────────────────────────────
    tl.to(this.state, {
      cueTipX: 18.0,
      duration: 0.45, ease: 'power2.in',
    }, 1.06);

    // ── 6. Teleport ball to above screen ─────────────────────
    tl.call(() => {
      this.state.ballPosX = this.BALL_REST_X;
      this.state.ballPosY = 7.5;
      this.state.ballRotZ = 0;
      this.ballGroup.rotation.set(0, 0, 0);
    }, [], 1.95);

    // ── 7. Drop ──────────────────────────────────────────────
    tl.to(this.state, {
      ballPosY: -0.28,
      duration: 0.55, ease: 'power2.in',
    }, 1.95);

    // ── 8. Bounce 1 ──────────────────────────────────────────
    tl.to(this.state, { ballPosY:  0.62, duration: 0.24, ease: 'power2.out' }, 2.5);
    tl.to(this.state, { ballPosY: -0.1,  duration: 0.2,  ease: 'power2.in'  }, 2.74);

    // ── 9. Bounce 2 ──────────────────────────────────────────
    tl.to(this.state, { ballPosY:  0.24, duration: 0.15, ease: 'power2.out' }, 2.96);
    tl.to(this.state, { ballPosY: -0.04, duration: 0.13, ease: 'power2.in'  }, 3.11);

    // ── 10. Bounce 3 — tiny settle ────────────────────────────
    tl.to(this.state, { ballPosY:  0.08, duration: 0.09, ease: 'power2.out' }, 3.26);
    tl.to(this.state, { ballPosY:  0.0,  duration: 0.09, ease: 'power2.in'  }, 3.35);

    // ── 11. Resume idle ───────────────────────────────────────
    tl.call(() => { this.idleEnabled = true; }, [], 3.55);
  }

  // ─────────────────────────────────────────────────────────────
  // RESIZE
  // ─────────────────────────────────────────────────────────────
  private onResize(parent: HTMLElement): void {
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (w <= 0 || h <= 0 || (w === this.lastW && h === this.lastH)) return;
    this.lastW = w;
    this.lastH = h;
    this.ballSizeFactor = w <= 720 ? 0.85 : 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // Re-render immediately: setSize clears the drawing buffer, and waiting
    // for the next rAF lets ResizeObserver paint an empty frame on mobile.
    this.renderer.render(this.scene, this.camera);
  }

  // ─────────────────────────────────────────────────────────────
  // RENDER LOOP
  // ─────────────────────────────────────────────────────────────
  private startLoop(): void {
    if (this.running || document.hidden) return;
    this.running = true;
    this.animFrameId = requestAnimationFrame(this.animate);
  }

  private stopLoop(): void {
    this.running = false;
    cancelAnimationFrame(this.animFrameId);
  }

  private animate = (): void => {
    if (!this.running) return;
    this.animFrameId = requestAnimationFrame(this.animate);
    const t = performance.now() * 0.001;

    // Ball position + scale
    this.ballGroup.position.x = this.state.ballPosX;
    this.ballGroup.position.y = this.state.ballPosY;
    this.ballGroup.scale.setScalar(this.state.ballScale * this.ballSizeFactor);

    // Ball rotation
    if (this.idleEnabled) {
      this.ballGroup.rotation.y = t * 0.18;
      this.ballGroup.rotation.x = Math.sin(t * 0.11) * 0.22;
    } else {
      this.ballGroup.rotation.z = this.state.ballRotZ;
    }

    // Material opacity (skip invisible wireframe to save mobile GPU time)
    (this.solidMesh.material as THREE.MeshStandardMaterial).opacity = this.state.solidOpacity;
    (this.wireMesh.material  as THREE.LineBasicMaterial).opacity    = this.state.wireOpacity;
    this.wireMesh.visible = this.state.wireOpacity > 0.001;

    // Cue — group origin = tip, so position.x directly = tip world X
    this.cueGroup.position.x = this.state.cueTipX;

    this.renderer.render(this.scene, this.camera);
  }

  // ─────────────────────────────────────────────────────────────
  // CLEANUP
  // ─────────────────────────────────────────────────────────────
  ngOnDestroy(): void {
    this.stopLoop();
    clearTimeout(this.loopTimer);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.visibilityObserver?.disconnect();
    this.resizeObserver?.disconnect();
    this.renderer.dispose();
  }
}
