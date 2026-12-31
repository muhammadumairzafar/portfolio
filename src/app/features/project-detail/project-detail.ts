import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import Lenis from 'lenis';
import {
  ProjectStageService,
} from '../../core/services/project-stage.service';
import {
  WORK_PROJECTS,
  type WorkProject,
} from '../home/sections/work/work-projects';
import { ButtonHoverDirective } from '../../shared/button-hover/button-hover.directive';
import { VenomButtonDirective } from '../../shared/venom/venom-button.directive';

/**
 * Fullscreen, scrollable case study for a work project.
 *
 * The first screen shows the project artwork; the story lives underneath on a
 * plain paper surface, driven by typography and small accent details rather
 * than repeated images or gradients.
 */
@Component({
  selector: 'app-project-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonHoverDirective, VenomButtonDirective],
  template: `
    <div
      class="project-shell"
      [class.is-shown]="shown()"
      [class.is-closing]="closing()"
    >
      <div class="project__curve" aria-hidden="true"></div>
      <div
        #root
        class="project"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-label]="project().title + ' — case study'"
        [class.is-entered]="entered()"
        [class.is-shown]="shown()"
        [class.is-closing]="closing()"
        [class.is-open]="phase() === 'open'"
        [class.is-standalone]="standalone()"
        [style.--p-a]="project().accent[0]"
        [style.--p-b]="project().accent[1]"
      >
      <div class="project__backdrop" aria-hidden="true"></div>

      <div class="project__actions">
        @if (project().url; as url) {
          <a
            class="project__action-link"
            appVenomButton
            [href]="url"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span class="btn-fx__label">
              View live
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M7 17 17 7" />
                <path d="M8 7h9v9" />
              </svg>
            </span>
          </a>
        }
        <button type="button" class="project__close" appVenomButton (click)="close()">
          <span class="btn-fx__label">
            Close
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </span>
        </button>
      </div>

      <div class="project__inner">
        <main class="project__main">
          <section class="project__hero">
            <figure class="project__figure">
              <img
                class="project__image"
                [src]="project().image"
                [alt]="project().title + ' project preview'"
                draggable="false"
                decoding="async"
              />
            </figure>
          </section>

          <section class="project__section" aria-labelledby="project-overview">
            <div class="project__grid">
              <p class="project__label">About the project</p>
              <div>
                <h2 class="project__section-title" id="project-overview">
                  {{ project().title }}
                </h2>
                <p class="project__overview">{{ project().overview }}</p>

                <dl class="project__facts">
                  @for (fact of project().facts; track fact.label) {
                    <div class="project__fact">
                      <dt>{{ fact.label }}</dt>
                      <dd>{{ fact.value }}</dd>
                    </div>
                  }
                </dl>
              </div>
            </div>
          </section>

          <section class="project__section" aria-labelledby="project-highlights">
            <div class="project__grid">
              <p class="project__label">Highlights</p>
              <div>
                <h2 class="project__sr" id="project-highlights">Highlights</h2>
                <div class="project__stats">
                  @for (stat of project().stats; track stat.label) {
                    <div class="project__stat">
                      <span class="project__stat-value">{{ stat.value }}</span>
                      <span class="project__stat-label">{{ stat.label }}</span>
                    </div>
                  }
                </div>
              </div>
            </div>
          </section>

          @for (chapter of project().chapters; track chapter.label) {
            <section class="project__section">
              <div class="project__grid">
                <p class="project__label">{{ chapter.label }}</p>
                <div>
                  <h2 class="project__chapter-title">{{ chapter.title }}</h2>
                  <p class="project__chapter-body">{{ chapter.body }}</p>
                </div>
              </div>
            </section>
          }

          <footer class="project__footer">
            <div class="project__footer-top">
              <div>
                <p class="project__label">Role</p>
                <p class="project__footer-role">{{ project().role }}</p>
                <p class="project__footer-client">Client: {{ project().client }}</p>
              </div>

              @if (project().url; as url) {
                <a
                  class="project__visit"
                  appVenomButton
                  [href]="url"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span class="btn-fx__label">
                    {{ project().linkLabel || 'View live' }}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M7 17 17 7" />
                      <path d="M8 7h9v9" />
                    </svg>
                  </span>
                </a>
              }
            </div>

            <nav class="project__nav" aria-label="Project navigation">
              <button type="button" class="project__nav-item project__nav-item--prev" appButtonHover (click)="prev()">
                <span class="btn-fx__label">
                  <span class="project__nav-label">← Previous project</span>
                  <span class="project__nav-title">{{ prevProject().title }}</span>
                </span>
              </button>
              <button type="button" class="project__nav-item project__nav-item--next" appButtonHover (click)="next()">
                <span class="btn-fx__label">
                  <span class="project__nav-label">Next project →</span>
                  <span class="project__nav-title">{{ nextProject().title }}</span>
                </span>
              </button>
            </nav>
          </footer>
        </main>
      </div>
    </div>
    </div>
  `,
  styles: [`
    :host {
      display: contents;
    }

    .project-shell {
      display: contents;
    }

    .project__curve {
      display: none;
    }

    .project {
      --paper: #f2f1ec;
      --ink: #121211;
      --muted: #5c5a54;
      --line: rgba(18, 18, 17, 0.14);
      --accent: var(--p-a, #121211);
      position: fixed;
      inset: 0;
      z-index: 500;
      overflow-y: auto;
      overflow-x: hidden;
      overscroll-behavior: contain;
      background: transparent;
      color: var(--ink);
      font-family: var(--font-sans);
      cursor: default;
      touch-action: pan-y;
      scrollbar-width: thin;
      scrollbar-color: rgba(18, 18, 17, 0.25) transparent;
      -webkit-tap-highlight-color: transparent;
    }

    .project:focus {
      outline: none;
    }

    .project::-webkit-scrollbar {
      width: 8px;
    }

    .project::-webkit-scrollbar-track {
      background: transparent;
    }

    .project::-webkit-scrollbar-thumb {
      background: rgba(18, 18, 17, 0.22);
      border-radius: 999px;
    }

    .project button {
      font: inherit;
      color: inherit;
    }

    .project__backdrop {
      position: fixed;
      inset: 0;
      z-index: 0;
      background: var(--paper);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.22s linear;
    }

    .project.is-open .project__backdrop,
    .project.is-standalone .project__backdrop {
      opacity: 1;
    }

    .project.is-closing .project__backdrop {
      opacity: 0;
      transition: opacity 0.36s ease;
    }

    .project__inner {
      position: relative;
      z-index: 1;
      min-height: 100%;
      opacity: 0;
      transform: translateY(18px);
      transition:
        opacity 0.5s ease 0.08s,
        transform 0.65s cubic-bezier(0.16, 1, 0.3, 1) 0.08s;
    }

    .project.is-entered:not(.is-closing) .project__inner {
      opacity: 1;
      transform: none;
    }

    .project.is-closing .project__inner {
      opacity: 0;
      transform: translateY(10px);
      transition:
        opacity 0.22s ease,
        transform 0.25s ease;
      pointer-events: none;
    }

    .project__sr {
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

    /* ── Floating actions ──────────────────────────────────── */
    .project__actions {
      position: fixed;
      top: clamp(14px, 2.2vw, 24px);
      right: clamp(14px, 2.5vw, 32px);
      z-index: 30;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .project .project__close,
    .project .project__action-link {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 7px 13px;
      border: 1px solid var(--line);
      border-radius: 999px;
      background: var(--paper);
      color: var(--ink);
      font-size: 0.8rem;
      font-weight: 500;
      line-height: 1.2;
      cursor: pointer;
      pointer-events: auto;
      --fx-fill: #0f0f0f;
      transition: border-color 0.2s ease;
    }

    .project__close svg,
    .project__action-link svg {
      width: 13px;
      height: 13px;
      flex: none;
    }

    .project__close:focus-visible,
    .project__action-link:focus-visible,
    .project__visit:focus-visible,
    .project__nav-item:focus-visible {
      outline: 2px solid var(--ink);
      outline-offset: 3px;
    }

    /* ── Hero ──────────────────────────────────────────────── */
    .project__main {
      width: 80%;
      margin: 0 auto;
      padding: 0;
    }

    .project__hero {
      padding: clamp(16px, 2vw, 24px) 0 clamp(44px, 7vw, 84px);
    }

    .project__label {
      font-size: 0.68rem;
      font-weight: 600;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--accent);
    }

    .project__figure {
      margin-top: 0;
      overflow: hidden;
      aspect-ratio: 16 / 9;
      border: 1px solid var(--line);
      border-radius: clamp(14px, 2vw, 24px);
      background: #e6e4dd;
      box-shadow: 0 36px 70px -46px rgba(0, 0, 0, 0.45);
    }

    .project__image {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    /* ── Editorial sections ────────────────────────────────── */
    .project__section {
      padding: clamp(44px, 6vw, 80px) 0;
      border-top: 1px solid var(--line);
    }

    .project__grid {
      display: grid;
      grid-template-columns: minmax(150px, 0.8fr) minmax(0, 2.2fr);
      gap: clamp(24px, 5vw, 80px);
      align-items: start;
    }

    .project__label {
      padding-top: 6px;
      color: var(--accent);
    }

    .project__section-title {
      font-size: clamp(1.4rem, 2.2vw, 1.9rem);
      font-weight: 600;
      line-height: 1.15;
      letter-spacing: -0.03em;
    }

    .project__overview {
      max-width: 68ch;
      margin-top: 18px;
      font-size: clamp(1.04rem, 1.55vw, 1.32rem);
      line-height: 1.62;
      letter-spacing: -0.005em;
    }

    .project__facts {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: clamp(14px, 2vw, 28px);
      margin: clamp(28px, 3.4vw, 44px) 0 0;
      padding-top: clamp(18px, 2vw, 26px);
      border-top: 1px solid var(--line);
    }

    .project__fact {
      display: flex;
      flex-direction: column;
      gap: 5px;
      min-width: 0;
    }

    .project__fact dt {
      font-size: 0.62rem;
      font-weight: 500;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--muted);
    }

    .project__fact dd {
      margin: 0;
      font-size: clamp(0.82rem, 1vw, 0.94rem);
      font-weight: 500;
      line-height: 1.35;
    }

    .project__stats {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: clamp(18px, 3vw, 44px);
    }

    .project__stat {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-top: clamp(14px, 1.8vw, 22px);
      border-top: 2px solid var(--accent);
    }

    .project__stat-value {
      font-size: clamp(2.3rem, 4.8vw, 4.4rem);
      font-weight: 600;
      line-height: 0.95;
      letter-spacing: -0.055em;
    }

    .project__stat-label {
      max-width: 20ch;
      font-size: clamp(0.78rem, 1vw, 0.92rem);
      line-height: 1.45;
      color: var(--muted);
    }

    .project__chapter-title {
      max-width: 24ch;
      font-size: clamp(1.55rem, 3vw, 2.65rem);
      font-weight: 600;
      line-height: 1.08;
      letter-spacing: -0.035em;
      text-wrap: balance;
    }

    .project__chapter-body {
      max-width: 64ch;
      margin-top: clamp(14px, 1.8vw, 22px);
      font-size: clamp(1rem, 1.35vw, 1.15rem);
      line-height: 1.72;
      color: var(--muted);
    }

    /* ── Footer ────────────────────────────────────────────── */
    .project__footer {
      padding: clamp(40px, 5vw, 68px) 0 clamp(48px, 7vw, 88px);
      border-top: 1px solid var(--line);
    }

    .project__footer-top {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 2rem;
      flex-wrap: wrap;
    }

    .project__footer-role {
      margin-top: 10px;
      font-size: clamp(1rem, 1.3vw, 1.15rem);
      font-weight: 500;
    }

    .project__footer-client {
      margin-top: 4px;
      font-size: 0.86rem;
      color: var(--muted);
    }

    .project__visit {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 14px 22px;
      border-radius: 999px;
      background: var(--ink);
      color: var(--paper);
      font-size: 0.9rem;
      font-weight: 500;
      --fx-fill: var(--paper);
      --fx-hover-color: var(--ink);
    }

    .project__visit svg {
      width: 16px;
      height: 16px;
    }

    .project__nav {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: clamp(16px, 3vw, 40px);
      margin-top: clamp(40px, 5vw, 64px);
      padding-top: clamp(24px, 3vw, 36px);
      border-top: 1px solid var(--line);
    }

    .project__nav-item {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin: -12px -16px;
      padding: 12px 16px;
      border: 0;
      border-radius: 14px;
      background: transparent;
      text-align: left;
      cursor: pointer;
      --fx-fill: var(--ink);
      --fx-hover-color: var(--paper);
    }

    .project__nav-item .btn-fx__label {
      display: flex;
      flex-direction: column;
      gap: inherit;
      align-items: inherit;
    }

    .project__nav-item--next {
      align-items: flex-end;
      text-align: right;
    }

    .project__nav-label {
      font-size: 0.66rem;
      font-weight: 500;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--muted);
      transition: color 0.2s ease-in;
    }

    .project__nav-item:hover .project__nav-label,
    .project__nav-item:focus-visible .project__nav-label,
    .project__nav-item.is-fx-active .project__nav-label {
      color: rgba(242, 241, 236, 0.72);
    }

    .project__nav-title {
      font-size: clamp(1.25rem, 2.4vw, 2rem);
      font-weight: 600;
      letter-spacing: -0.03em;
      line-height: 1.1;
    }

    /* ── Responsive ────────────────────────────────────────── */
    @media (max-width: 760px) {
      .project__main {
        width: calc(100% - 32px);
      }

      .project__grid {
        grid-template-columns: 1fr;
        gap: 18px;
      }

      .project__label {
        padding-top: 0;
      }

      .project__facts {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .project__stats {
        grid-template-columns: 1fr;
        gap: 22px;
      }

      .project__stat {
        display: grid;
        grid-template-columns: auto 1fr;
        align-items: baseline;
        gap: 16px;
      }

      .project__stat-label {
        max-width: 28ch;
      }

      .project__nav {
        gap: 16px;
      }
    }

    @media (max-width: 520px) {
      .project .project__close,
      .project .project__action-link {
        padding: 6px 10px;
        font-size: 0.74rem;
      }

      .project__facts {
        grid-template-columns: 1fr;
        gap: 14px;
      }

      .project__footer-top {
        align-items: flex-start;
        flex-direction: column;
      }
    }

    /* Phones: slide the whole case study in/out from the right with the same
       curved leading edge, inner offset and timing as the mobile menu,
       instead of the WebGL card transition. */
    @media (max-width: 640px) {
      /* Leave room for the fixed View live / Close buttons above the image. */
      .project__hero {
        padding-top: 68px;
      }

      .project-shell {
        --paper: #f2f1ec;
        display: block;
        position: fixed;
        inset: 0;
        z-index: 500;
        visibility: hidden;
        pointer-events: none;
        /* 32vw clears the rounded leading edge as well as the panel itself. */
        transform: translateX(calc(100% + 32vw));
        transition:
          transform 0.8s cubic-bezier(0.7, 0, 0.2, 1),
          visibility 0s linear 0.8s;
        will-change: transform;
      }

      .project-shell.is-shown {
        visibility: visible;
        pointer-events: auto;
        transform: translateX(0);
        transition:
          transform 0.8s cubic-bezier(0.7, 0, 0.2, 1),
          visibility 0s linear 0s;
      }

      .project-shell.is-closing {
        pointer-events: none;
        transform: translateX(calc(100% + 32vw));
        transition:
          transform 0.8s cubic-bezier(0.7, 0, 0.2, 1),
          visibility 0s linear 0.8s;
      }

      .project {
        position: absolute;
        inset: 0;
        z-index: 1;
        background: var(--paper);
      }

      /* Convex rounded edge trailing the panel in, flattening as it lands
         (same construction as the mobile menu curve). */
      .project__curve {
        display: block;
        position: absolute;
        top: 0;
        left: 1px;
        width: 20vw;
        height: 100%;
        transform: translateX(-100%);
        pointer-events: none;
        transition: width 0.85s cubic-bezier(0.7, 0, 0.2, 1);
        will-change: width;
      }

      .project__curve::before {
        content: '';
        position: absolute;
        top: 50%;
        left: 0;
        width: 775%;
        height: 150%;
        border-radius: 50%;
        background: var(--paper);
        transform: translate(-6.5%, -50%);
      }

      .project-shell.is-shown .project__curve {
        width: 0;
      }

      .project-shell.is-closing .project__curve {
        width: 20vw;
      }

      .project-shell .project .project__backdrop {
        opacity: 1;
        transition: none;
      }

      .project-shell:not(.is-shown) .project .project__inner {
        opacity: 1;
        transform: translateX(12vw);
        transition: transform 0.65s cubic-bezier(0.7, 0, 0.2, 1);
      }

      .project-shell.is-shown:not(.is-closing) .project .project__inner {
        opacity: 1;
        transform: translateX(0);
        transition:
          transform 0.65s cubic-bezier(0.7, 0, 0.2, 1) 0.08s;
      }

      .project-shell.is-closing .project .project__inner {
        opacity: 1;
        transform: translateX(12vw);
        transition: transform 0.65s cubic-bezier(0.7, 0, 0.2, 1);
        pointer-events: none;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .project-shell,
      .project__curve,
      .project,
      .project__backdrop,
      .project__inner,
      .project__close,
      .project__action-link,
      .project__visit,
      .project__nav-title {
        transition-duration: 0.01ms !important;
        transition-delay: 0ms !important;
      }
    }
  `],
})
export class ProjectDetailComponent implements AfterViewInit, OnDestroy {
  private readonly stageService = inject(ProjectStageService);
  private readonly zone = inject(NgZone);

