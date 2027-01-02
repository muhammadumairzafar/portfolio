import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  NgZone,
  OnDestroy,
  signal,
  ViewChild,
} from '@angular/core';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import gsap from 'gsap';
import { SmoothScrollService } from '../../../../core/services/smooth-scroll.service';
import {
  ProjectStageService,
  type WorkStageHandle,
} from '../../../../core/services/project-stage.service';
import { WorkCarousel } from './work-carousel';
import { WORK_PROJECTS } from './work-projects';
import type { WorkProject } from './work-projects';
import { ButtonHoverDirective } from '../../../../shared/button-hover/button-hover.directive';

gsap.registerPlugin(ScrollTrigger);

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Mobile carousel holds the first poster for this share of the work scroll so
 *  it has settled full-screen before sliding, then finishes at MOBILE_PROGRESS_END
 *  to leave a hold on the last poster before the contact footer slides in. */
const MOBILE_PROGRESS_START = 0.08;
const MOBILE_PROGRESS_END = 0.86;

/**
 * Work — the curved, draggable project coverflow.
 *
 * The WebGL stage itself is a faithful port of the reference carousel
 * (circular placement, bent cards, velocity warp, edge dissolve, cursor
 * light). On this page the carousel is driven by native page scroll while
 * the stage is sticky, so Lenis and ScrollTrigger keep their existing feel;
 * pointer drags and the arrows simply move the page through the stage's
 * pinned range.
 */
