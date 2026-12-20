import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Wireframe globe icon — a DOM/CSS rebuild of the one on dennissnellenberg.com.
 *
 * How the original works (no WebGL, no SVG, no images):
 *  - Three `.circle` elements are full-size rings. Their inset box-shadow only
 *    paints one edge, so each one looks like a single meridian arc.
 *  - Each circle runs the same keyframes with a different negative delay.
 *    The keyframes collapse the ring to a 0.09em vertical bar at 50% and flip
 *    the shadow from the left edge to the right. Between those two extremes
 *    the arc sweeps from one limb of the sphere to the other — that sweep is
 *    what reads as a rotating 3D meridian.
 *  - Two horizontal ellipses (150% wide, clipped by the sphere) fake the
 *    equator ring and the horizon line.
 *  - The whole wireframe wobbles ±15deg, which sells the rotation.
 *
 * Everything is in `em`, based on the host size, so it stays pixel-crisp at
 * any diameter. Override `--globe-size`, `--globe-color`, `--globe-speed`.
 */
@Component({
  selector: 'app-globe-css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="globe">
      <div class="globe-wrap">
        <div class="circle"></div>
        <div class="circle"></div>
        <div class="circle"></div>
        <div class="circle-hor"></div>
        <div class="circle-hor-middle"></div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: var(--globe-size, 1.9rem);
        height: var(--globe-size, 1.9rem);
        color: var(--globe-color, currentColor);
      }

      .globe {
        position: relative;
        width: 100%;
        height: 100%;
        /* em base for every line weight below, so it scales with the size */
        font-size: var(--globe-size, 1.9rem);
        border-radius: 50%;
        overflow: hidden;
        will-change: transform;
      }

      .globe-wrap {
        position: absolute;
        top: 50%;
        left: 50%;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        overflow: hidden;
        transform: translate(-50%, -50%) rotate(30deg);
        box-shadow: inset 0 0 0 0.05em currentColor;
        animation: globe-wobble var(--globe-speed, 5.4s)
          cubic-bezier(0.35, 0, 0.65, 1) infinite;
      }

      /* Meridian = a full ellipse ring. Its width animates 100% → 0 → 100%,
         so it sweeps from the silhouette to edge-on while both ends stay
         pinned to the poles. */
      .circle {
        position: absolute;
        top: 50%;
        left: 50%;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        background: transparent;
        box-shadow: inset 0 0 0 0.05em currentColor;
        transform: translate(-50%, -50%);
        animation: globe-meridian var(--globe-meridian-speed, 2.7s) linear
          infinite;
      }

      .circle:nth-child(1) {
        animation-delay: -1.8s;
      }
      .circle:nth-child(2) {
        animation-delay: -0.9s;
      }
      .circle:nth-child(3) {
        animation-delay: 0s;
      }

      /* Equator ring */
      .circle-hor {
        position: absolute;
        top: 50%;
        left: 50%;
        width: 150%;
        height: 55%;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        box-shadow: inset 0 0 0 0.05em currentColor;
      }

      /* Horizon line */
      .circle-hor-middle {
        position: absolute;
        top: 50%;
        left: 50%;
        width: 150%;
        height: 0.05em;
        background: currentColor;
        transform: translate(-50%, -50%);
      }

      @keyframes globe-wobble {
        0% {
          transform: translate(-50%, -50%) rotate(15deg);
        }
        50% {
          transform: translate(-50%, -50%) rotate(-15deg);
        }
        100% {
          transform: translate(-50%, -50%) rotate(15deg);
        }
      }

      @keyframes globe-meridian {
        0% {
          width: 100%;
          background: transparent;
        }
        49% {
          background: transparent;
        }
        50% {
          width: 0.06em;
          background: currentColor;
        }
        51% {
          background: transparent;
        }
        100% {
          width: 100%;
          background: transparent;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .globe-wrap,
        .circle {
          animation: none;
        }
      }
    `,
  ],
})
export class GlobeCssComponent {}