  readonly phase = this.stageService.phase;
  readonly standalone = this.stageService.standalone;

  @ViewChild('root', { static: true })
  private rootRef!: ElementRef<HTMLDivElement>;

  readonly project = computed<WorkProject>(
    () => this.stageService.activeProject() ?? WORK_PROJECTS[0],
  );

  readonly prevProject = computed(() => {
    const list = WORK_PROJECTS;
    const index = list.findIndex((p) => p.slug === this.project().slug);
    return list[(index - 1 + list.length) % list.length];
  });

  readonly nextProject = computed(() => {
    const list = WORK_PROJECTS;
    const index = list.findIndex((p) => p.slug === this.project().slug);
    return list[(index + 1) % list.length];
  });

  readonly entered = signal(false);
  readonly closing = signal(false);
  readonly shown = signal(false);

  private readonly reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;

  private readonly mobileQuery = window.matchMedia('(max-width: 640px)');

  private entryTimer: number | null = null;
  private shownTimer: number | null = null;
  private lastSlug: string | null = null;
  private previouslyFocused: HTMLElement | null = null;
  private lenis?: Lenis;

  constructor() {
    // Reset the reading position whenever a different project is selected.
    effect(() => {
      const slug = this.stageService.activeProject()?.slug;
      if (!slug) return;
      if (this.lastSlug === null) {
        this.lastSlug = slug;
        return;
      }
      if (slug === this.lastSlug) return;
      this.lastSlug = slug;
      const root = this.rootRef?.nativeElement;
      if (root) root.scrollTop = 0;
      this.lenis?.scrollTo(0, { immediate: true });
    });

    // React to open / closing phases driven by the stage service.
    effect(() => {
      const phase = this.stageService.phase();
      if (phase === 'closing') {
        this.closing.set(true);
        this.clearEntryTimer();
      } else if (phase === 'opening' || phase === 'open') {
        if (this.closing()) this.closing.set(false);
        this.scheduleEntry();
      }
    });
  }