@Component({
  selector: 'app-work',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonHoverDirective],
  template: `
    <section class="work" id="work" #section aria-labelledby="work-title">
      <div class="work__stage" #stage>
        <div class="work__canvas" #canvasHost></div>

        <!-- Mobile editorial posters: full-bleed accent panels with the desktop
             screenshot shown whole inside a browser frame. Desktop keeps WebGL. -->
        <div class="work__mobile" #mobileTrack>
          @for (project of projects; track project.slug; let i = $index) {
            <article
              class="work-poster"
              [style.--p-a]="project.accent[0]"
              [style.--p-b]="project.accent[1]"
            >
              <div class="work-poster__bg" aria-hidden="true">
                <img [src]="project.blurImage" alt="" loading="lazy" decoding="async" />
              </div>

              <header class="work-poster__meta">
                <span class="work-poster__count">
                  {{ indexLabel(i) }} <em>/ {{ totalLabel }}</em>
                </span>
                <span class="work-poster__cat">
                  {{ project.category }} &middot; {{ project.year }}
                </span>
              </header>

              <div class="work-poster__body">
                <span class="work-poster__ghost" aria-hidden="true">{{ indexLabel(i) }}</span>
                <h3 class="work-poster__title">{{ project.title }}</h3>

                <figure class="work-poster__shot">
                  <div class="work-poster__bar" aria-hidden="true">
                    <span></span><span></span><span></span>
                    <i>{{ project.slug }}.app</i>
                  </div>
                  <img
                    [src]="project.image"
                    [alt]="project.title + ' interface preview'"
                    loading="lazy"
                    decoding="async"
                    draggable="false"
                  />
                </figure>
              </div>

              <footer class="work-poster__foot">
                <p class="work-poster__summary">{{ project.summary }}</p>
                <button
                  type="button"
                  class="work-poster__cta"
                  (click)="openMobileProject(project, i)"
                >
                  View case study <span aria-hidden="true">↗</span>
                </button>
              </footer>
            </article>
          }
        </div>

        <!-- Mobile footer hand-off: fixed-radius blur cross-faded with opacity
             instead of animating a full-screen filter radius every frame. -->
        <div class="work__blur" aria-hidden="true"></div>

        <h2 class="work__sr" id="work-title">Selected work</h2>

        <div class="work__ui" [class.is-hidden]="projectOpen()">
          <header class="work__top">
          </header>

          <div class="work__bottom">
            <div class="work__progress">
              <div class="work__ring">
                <svg viewBox="0 0 44 44" aria-hidden="true">
                  <circle class="work__ring-track" cx="22" cy="22" r="19" />
                  <circle
                    #ring
                    class="work__ring-fill"
                    cx="22"
                    cy="22"
                    r="19"
                    pathLength="1"
                  />
                </svg>
                <span class="work__ring-index">{{ counterLabel() }}</span>
              </div>
              <div class="work__caption">
                <span class="work__caption-kicker">Case study</span>
                <span class="work__caption-title">
                  {{ activeProject().category }} &middot; {{ activeProject().year }}
                </span>
              </div>
            </div>

            <div class="work__dock-wrap">
              <svg class="work__arc" viewBox="0 0 140 34" aria-hidden="true">
                <path class="work__arc-track" d="M 10 30 A 80 80 0 0 1 130 30" />
                <path
                  #arc
                  class="work__arc-fill"
                  d="M 10 30 A 80 80 0 0 1 130 30"
                  pathLength="1"
                />
              </svg>

              <div class="work__dock">
                <button
                  type="button"
                  class="work__arrow"
                  appButtonHover
                  (click)="prev()"
                  aria-label="Previous project"
                >
                  <span class="btn-fx__label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </span>
                </button>

                <div class="work__ticker" #ticker aria-hidden="true">
                  @for (project of projects; track project.slug) {
                    <span class="work__ticker-item">{{ project.title }}</span>
                  }
                </div>

                <button
                  type="button"
                  class="work__arrow"
                  appButtonHover
                  (click)="next()"
                  aria-label="Next project"
                >
                  <span class="btn-fx__label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </span>
                </button>
              </div>
            </div>

            <div class="work__total">
              <span class="work__total-label">Projects</span>
              <span class="work__total-value">{{ totalLabel }}</span>
            </div>
          </div>
        </div>

        <p class="work__sr" aria-live="polite">
          {{ activeProject().title }} — {{ activeProject().category }},
          {{ activeProject().year }}
        </p>
      </div>
    </section>
  `,
  styles: [`
    :host {
      /* One set of tokens for both themes: flip --color-bg / --color-fg at the
         root and this section follows without a special case. */
      --ink: var(--color-fg);
      --ink-82: color-mix(in srgb, var(--color-fg) 82%, transparent);
      --ink-58: color-mix(in srgb, var(--color-fg) 58%, transparent);
      --ink-45: color-mix(in srgb, var(--color-fg) 45%, transparent);
      --ink-16: color-mix(in srgb, var(--color-fg) 16%, transparent);
      --ink-10: color-mix(in srgb, var(--color-fg) 10%, transparent);
      display: block;
    }

    .work {
      position: relative;
      /* Taller run-up = slower carousel travel per pixel scrolled. The stable
         viewport height keeps the section size fixed while mobile browser
         chrome hides/shows. */
      height: calc(var(--vh100, 100svh) * 4);
      background: var(--color-bg);
    }

    /* ── WebGL stage ───────────────────────────────────────── */
    .work__stage {
      position: sticky;
      top: 0;
      height: var(--vh100, 100svh);
      overflow: hidden;
      background: var(--color-bg);
      color: var(--ink);
      cursor: grab;
      touch-action: pan-y;
      user-select: none;
      isolation: isolate;
    }

    .work__canvas {
      position: absolute;
      inset: 0;
      z-index: 0;
    }

    .work__mobile,
    .work__blur {
      display: none;
    }

    .work__ui {
      position: absolute;
      inset: 0;
      z-index: 2;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding:
        clamp(5.25rem, calc(var(--vhu) * 11), 7rem)
        clamp(1.25rem, 3vw, 2.75rem)
        clamp(1.35rem, calc(var(--vhu) * 3.6), 2.5rem);
      pointer-events: none;
      transition: opacity 0.35s ease 0.05s;
    }

    .work__ui.is-hidden {
      opacity: 0;
      transition: opacity 0.2s ease;
    }

    /* ── Top row ───────────────────────────────────────────── */
    .work__top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 1.5rem;
    }

    /* ── Bottom row ────────────────────────────────────────── */
    .work__bottom {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: end;
      gap: 1.25rem;
    }

    /* Progress ring + caption */
    .work__progress {
      display: flex;
      align-items: center;
      gap: 0.9rem;
      min-width: 0;
    }

    .work__ring {
      position: relative;
      width: 3rem;
      height: 3rem;
      flex: none;
    }

    .work__ring svg {
      width: 100%;
      height: 100%;
      transform: rotate(-90deg);
    }

    .work__ring-track,
    .work__ring-fill {
      fill: none;
      stroke-width: 1.1;
    }

    .work__ring-track {
      stroke: var(--ink-16);
    }

    .work__ring-fill {
      stroke: var(--ink);
      stroke-linecap: round;
      stroke-dasharray: 0.1667 1;
    }

    .work__ring-index {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      font-size: 0.66rem;
      letter-spacing: 0.04em;
      font-variant-numeric: tabular-nums;
    }

    .work__caption {
      display: flex;
      flex-direction: column;
      gap: 0.24rem;
      min-width: 0;
    }

    .work__caption-kicker,
    .work__total-label {
      font-size: 0.6rem;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      opacity: 0.45;
    }

    .work__caption-title {
      font-size: 0.8rem;
      letter-spacing: -0.01em;
      line-height: 1.35;
      opacity: 0.9;
      white-space: nowrap;
    }

    /* Centre dock */
    .work__dock-wrap {
      justify-self: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.55rem;
    }

    .work__arc {
      width: 132px;
      height: 30px;
      overflow: visible;
    }

    .work__arc-track,
    .work__arc-fill {
      fill: none;
      stroke-width: 1.1;
      stroke-linecap: round;
    }

    .work__arc-track {
      stroke: var(--ink-16);
    }

    .work__arc-fill {
      stroke: var(--ink-82);
      stroke-dasharray: 0.1667 1;
    }

    .work__dock {
      display: flex;
      align-items: center;
      gap: 0.15rem;
      padding: 0.3rem;
      border-radius: 999px;
      border: 1px solid var(--ink-16);
      background: color-mix(in srgb, var(--color-bg) 72%, transparent);
      box-shadow:
        0 26px 60px -28px rgba(0, 0, 0, 0.25),
        inset 0 1px 0 rgba(255, 255, 255, 0.35);
      -webkit-backdrop-filter: blur(18px) saturate(140%);
      backdrop-filter: blur(18px) saturate(140%);
      pointer-events: none;
    }

    .work__arrow {
      pointer-events: auto;
      display: grid;
      place-items: center;
      width: 2.6rem;
      height: 2.6rem;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: inherit;
      cursor: pointer;
      --fx-fill: #0f0f0f;
      transition:
        background-color 0.25s ease,
        transform 0.2s ease;
      -webkit-tap-highlight-color: transparent;
    }

    .work__arrow .btn-fx__label {
      display: grid;
      place-items: center;
    }

    .work__arrow:hover {
      background: var(--ink-10);
    }

    .work__arrow:active {
      transform: scale(0.92);
    }

    .work__arrow:focus-visible {
      outline: 2px solid var(--ink-82);
      outline-offset: 2px;
    }

    .work__arrow svg {
      width: 15px;
      height: 15px;
    }

    .work__ticker {
      position: relative;
      width: clamp(8.5rem, 15vw, 12rem);
      height: 2.6rem;
      overflow: hidden;
      pointer-events: none;
    }

    .work__ticker-item {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 0.95rem;
      font-weight: 500;
      letter-spacing: -0.015em;
      color: var(--ink);
      opacity: 0;
      will-change: transform, opacity;
    }

    .work__ticker-item:first-child {
      opacity: 1;
    }

    /* Total */
    .work__total {
      justify-self: end;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 0.24rem;
      text-align: right;
    }

    .work__total-value {
      font-size: 0.8rem;
      letter-spacing: -0.01em;
      opacity: 0.9;
      font-variant-numeric: tabular-nums;
    }

    .work__sr {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    /* ── Responsive ────────────────────────────────────────── */
    @media (max-width: 860px) {
      .work__bottom {
        grid-template-columns: 1fr auto;
      }

      .work__caption,
      .work__total {
        display: none;
      }
    }

    @media (max-width: 640px) {
      .work__canvas {
        display: none;
      }

      /* Full-screen editorial poster deck driven by the same scroll progress.
         Each poster is its own viewport-sized layer instead of living inside
         one giant 500vw strip: the phone compositor then only rasterises the
         visible slide and its immediate neighbours. */
      .work__mobile {
        position: absolute;
        inset: 0;
        z-index: 1;
        display: block;
        width: 100%;
        height: 100%;
      }

      .work-poster {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 1rem;
        overflow: hidden;
        padding: 5.4rem 1.25rem 6.3rem;
        color: #f7f6f0;
        background:
          radial-gradient(130% 85% at 85% 0%, color-mix(in srgb, var(--p-b) 78%, white), transparent 58%),
          linear-gradient(165deg, var(--p-a) 0%, var(--p-b) 100%);
        isolation: isolate;
        contain: layout style paint;
        will-change: transform;
        backface-visibility: hidden;
      }

      .work-poster__bg {
        position: absolute;
        inset: -18%;
        z-index: -2;
        opacity: 0.42;
        pointer-events: none;
      }

      .work-poster__bg img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transform: scale(1.15);
      }

      .work-poster::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: -1;
        background: linear-gradient(
          180deg,
          rgba(0, 0, 0, 0.3) 0%,
          rgba(0, 0, 0, 0.08) 38%,
          rgba(0, 0, 0, 0.66) 100%
        );
        pointer-events: none;
      }

      .work-poster__meta {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        font-size: 0.58rem;
        font-weight: 500;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: rgba(247, 246, 240, 0.72);
      }

      .work-poster__count {
        display: inline-flex;
        align-items: baseline;
        gap: 0.28rem;
        font-size: 0.82rem;
        font-weight: 600;
        letter-spacing: 0.02em;
        color: #ffffff;
        font-variant-numeric: tabular-nums;
      }

      .work-poster__count em {
        font-style: normal;
        font-size: 0.56rem;
        font-weight: 500;
        letter-spacing: 0.12em;
        opacity: 0.55;
      }

      .work-poster__cat {
        max-width: 62%;
        text-align: right;
        line-height: 1.55;
      }

      .work-poster__body {
        position: relative;
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        justify-content: center;
        padding: 0.35rem 0;
      }

      .work-poster__ghost {
        position: absolute;
        top: 50%;
        right: -0.12em;
        z-index: 0;
        font-size: clamp(11rem, 46vw, 17rem);
        font-weight: 600;
        line-height: 0.75;
        letter-spacing: -0.09em;
        color: transparent;
        -webkit-text-stroke: 1px rgba(247, 246, 240, 0.2);
        transform: translate3d(0, -54%, 0);
        pointer-events: none;
        user-select: none;
        will-change: transform;
      }

      .work-poster__title {
        position: relative;
        z-index: 2;
        margin: 0 0 -0.55rem -0.04em;
        font-size: clamp(2.65rem, 14vw, 4.9rem);
        font-weight: 600;
        line-height: 0.86;
        letter-spacing: -0.065em;
        color: #fbfaf5;
        text-shadow: 0 12px 42px rgba(0, 0, 0, 0.28);
        transform-origin: left bottom;
        transform: rotate(-2.2deg);
        will-change: transform;
      }

      .work-poster__shot {
        position: relative;
        z-index: 1;
        margin: 0;
        width: 100%;
        overflow: hidden;
        border-radius: clamp(0.8rem, 3vw, 1.1rem);
        border: 1px solid rgba(255, 255, 255, 0.2);
        background: #111111;
        box-shadow:
          0 32px 70px -24px rgba(0, 0, 0, 0.68),
          0 8px 24px -14px rgba(0, 0, 0, 0.5);
        transform: rotate(-2.2deg);
        will-change: transform;
      }

      .work-poster__bar {
        display: flex;
        align-items: center;
        gap: 0.28rem;
        height: 1.4rem;
        padding: 0 0.55rem;
        background: rgba(12, 12, 14, 0.94);
        color: rgba(255, 255, 255, 0.4);
        font-size: 0.44rem;
        letter-spacing: 0.04em;
      }

      .work-poster__bar span {
        flex: none;
        width: 0.32rem;
        height: 0.32rem;
        border-radius: 50%;
        background: currentColor;
      }

      .work-poster__bar i {
        margin-left: 0.35rem;
        font-style: normal;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .work-poster__shot img {
        display: block;
        width: 100%;
        aspect-ratio: 16 / 9;
        object-fit: cover;
      }

      .work-poster__foot {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.8rem;
      }

      .work-poster__summary {
        margin: 0;
        max-width: 300px;
        font-size: 0.78rem;
        line-height: 1.5;
        color: rgba(247, 246, 240, 0.84);
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
      }

      .work-poster__cta {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.72rem 1.05rem;
        border: 1px solid rgba(255, 255, 255, 0.35);
        border-radius: 999px;
        background: rgba(247, 246, 240, 0.96);
        color: #0f0f0f;
        font-size: 0.74rem;
        font-weight: 600;
        letter-spacing: -0.005em;
        line-height: 1;
        cursor: pointer;
        pointer-events: auto;
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.2s ease, background-color 0.2s ease;
      }

      .work-poster__cta:active {
        transform: scale(0.96);
      }

      .work-poster__cta:focus-visible {
        outline: 2px solid #f7f6f0;
        outline-offset: 3px;
      }

      /* While the contact footer slides over the pinned final slide, hold the
         stage fixed so it stops instead of scrolling away behind the footer. */
      .work__blur {
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background: rgba(15, 15, 15, 0.22);
        opacity: 0;
      }

      .work__stage.is-under-footer .work__blur {
        display: block;
        opacity: var(--work-reveal, 0);
      }

      .work__stage.is-under-footer .work__mobile {
        opacity: calc(1 - var(--work-reveal, 0) * 0.45);
        will-change: opacity;
      }

      .work__stage.is-under-footer {
        position: fixed;
        inset: 0;
        height: var(--vh100, 100svh);
        z-index: 0;
        pointer-events: none;
      }

      .work__stage.is-under-footer .work__ui {
        opacity: calc(1 - var(--work-reveal, 0) * 0.85);
      }

      .work__ui {
        padding:
          5.1rem
          1.1rem
          max(1.1rem, env(safe-area-inset-bottom));
      }

      .work__ticker {
        width: 7.4rem;
      }

      .work__dock-wrap {
        gap: 0.35rem;
      }

      /* A live backdrop blur over moving posters costs a full read-back every
         frame on phones; a near-opaque pill looks almost identical. */
      .work__dock {
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
        background: color-mix(in srgb, var(--color-bg) 88%, transparent);
      }

      .work__arc {
        width: 118px;
        height: 27px;
      }

      .work__ring {
        width: 2.7rem;
        height: 2.7rem;
      }
    }

    /* Short phones: tighten the poster so copy and CTA stay on screen. */
    @media (max-width: 640px) and (max-height: 720px) {
      .work-poster {
        gap: 0.65rem;
        padding: 4.7rem 1.1rem 5.6rem;
      }

      .work-poster__title {
        margin-bottom: -0.45rem;
        font-size: clamp(2.15rem, 12vw, 3.6rem);
      }

      .work-poster__shot {
        width: 90%;
        margin-inline: auto;
      }

      .work-poster__summary {
        font-size: 0.7rem;
        -webkit-line-clamp: 2;
      }

      .work-poster__foot {
        gap: 0.55rem;
      }

      .work-poster__cta {
        padding: 0.62rem 0.9rem;
        font-size: 0.7rem;
      }
    }

    @media (max-height: 560px) {
      .work__arc {
        display: none;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .work__arrow {
        transition: none;
      }
    }
  `],
})
export class WorkComponent implements AfterViewInit, OnDestroy, WorkStageHandle {
  @ViewChild('section', { static: true }) private sectionRef!: ElementRef<HTMLElement>;
  @ViewChild('stage', { static: true }) private stageRef!: ElementRef<HTMLElement>;
  @ViewChild('canvasHost', { static: true }) private canvasHostRef!: ElementRef<HTMLElement>;
  @ViewChild('mobileTrack', { static: true }) private mobileTrackRef!: ElementRef<HTMLElement>;
  @ViewChild('ticker', { static: true }) private tickerRef!: ElementRef<HTMLElement>;
  @ViewChild('ring', { static: true }) private ringRef!: ElementRef<SVGCircleElement>;
  @ViewChild('arc', { static: true }) private arcRef!: ElementRef<SVGPathElement>;

