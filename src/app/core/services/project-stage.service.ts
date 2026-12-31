import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SmoothScrollService } from './smooth-scroll.service';
import {
  WORK_PROJECTS,
  findWorkProject,
  type WorkProject,
} from '../../features/home/sections/work/work-projects';

export type ProjectPhase = 'idle' | 'opening' | 'open' | 'closing';

/** Structural interface so the detail view can talk to the work carousel. */
export interface WorkStageHandle {
  expand(
    index: number,
    uv: { x: number; y: number } | null,
    animate: boolean,
  ): void;
  collapse(animate: boolean): void;
  swapExpanded(index: number): void;
  /** Scroll the page to a slide and snap the carousel there. */
  revealProject?(index: number): void;
  /** Re-sync the carousel with the restored page scroll position. */
  syncToScroll?(): void;
}

/**
 * Timings lifted from the reference site's card → case-study transition.
 * The clicked card opens with `expo.out`. The detail view is mounted once the
 * card has nearly covered the viewport (`detailMount`), so rendering the case
 * study never blocks the start of the WebGL animation. On the way back the
 * content clears first while the card folds back into its slot.
 */
export const PROJECT_TRANSITION = {
  detailMount: 450,
  open: 750,
  closeLead: 400,
  close: 375,
  closeFallback: 450,
  mobileClose: 900,
} as const;

/**
 * Orchestrates the shared-element style transition between the work carousel
 * and a project case study. The home page (and its WebGL stage) stays mounted
 * behind the detail view while a project is open, so going back can fold the
 * expanded card straight into the slot it came from.
 */
@Injectable({ providedIn: 'root' })
export class ProjectStageService {
  private readonly router = inject(Router);
  private readonly smoothScroll = inject(SmoothScrollService);

  private readonly _activeProject = signal<WorkProject | null>(null);
  private readonly _phase = signal<ProjectPhase>('idle');
  private readonly _standalone = signal(false);
  private readonly _direction = signal(0);
  private readonly _detailMounted = signal(false);

  readonly activeProject = this._activeProject.asReadonly();
  readonly phase = this._phase.asReadonly();
  /** True when the detail page was opened directly (deep link), with no card to unfold. */
  readonly standalone = this._standalone.asReadonly();
  /** -1 / +1 when stepping between projects, 0 for direct opens. */
  readonly direction = this._direction.asReadonly();
  /** True once the case-study view should be rendered over the work stage. */
  readonly detailMounted = this._detailMounted.asReadonly();

  private stage: WorkStageHandle | null = null;
  private fromHome = false;
  private initialized = false;
  private savedScroll: number | null = null;
  private closingIndex = -1;
  private closingFromHome = false;
  private detailTimer: number | null = null;
  private openTimer: number | null = null;
  private closeLeadTimer: number | null = null;
  private closeFallbackTimer: number | null = null;

