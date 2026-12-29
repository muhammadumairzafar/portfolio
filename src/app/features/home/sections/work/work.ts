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
      /* Taller run-up = slower carousel travel per pixel scrolled. */
      height: 400svh;
      background: var(--color-bg);
    }

    /* ── WebGL stage ───────────────────────────────────────── */
    .work__stage {
      position: sticky;
      top: 0;
      height: 100svh;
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

    .work__ui {
      position: absolute;
      inset: 0;
      z-index: 2;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding:
        clamp(5.25rem, 11vh, 7rem)
        clamp(1.25rem, 3vw, 2.75rem)
        clamp(1.35rem, 3.6vh, 2.5rem);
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

      .work__arc {
        width: 118px;
        height: 27px;
      }

      .work__ring {
        width: 2.7rem;
        height: 2.7rem;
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
  private prepareObserver?: IntersectionObserver;
  private titleEls: HTMLElement[] = [];
  private lastProgress = Number.NaN;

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

      this.engine = new WorkCarousel(
        this.canvasHostRef.nativeElement,
        stage,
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

      this.stageService.registerStage(this);

      this.bindInteractions(stage);
      this.initScroll();
      this.initPrepareObserver();
      this.paintProgress(0);
    });
  }

  ngOnDestroy(): void {
    this.stageService.unregisterStage(this);
    this.progressTrigger?.kill();
    this.prepareObserver?.disconnect();
    this.engine?.dispose();
    this.unbindInteractions();
    window.removeEventListener('load', this.onRefresh);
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
    this.engine?.collapse(animate);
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
    const range = this.initRange();
    const progress =
      range.end > range.start
        ? clamp((this.smoothScroll.scrollTop - range.start) / (range.end - range.start), 0, 1)
        : 0;
    this.engine?.setProgress(progress);
    this.engine?.snapToProgress(progress);
    this.paintProgress(progress);
  }

  private jumpToProgress(progress: number): void {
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

    this.progressTrigger = ScrollTrigger.create({
      trigger: section,
      // Starts the instant the section top reaches the viewport top — exactly
      // when the section finishes covering the screen. No dead zone: with the
      // stage sticky, any extra offset would freeze the picture while the user
      // keeps scrolling. Nav clicks land on the section top (progress 0), so
      // the carousel still rests on the first slide on arrival.
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      // The About section above is pinned, and its pin spacer moves this
      // section down the page. Refresh last so this trigger is measured after
      // that spacer is in place — otherwise it caches the un-pinned offset
      // (reads as progress 1 the moment the section arrives).
      refreshPriority: -1,
      // Drive from the section's live position so the carousel stays on the
      // first slide until the sticky stage has reached the top of the screen.
      onUpdate: () => this.engine?.setProgress(this.scrollProgress()),
    });

    this.engine?.setProgress(this.scrollProgress());

    window.addEventListener('load', this.onRefresh);
    document.fonts?.ready.then(this.onRefresh).catch(() => undefined);
    requestAnimationFrame(this.onRefresh);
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
        this.engine?.prepare();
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
    const section = this.sectionRef.nativeElement;
    const rect = section.getBoundingClientRect();
    const range = Math.max(1, section.offsetHeight - window.innerHeight);
    return clamp(-rect.top / range, 0, 1);
  }

  private initRange(): { start: number; end: number } {
    const el = this.sectionRef.nativeElement;
    const top = el.getBoundingClientRect().top + window.scrollY;
    return {
      start: top,
      end: top + el.offsetHeight - window.innerHeight,
    };
  }

  private scrollToProgress(progress: number): void {
    const range = this.initRange();
    const target = range.start + clamp(progress, 0, 1) * (range.end - range.start);
    this.smoothScroll.scrollTo(target, {
      duration: this.prefersReducedMotion ? 0 : 1.05,
      immediate: this.prefersReducedMotion,
    });
  }

  private stepBy(direction: number): void {
    const engine = this.engine;
    if (!engine) return;
    const last = this.projects.length - 1;
    if (last < 1) return;

    const current = Math.round(engine.currentProgress * last);
    const target = clamp(current + direction, 0, last);
    this.scrollToProgress(this.progressForIndex(target));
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
  private paintProgress(progress: number): void {
    if (Math.abs(progress - this.lastProgress) < 0.00001) return;
    this.lastProgress = progress;

    const last = this.projects.length - 1;

    for (let i = 0; i < this.titleEls.length; i++) {
      const offset = i - progress * last;
      const el = this.titleEls[i];
      const y = offset * 30;
      el.style.transform = `translate(-50%, calc(-50% + ${y.toFixed(2)}px))`;
      el.style.opacity = String(Math.max(0, 1 - Math.abs(offset)));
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