  readonly projects = WORK_PROJECTS;
  readonly totalLabel = String(this.projects.length).padStart(2, '0');

  private readonly active = signal(0);
  readonly activeProject = computed(() => this.projects[this.active()]);
  readonly counterLabel = computed(() =>
    String(this.active() + 1).padStart(2, '0'),
  );

  private readonly prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;

  private engine?: WorkCarousel;
  private progressTrigger?: ScrollTrigger;
  private revealMedia?: gsap.MatchMedia;
  private prepareObserver?: IntersectionObserver;
  private titleEls: HTMLElement[] = [];
  private posterEls: HTMLElement[] = [];
  private posterParts: {
    ghost?: HTMLElement | null;
    title?: HTMLElement | null;
    shot?: HTMLElement | null;
  }[] = [];
  private mobileMediaPrimed = false;
  private lastProgress = Number.NaN;
  private navTargetProgress: number | null = null;
  private navBusyUntil = 0;
  private readonly mobileQuery = window.matchMedia('(max-width: 640px)');
  private readonly onLayoutChange = () => this.syncEngine();

  private dragPointerId: number | null = null;
  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragStartScroll = 0;
  private dragLastX = 0;
  private dragLastTime = 0;
  private dragVelocity = 0;
  private dragPointerType = 'mouse';

