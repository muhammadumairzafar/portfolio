import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  NgZone,
} from '@angular/core';
import * as THREE from 'three';

@Component({
  selector: 'app-globe',
  template: `<canvas #canvas></canvas>`,
  styles: [`
    :host { display: block; width: 100%; height: 100%; }
    canvas { display: block; width: 100% !important; height: 100% !important; }
  `],
})
export class GlobeComponent implements OnInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private globeGroup!: THREE.Group;
  private animFrameId!: number;
  private resizeObserver!: ResizeObserver;

  constructor(private ngZone: NgZone) {}

  ngOnInit(): void {
    this.ngZone.runOutsideAngular(() => this.init());
  }

  private init(): void {
    const canvas = this.canvasRef.nativeElement;
    const parent = canvas.parentElement!;

    // ── Renderer ──────────────────────────────────────
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);

    // ── Scene + Camera ────────────────────────────────
    this.scene  = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    this.camera.position.set(0, 0, 3.0);

    // ── Group — axial tilt like a real globe ──────────
    this.globeGroup = new THREE.Group();
    this.globeGroup.rotation.z = THREE.MathUtils.degToRad(23.5);
    this.scene.add(this.globeGroup);

    const R        = 1;
    const SEGMENTS = 64;
    const lineMat  = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1.0 });

    // Helper: build a closed loop of Vector3 points
    const makePoints = (fn: (t: number) => THREE.Vector3) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= SEGMENTS; i++) {
        pts.push(fn(i / SEGMENTS));
      }
      return pts;
    };

    // ── Outer circle (equator boundary / silhouette) ──
    this.globeGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(
        makePoints(t => new THREE.Vector3(
          R * Math.cos(t * Math.PI * 2),
          R * Math.sin(t * Math.PI * 2),
          0,
        )),
      ),
      lineMat,
    ));

    // ── Latitude rings — 3 rings ──────────────────────
    const latAngles = [-45, 0, 45];
    for (const deg of latAngles) {
      const phi = THREE.MathUtils.degToRad(deg);
      const r   = R * Math.cos(phi);   // ring radius at this lat
      const y   = R * Math.sin(phi);   // height

      this.globeGroup.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(
          makePoints(t => new THREE.Vector3(
            r * Math.cos(t * Math.PI * 2),
            y,
            r * Math.sin(t * Math.PI * 2),
          )),
        ),
        lineMat,
      ));
    }

    // ── Longitude meridians — 4 great circles ─────────
    const lonCount = 4;
    for (let i = 0; i < lonCount; i++) {
      const lon = (i / lonCount) * Math.PI; // half rotation — opposite side mirrors
      this.globeGroup.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(
          makePoints(t => new THREE.Vector3(
            R * Math.sin(t * Math.PI * 2) * Math.cos(lon),
            R * Math.cos(t * Math.PI * 2),
            R * Math.sin(t * Math.PI * 2) * Math.sin(lon),
          )),
        ),
        lineMat,
      ));
    }

    // ── Resize ────────────────────────────────────────
    this.resizeObserver = new ResizeObserver(() => this.onResize(parent));
    this.resizeObserver.observe(parent);
    this.onResize(parent);

    this.animate();
  }

  private onResize(parent: HTMLElement): void {
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private animate(): void {
    this.animFrameId = requestAnimationFrame(() => this.animate());
    // Spin around the tilted Y axis
    this.globeGroup.rotation.y += 0.007;
    this.renderer.render(this.scene, this.camera);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animFrameId);
    this.resizeObserver?.disconnect();
    this.renderer.dispose();
  }
}