  ngAfterViewInit(): void {
    const root = this.rootRef.nativeElement;
    this.previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    this.zone.runOutsideAngular(() => {
      const content = root.querySelector<HTMLElement>('.project__inner');
      if (content) {
        this.lenis = new Lenis({
          wrapper: root,
          content,
          duration: 1.15,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          autoRaf: true,
        });
      }
      window.addEventListener('keydown', this.onKeyDown, true);
    });

    // On phones the panel mounts off-screen, then slides in from the right on
    // the next paint. Desktop opens with the WebGL card expand, so it must not
    // schedule extra layout/change detection mid-animation.
    if (this.mobileQuery.matches) {
      this.shownTimer = window.setTimeout(() => {
        this.shownTimer = null;
        const root = this.rootRef?.nativeElement;
        if (!root) return;
        const shell = root.parentElement ?? root;
        void shell.offsetWidth;
        this.shown.set(true);
      }, 30);
    } else {
      this.shown.set(true);
    }

    this.scheduleEntry();
  }

  ngOnDestroy(): void {
    if (this.shownTimer !== null) {
      clearTimeout(this.shownTimer);
      this.shownTimer = null;
    }
    this.clearEntryTimer();
    this.lenis?.destroy();
    this.lenis = undefined;
    window.removeEventListener('keydown', this.onKeyDown, true);

    const previous = this.previouslyFocused;
    if (previous && previous !== document.body && document.contains(previous)) {
      requestAnimationFrame(() => {
        try {
          previous.focus({ preventScroll: true });
        } catch {
          // Element no longer focusable; nothing to restore.
        }
      });
    }
  }