  private readonly onRefresh = () => ScrollTrigger.refresh();

  constructor(
    private readonly zone: NgZone,
    private readonly smoothScroll: SmoothScrollService,
    private readonly stageService: ProjectStageService,
  ) {}

  /** Hide the carousel chrome while a card is expanded into a case study. */
  readonly projectOpen = computed(() => this.stageService.activeProject() !== null);

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      const stage = this.stageRef.nativeElement;

      this.titleEls = Array.from(
        this.tickerRef.nativeElement.querySelectorAll<HTMLElement>(
          '.work__ticker-item',
        ),
      );
      this.posterEls = Array.from(
        this.mobileTrackRef.nativeElement.querySelectorAll<HTMLElement>('.work-poster'),
      );
      this.posterParts = this.posterEls.map((poster) => ({
        ghost: poster.querySelector<HTMLElement>('.work-poster__ghost'),
        title: poster.querySelector<HTMLElement>('.work-poster__title'),
        shot: poster.querySelector<HTMLElement>('.work-poster__shot'),
      }));

      this.stageService.registerStage(this);
      this.bindInteractions(stage);
      this.initScroll();
      this.initFooterReveal(stage);
      this.initPrepareObserver();
      this.syncEngine();
      this.mobileQuery.addEventListener('change', this.onLayoutChange);
    });
  }

  ngOnDestroy(): void {
    this.mobileQuery.removeEventListener('change', this.onLayoutChange);
    this.stageService.unregisterStage(this);
    this.progressTrigger?.kill();
    this.revealMedia?.revert();
    this.prepareObserver?.disconnect();
    this.engine?.dispose();
    this.unbindInteractions();
    window.removeEventListener('load', this.onRefresh);
  }

  protected indexLabel(index: number): string {
    return String(index + 1).padStart(2, '0');
  }

  protected openMobileProject(project: WorkProject, index: number): void {
    this.stageService.openFromCard(project, index, null, !this.engine);
  }

  private syncEngine(): void {
    const mobile = this.mobileQuery.matches;
    if (!mobile && !this.engine) {
      this.engine = new WorkCarousel(
        this.canvasHostRef.nativeElement,
        this.stageRef.nativeElement,
        this.projects,
        {
          onActiveChange: (index) => this.zone.run(() => this.active.set(index)),
          onProgress: (progress) => this.paintProgress(progress),
          onSelect: (index) => this.scrollToProgress(this.progressForIndex(index)),
          onOpen: (project, index, uv) =>
            this.zone.run(() => this.openProject(project, index, uv)),
          onClosed: () =>
            this.zone.run(() => this.stageService.handleEngineClosed()),
        },
      );
      this.prepareIfNear();
    } else if (mobile && this.engine) {
      this.engine.dispose();
      this.engine = undefined;
    }
    const progress = this.scrollProgress();
    this.engine?.setProgress(progress);
    this.lastProgress = Number.NaN;
    this.paintProgress(progress);
  }

  private prepareIfNear(): void {
    if (!this.engine && !this.mobileQuery.matches) return;
    const rect = this.sectionRef.nativeElement.getBoundingClientRect();
    if (rect.top < window.innerHeight + 1200 && rect.bottom > -1200) {
      if (this.mobileQuery.matches) this.primeMobileMedia();
      else this.engine?.prepare();
    }
  }

  /** Warm the small mobile poster images a screen early so lazy loading and
   *  decoding never land in the middle of the poster scroll. */
  private primeMobileMedia(): void {
    if (this.mobileMediaPrimed || !this.mobileQuery.matches) return;
    this.mobileMediaPrimed = true;
    const images = this.mobileTrackRef.nativeElement.querySelectorAll<HTMLImageElement>('img');
    images.forEach((img) => {
      if (img.loading !== 'eager') img.loading = 'eager';
      if (!img.complete) img.decode().catch(() => undefined);
    });
  }

  // ── public controls ────────────────────────────────────────
  prev(): void {
    this.stepBy(-1);
  }

  next(): void {
    this.stepBy(1);
  }

  // ── case-study stage handle ────────────────────────────────

  expand(
    index: number,
    uv: { x: number; y: number } | null,
    animate: boolean,
  ): void {
    this.engine?.expand(index, uv, animate);
  }

  collapse(animate: boolean): void {
    if (this.engine) {
      this.engine.collapse(animate);
    } else {
      this.stageService.handleEngineClosed();
    }
  }

  swapExpanded(index: number): void {
    this.jumpToProgress(this.progressForIndex(index));
    this.engine?.swapExpanded(index);
  }

  revealProject(index: number): void {
    ScrollTrigger.refresh();
    this.jumpToProgress(this.progressForIndex(index));
  }

  syncToScroll(): void {
    this.navTargetProgress = null;
    this.navBusyUntil = 0;
    const range = this.initRange();
    const progress =
      range.end > range.start
        ? clamp((this.smoothScroll.scrollTop - range.start) / (range.end - range.start), 0, 1)
        : 0;
    this.engine?.setProgress(progress);
    this.engine?.snapToProgress(progress);
    this.paintProgress(progress, true);
  }

  private jumpToProgress(progress: number): void {
    this.navTargetProgress = null;
    this.navBusyUntil = 0;
    const clamped = clamp(progress, 0, 1);
    const range = this.initRange();
    this.smoothScroll.scrollTo(
      range.start + clamped * (range.end - range.start),
      { immediate: true },
    );
    this.engine?.setProgress(clamped);
    this.engine?.snapToProgress(clamped);
    this.paintProgress(clamped);
  }

  // ── scroll wiring ──────────────────────────────────────────
  private initScroll(): void {
    const section = this.sectionRef.nativeElement;
    const stage = this.stageRef.nativeElement;

    this.progressTrigger = ScrollTrigger.create({
      trigger: section,
      // Starts the instant the section top reaches the viewport top — exactly
      // when the section finishes covering the screen. No dead zone: with the
      // stage sticky, any extra offset would freeze the picture while the user
      // keeps scrolling. Nav clicks land on the section top (progress 0), so
      // the carousel still rests on the first slide on arrival.
      start: 'top top',
      // Match the sticky stage's actual travel (section height minus one
      // stage height). Using "bottom bottom" would depend on innerHeight and
      // drift when the mobile address bar hides.
      end: () => '+=' + Math.max(1, section.offsetHeight - stage.clientHeight),
      invalidateOnRefresh: true,
      // The About section above is pinned, and its pin spacer moves this
      // section down the page. Refresh last so this trigger is measured after
      // that spacer is in place — otherwise it caches the un-pinned offset
      // (reads as progress 1 the moment the section arrives).
      refreshPriority: -1,
      // Drive from the trigger's own progress rather than live innerHeight so
      // mobile URL-bar changes cannot desync the carousel from the footer.
      onUpdate: (self) => {
        const progress = this.mobileQuery.matches
          ? this.mobileProgress(self.progress)
          : self.progress;
        this.engine?.setProgress(progress);
        this.paintProgress(progress);
      },
    });

    const initial = this.scrollProgress();
    this.engine?.setProgress(initial);
    this.paintProgress(initial, true);

    window.addEventListener('load', this.onRefresh);
    document.fonts?.ready.then(this.onRefresh).catch(() => undefined);
    requestAnimationFrame(this.onRefresh);
  }

  /**
   * Mobile footer reveal: once the carousel has finished its last slide and
   * the contact footer starts entering from the bottom, hold the stage fixed
   * behind it and drive a blur/fade with the footer's travel.
   */
  private initFooterReveal(stage: HTMLElement): void {
    const section = this.sectionRef.nativeElement;
    const footer = section.closest('app-work')?.nextElementSibling ?? section;
    this.revealMedia = gsap.matchMedia();
    this.revealMedia.add('(max-width: 640px)', () => {
      const trigger = ScrollTrigger.create({
        trigger: footer,
        start: 'top bottom',
        end: 'bottom bottom',
        invalidateOnRefresh: true,
        refreshPriority: -1,
        onUpdate: (self) => {
          stage.classList.toggle('is-under-footer', self.isActive || self.progress >= 1);
          stage.style.setProperty('--work-reveal', self.progress.toFixed(3));
        },
        onRefresh: (self) => {
          stage.classList.toggle('is-under-footer', self.isActive || self.progress >= 1);
          stage.style.setProperty('--work-reveal', self.progress.toFixed(3));
        },
      });
      return () => {
        trigger.kill();
        stage.classList.remove('is-under-footer');
        stage.style.removeProperty('--work-reveal');
      };
    });
  }

  /**
   * Warm the carousel's WebGL side only once it is a couple of screens away.
   * Doing it at page load makes the hero's sphere and the work canvas fight
   * over the GPU while the user is still looking at the hero.
   */
  private initPrepareObserver(): void {
    this.prepareObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry?.isIntersecting) return;
        if (this.mobileQuery.matches) this.primeMobileMedia();
        else this.engine?.prepare();
        this.prepareObserver?.disconnect();
        this.prepareObserver = undefined;
      },
      // Stay a fixed ~1200px ahead of the section: far enough to be ready,
      // late enough that the hero is long gone and cannot fight for the GPU.
      { rootMargin: '1200px 0px 1200px 0px' },
    );
    this.prepareObserver.observe(this.sectionRef.nativeElement);
  }

  private scrollProgress(): number {
    const range = this.fullRange();
    const raw = (window.scrollY - range.start) / Math.max(1, range.end - range.start);
    return this.mobileQuery.matches ? this.mobileProgress(raw) : clamp(raw, 0, 1);
  }

  private mobileProgress(raw: number): number {
    return clamp(
      (raw - MOBILE_PROGRESS_START) / (MOBILE_PROGRESS_END - MOBILE_PROGRESS_START),
      0,
      1,
    );
  }

  /** Pixel scroll span of the whole work section, preferring ScrollTrigger's
   *  own measured start/end so arrows land exactly on the painted progress. */
  private fullRange(): { start: number; end: number } {
    const trigger = this.progressTrigger;
    if (
      trigger &&
      Number.isFinite(trigger.start) &&
      Number.isFinite(trigger.end) &&
      trigger.end > trigger.start
    ) {
      return { start: trigger.start, end: trigger.end };
    }
    const el = this.sectionRef.nativeElement;
    const top = el.getBoundingClientRect().top + window.scrollY;
    return {
      start: top,
      end: top + Math.max(0, el.offsetHeight - this.stageRef.nativeElement.clientHeight),
    };
  }

  private initRange(): { start: number; end: number } {
    const { start, end } = this.fullRange();
    if (this.mobileQuery.matches) {
      const span = end - start;
      return {
        start: start + span * MOBILE_PROGRESS_START,
        end: start + span * MOBILE_PROGRESS_END,
      };
    }
    return { start, end };
  }

  private scrollToProgress(progress: number): void {
    const range = this.initRange();
    const target = range.start + clamp(progress, 0, 1) * (range.end - range.start);
    this.smoothScroll.scrollTo(target, {
      duration: this.prefersReducedMotion ? 0 : 1.05,
      immediate: this.prefersReducedMotion,
      lock: !this.prefersReducedMotion,
    });
  }

  private stepBy(direction: number): void {
    const last = this.projects.length - 1;
    if (last < 1) return;

    const now = performance.now();
    const base =
      this.navTargetProgress !== null && now < this.navBusyUntil
        ? this.navTargetProgress
        : Number.isFinite(this.lastProgress)
          ? this.lastProgress
          : this.scrollProgress();
    const current = Math.round(clamp(base, 0, 1) * last);
    const targetIndex = clamp(current + direction, 0, last);
    const target = this.progressForIndex(targetIndex);

    this.navTargetProgress = target;
    this.navBusyUntil = now + (this.prefersReducedMotion ? 0 : 1120);
    this.scrollToProgress(target);
  }

  private progressForIndex(index: number): number {
    const last = this.projects.length - 1;
    return last > 0 ? index / last : 0;
  }

  // ── drag → page scroll ─────────────────────────────────────
  private bindInteractions(stage: HTMLElement): void {
    stage.addEventListener('pointerdown', this.onPointerDown);
    stage.addEventListener('pointermove', this.onPointerMove);
    stage.addEventListener('pointerup', this.onPointerUp);
    stage.addEventListener('pointercancel', this.onPointerUp);
    stage.addEventListener('lostpointercapture', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
  }

  private unbindInteractions(): void {
    const stage = this.stageRef?.nativeElement;
    stage?.removeEventListener('pointerdown', this.onPointerDown);
    stage?.removeEventListener('pointermove', this.onPointerMove);
    stage?.removeEventListener('pointerup', this.onPointerUp);
    stage?.removeEventListener('pointercancel', this.onPointerUp);
    stage?.removeEventListener('lostpointercapture', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (this.dragPointerId !== null) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (this.stageService.phase() !== 'idle') return;
    if (!this.isPinned()) return;

    const target = event.target as Element | null;
    if (target?.closest('button, a, .work__dock')) return;

    this.dragPointerId = event.pointerId;
    this.dragPointerType = event.pointerType;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.dragLastX = event.clientX;
    this.dragStartScroll = this.smoothScroll.scrollTop;
    this.dragLastTime = performance.now();
    this.dragVelocity = 0;
    this.dragging = false;
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (this.dragPointerId !== event.pointerId) return;

    const dx = event.clientX - this.dragStartX;
    const dy = event.clientY - this.dragStartY;

    if (!this.dragging) {
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      const threshold = this.dragPointerType === 'touch' ? 10 : 6;
      if (absDx < threshold && absDy < threshold) return;

      // Let vertical gestures scroll the page naturally on touch devices.
      if (absDy >= absDx) {
        this.dragPointerId = null;
        return;
      }

      this.dragging = true;
      this.engine?.setDragging(true);
      try {
        this.stageRef.nativeElement.setPointerCapture(event.pointerId);
      } catch {
        // Pointer already released (or synthetic) — drag still tracks moves.
      }
    }

    const now = performance.now();
    const step = Math.max(1, now - this.dragLastTime);
    const instant = (event.clientX - this.dragLastX) / step;
    this.dragVelocity = this.dragVelocity * 0.65 + instant * 0.35;
    this.dragLastX = event.clientX;
    this.dragLastTime = now;

    const range = this.initRange();
    const carouselPerScroll =
      (this.engine?.slideTravel ?? 1) / Math.max(1, range.end - range.start);
    const dragScale = this.dragPointerType === 'touch' ? 3 : 1.5;
    const scrollFactor = dragScale / carouselPerScroll;
    const nextScroll = clamp(
      this.dragStartScroll - dx * scrollFactor,
      range.start,
      range.end,
    );

    this.smoothScroll.scrollTo(nextScroll, { immediate: true });
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (this.dragPointerId !== event.pointerId) return;

    const wasDragging = this.dragging;
    this.dragPointerId = null;
    this.dragging = false;
    this.engine?.setDragging(false);

    const stage = this.stageRef.nativeElement;
    if (stage.hasPointerCapture(event.pointerId)) {
      stage.releasePointerCapture(event.pointerId);
    }

    if (wasDragging) {
      this.engine?.notifyDrag();
      this.fling();
    }
    this.dragVelocity = 0;
  };

  private fling(): void {
    if (this.prefersReducedMotion) return;
    if (Math.abs(this.dragVelocity) < 0.02) return;

    const range = this.initRange();
    const carouselPerScroll =
      (this.engine?.slideTravel ?? 1) / Math.max(1, range.end - range.start);
    const dragScale = this.dragPointerType === 'touch' ? 3 : 1.5;
    const scrollVelocity = (-this.dragVelocity * dragScale) / carouselPerScroll;
    const distance = clamp(
      scrollVelocity * 220,
      -window.innerHeight * 0.85,
      window.innerHeight * 0.85,
    );

    if (Math.abs(distance) < 12) return;

    const target = clamp(
      this.smoothScroll.scrollTop + distance,
      range.start,
      range.end,
    );
    this.smoothScroll.scrollTo(target, { duration: 0.85 });
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (this.stageService.phase() !== 'idle') return;

    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)
    ) {
      return;
    }

    if (!this.isPinned()) return;
    event.preventDefault();
    this.stepBy(event.key === 'ArrowLeft' ? -1 : 1);
  };

  private isPinned(): boolean {
    const rect = this.stageRef.nativeElement.getBoundingClientRect();
    return Math.abs(rect.top) <= 8 && rect.bottom > 0;
  }

  // ── painting ───────────────────────────────────────────────
  private paintProgress(progress: number, force = false): void {
    if (!force && Math.abs(progress - this.lastProgress) < 0.00001) return;
    this.lastProgress = progress;

    const last = this.projects.length - 1;
    const activeIndex = clamp(Math.round(progress * last), 0, last);
    if (activeIndex !== this.active()) {
      this.zone.run(() => this.active.set(activeIndex));
    }

    if (this.mobileTrackRef && this.posterEls.length) {
      const shift = progress * last;
      for (let i = 0; i < this.posterEls.length; i++) {
        const offset = i - shift;
        const poster = this.posterEls[i];
        const near = Math.abs(offset) <= 1.25;
        if (!near) {
          if (poster.style.display !== 'none') poster.style.display = 'none';
          continue;
        }
        if (poster.style.display !== 'flex') poster.style.display = 'flex';
        poster.style.transform = `translate3d(${(offset * 100).toFixed(4)}%, 0, 0)`;

        const parts = this.posterParts[i];
        if (!parts) continue;
        if (parts.ghost) {
          parts.ghost.style.transform =
            `translate3d(${(offset * 42).toFixed(2)}px, -54%, 0)`;
        }
        const tilt = (-2.2 + offset * 3).toFixed(3);
        if (parts.title) {
          parts.title.style.transform =
            `translate3d(${(offset * -36).toFixed(2)}px, 0, 0) rotate(${tilt}deg)`;
        }
        if (parts.shot) {
          parts.shot.style.transform =
            `translate3d(${(offset * -20).toFixed(2)}px, 0, 0) rotate(${tilt}deg)`;
        }
      }
    }

    for (let i = 0; i < this.titleEls.length; i++) {
      const offset = i - progress * last;
      const el = this.titleEls[i];
      const opacity = Math.max(0, 1 - Math.abs(offset));
      if (el.style.opacity !== String(opacity)) el.style.opacity = String(opacity);
      if (!force && opacity === 0) continue;
      const y = offset * 30;
      el.style.transform = `translate(-50%, calc(-50% + ${y.toFixed(2)}px))`;
    }

    const ringProgress =
      this.projects.length > 1 ? (progress * last + 1) / this.projects.length : 1;
    const fill = `${ringProgress.toFixed(5)} 1`;
    this.ringRef.nativeElement.style.strokeDasharray = fill;
    this.arcRef.nativeElement.style.strokeDasharray = fill;
  }

  private openProject(
    project: WorkProject,
    index: number,
    uv: { x: number; y: number } | null,
  ): void {
    this.stageService.openFromCard(project, index, uv);
  }
}