  private readonly reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  private readonly mobileQuery =
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 640px)')
      : null;

  // ── stage registration ──────────────────────────────────────

  registerStage(stage: WorkStageHandle): void {
    this.stage = stage;
  }

  unregisterStage(stage: WorkStageHandle): void {
    if (this.stage === stage) this.stage = null;
  }

  // ── opening ─────────────────────────────────────────────────

  /** Called by the work carousel when a card is clicked. */
  openFromCard(
    project: WorkProject,
    index: number,
    uv: { x: number; y: number } | null,
    instant = false,
  ): void {
    if (this._phase() !== 'idle') return;

    this.fromHome = true;
    this.initialized = true;
    this.savedScroll = this.smoothScroll.scrollTop;
    this._standalone.set(false);
    this._direction.set(0);
    this._activeProject.set(project);
    this.smoothScroll.stop();

    if (instant) {
      // Mobile poster deck has no WebGL card to expand: open the paper view
      // straight away with the backdrop already in place.
      this._phase.set('open');
      this._detailMounted.set(true);
      this.stage?.expand(index, null, false);
    } else {
      this._phase.set('opening');
      this._detailMounted.set(false);
      this.stage?.expand(index, uv, !this.reducedMotion);
      this.startOpenTimers();
    }

    void this.router.navigate(['/projects', project.slug], {
      state: { fromWork: true },
    });
  }

  /** Switches the expanded project while the detail view is already open. */
  goToProject(slug: string): void {
    const phase = this._phase();
    if (phase !== 'open' && phase !== 'opening') return;

    const project = findWorkProject(slug);
    const current = this._activeProject();
    if (!project || current?.slug === slug) return;

    const index = WORK_PROJECTS.findIndex((p) => p.slug === slug);
    this._activeProject.set(project);

    if (this.fromHome && this.stage) {
      this.stage.swapExpanded(index);
      this.savedScroll = this.smoothScroll.scrollTop;
    }

    void this.router.navigate(['/projects', project.slug], {
      replaceUrl: true,
      state: { fromWork: this.fromHome },
    });
  }

  /** Step through the collection from the detail dock. */
  navigateProject(direction: number): void {
    const current = this._activeProject();
    if (!current) return;
    const count = WORK_PROJECTS.length;
    const index = WORK_PROJECTS.findIndex((p) => p.slug === current.slug);
    if (index < 0) return;
    const next = WORK_PROJECTS[((index + direction) % count + count) % count];
    if (!next) return;
    this._direction.set(direction > 0 ? 1 : direction < 0 ? -1 : 0);
    this.goToProject(next.slug);
  }

  // ── closing ─────────────────────────────────────────────────

  /** Close the open project (close button, Escape, top-right Close). */
  close(): void {
    const phase = this._phase();
    if (phase === 'closing' || phase === 'idle') return;
    this.beginClose();
  }

  /** Called by the carousel once the folded card has settled in its slot. */
  handleEngineClosed(): void {
    if (this._phase() !== 'closing') return;
    this.finalizeClose();
  }

  // ── routing ─────────────────────────────────────────────────

  /**
   * Reconciles the service with the router URL. Called by App on every
   * NavigationEnd and once on startup.
   */
  syncWithRoute(slug: string | null): void {
    if (slug === null) {
      this.initialized = true;
      const phase = this._phase();
      if (phase === 'open' || phase === 'opening') {
        // Browser back / forward to the home URL while a project was showing.
        this.beginClose();
      }
      return;
    }

    const project = findWorkProject(slug);
    if (!project) {
      void this.router.navigateByUrl('/', { replaceUrl: true });
      return;
    }

    const phase = this._phase();
    const current = this._activeProject();

    // First match in this app session: a deep link. Render the case study
    // straight away instead of expanding a card from the home carousel.
    if (!this.initialized) {
      this.initialized = true;
      this.fromHome = false;
      this._standalone.set(true);
      this._direction.set(0);
      this._activeProject.set(project);
      this._phase.set('open');
      this._detailMounted.set(true);
      this.smoothScroll.stop();
      return;
    }

    if (current?.slug === project.slug && phase !== 'idle') return;

    if (phase === 'idle') {
      // History forward / programmatic navigation back into a project.
      this._direction.set(0);
      this._activeProject.set(project);
      this.smoothScroll.stop();
      const index = WORK_PROJECTS.findIndex((p) => p.slug === project.slug);

      if (this.stage) {
        this.fromHome = true;
        this.savedScroll = this.smoothScroll.scrollTop;
        this._standalone.set(false);
        this._phase.set('opening');
        this._detailMounted.set(false);
        this.stage.expand(index, null, !this.reducedMotion);
        this.startOpenTimers();
      } else {
        this.fromHome = false;
        this._standalone.set(true);
        this._phase.set('open');
        this._detailMounted.set(true);
      }
      return;
    }

    if (phase === 'closing') {
      // Navigated forward again while the close animation was running.
      this.clearTimers();
      this._direction.set(0);
      this._activeProject.set(project);
      this._phase.set('open');
      this._detailMounted.set(true);
      if (this.fromHome && this.stage) {
        const index = WORK_PROJECTS.findIndex((p) => p.slug === project.slug);
        this.stage.swapExpanded(index);
        this.savedScroll = this.smoothScroll.scrollTop;
      }
      return;
    }

    // opening / open while the URL changes to another project.
    this._direction.set(0);
    this._activeProject.set(project);
  }

  // ── internals ───────────────────────────────────────────────

  private startOpenTimers(): void {
    if (this.detailTimer !== null) clearTimeout(this.detailTimer);
    if (this.openTimer !== null) clearTimeout(this.openTimer);

    this.detailTimer = window.setTimeout(
      () => {
        this.detailTimer = null;
        if (this._phase() === 'opening') this._detailMounted.set(true);
      },
      this.reducedMotion ? 0 : PROJECT_TRANSITION.detailMount,
    );

    this.openTimer = window.setTimeout(
      () => {
        this.openTimer = null;
        if (this._phase() !== 'opening') return;
        this._phase.set('open');
        this._detailMounted.set(true);
      },
      this.reducedMotion ? 0 : PROJECT_TRANSITION.open,
    );
  }

  private beginClose(): void {
    const project = this._activeProject();
    if (!project) return;
    if (this._phase() === 'closing' || this._phase() === 'idle') return;

    this.clearTimers();
    this.closingIndex = WORK_PROJECTS.findIndex((p) => p.slug === project.slug);
    this.closingFromHome = this.fromHome && this.stage !== null;
    this._direction.set(0);
    this._phase.set('closing');

    const state = window.history.state as { fromWork?: boolean } | null;
    if (this.fromHome && state?.fromWork) {
      window.history.back();
    } else {
      void this.router.navigateByUrl('/', {
        replaceUrl: true,
        state: { work: project.slug },
      });
    }

    if (this.mobileQuery?.matches) {
      // Phones: the case study slides out to the right with CSS, no card fold.
      if (!this.closingFromHome && this.closingIndex >= 0) {
        this.stage?.revealProject?.(this.closingIndex);
      }
      this.closeFallbackTimer = window.setTimeout(
        () => {
          this.closeFallbackTimer = null;
          this.finalizeClose();
        },
        this.reducedMotion ? 0 : PROJECT_TRANSITION.mobileClose,
      );
      return;
    }

    if (!this.closingFromHome) {
      // Deep link: there is no card to fold back, so the work section moves
      // into place behind the fading overlay and is revealed underneath it.
      if (this.closingIndex >= 0) this.stage?.revealProject?.(this.closingIndex);
      this.closeFallbackTimer = window.setTimeout(
        () => {
          this.closeFallbackTimer = null;
          this.finalizeClose();
        },
        this.reducedMotion ? 0 : PROJECT_TRANSITION.closeFallback,
      );
      return;
    }

    const lead = this.reducedMotion ? 0 : PROJECT_TRANSITION.closeLead;
    this.closeLeadTimer = window.setTimeout(() => {
      this.closeLeadTimer = null;
      if (this._phase() !== 'closing') return;
      this.stage?.collapse(!this.reducedMotion);
      // The carousel calls handleEngineClosed() when the mesh has settled.
    }, lead);
  }

  private finalizeClose(): void {
    const wasFromHome = this.closingFromHome;
    const saved = this.savedScroll;
    this.clearTimers();
    this._phase.set('idle');
    this._activeProject.set(null);
    this._detailMounted.set(false);
    this._standalone.set(false);
    this._direction.set(0);
    this.fromHome = false;
    this.closingFromHome = false;
    this.closingIndex = -1;
    this.savedScroll = null;
    this.smoothScroll.start();

    if (wasFromHome && saved !== null) {
      // Undo any native history scroll restoration (or fragment jump) so the
      // carousel is on exactly the same slide as when the card was clicked.
      this.smoothScroll.scrollTo(saved, { immediate: true });
      this.stage?.syncToScroll?.();
    }
  }

  private clearTimers(): void {
    if (this.detailTimer !== null) {
      clearTimeout(this.detailTimer);
      this.detailTimer = null;
    }
    if (this.openTimer !== null) {
      clearTimeout(this.openTimer);
      this.openTimer = null;
    }
    if (this.closeLeadTimer !== null) {
      clearTimeout(this.closeLeadTimer);
      this.closeLeadTimer = null;
    }
    if (this.closeFallbackTimer !== null) {
      clearTimeout(this.closeFallbackTimer);
      this.closeFallbackTimer = null;
    }
  }
}