  // ── controls ───────────────────────────────────────────────

  close(): void {
    this.stageService.close();
  }

  prev(): void {
    this.stageService.navigateProject(-1);
  }

  next(): void {
    this.stageService.navigateProject(1);
  }

  // ── entry / exit lifecycle ─────────────────────────────────

  private scheduleEntry(): void {
    if (this.entered() || this.entryTimer !== null || this.closing()) return;
    const phase = this.stageService.phase();
    if (phase !== 'opening' && phase !== 'open') return;

    if (
      this.reducedMotion ||
      this.mobileQuery.matches ||
      this.stageService.standalone()
    ) {
      this.beginEntered();
      return;
    }

    // Desktop mounts the detail once the card has mostly expanded; wait a
    // frame so the content transition runs without delaying the open.
    this.entryTimer = window.setTimeout(() => {
      this.entryTimer = null;
      if (this.closing() || this.stageService.phase() === 'closing') return;
      this.beginEntered();
    }, 30);
  }

  private beginEntered(): void {
    this.entered.set(true);

    requestAnimationFrame(() => {
      const root = this.rootRef?.nativeElement;
      if (root && !root.contains(document.activeElement)) {
        root.focus({ preventScroll: true });
      }
    });
  }

  private clearEntryTimer(): void {
    if (this.entryTimer !== null) {
      clearTimeout(this.entryTimer);
      this.entryTimer = null;
    }
  }

  // ── keyboard ───────────────────────────────────────────────

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const phase = this.stageService.phase();
    if (phase !== 'open' && phase !== 'opening') return;

    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)
    ) {
      return;
    }

    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        this.close();
        break;
      case 'ArrowLeft':
        event.preventDefault();
        this.prev();
        break;
      case 'ArrowRight':
        event.preventDefault();
        this.next();
        break;
      default:
        break;
    }
  };
}
