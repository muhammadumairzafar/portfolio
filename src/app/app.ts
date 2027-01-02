import { Component, DestroyRef, NgZone, OnInit, OnDestroy, inject, effect } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { SmoothScrollService } from './core/services/smooth-scroll.service';
import { stableViewportHeight } from './core/utils/viewport-height';
import { ProjectStageService } from './core/services/project-stage.service';
import { ProjectDetailComponent } from './features/project-detail/project-detail';
import { DotCursorComponent } from './shared/cursor/dot-cursor.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ProjectDetailComponent, DotCursorComponent],
  template: `
    <router-outlet />
    @if (stage.activeProject() && stage.detailMounted()) {
      <app-project-detail />
    }
    <app-dot-cursor />
  `,
})
export class App implements OnInit, OnDestroy {
  readonly stage = inject(ProjectStageService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private scrollRaf = 0;
  private sawNavigation = false;

  constructor(
    private smoothScroll: SmoothScrollService,
    private zone: NgZone,
  ) {
    effect(() => {
      const open = this.stage.activeProject() !== null;
      document.documentElement.classList.toggle('project-open', open);
      this.zone.runOutsideAngular(() => this.scheduleScrollProgress());
    });
    this.destroyRef.onDestroy(() => {
      document.documentElement.classList.remove('project-open');
    });
  }

  ngOnInit(): void {
    this.smoothScroll.init();
    this.zone.runOutsideAngular(() => {
      window.addEventListener('scroll', this.onScroll, { passive: true });
      window.addEventListener('resize', this.onScroll, { passive: true });
      this.updateScrollProgress();
    });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.sawNavigation = true;
        this.stage.syncWithRoute(this.routeSlug());
      });

    // Safety net in case the initial navigation completed before this
    // subscription was attached.
    Promise.resolve().then(() => {
      if (this.sawNavigation || !this.router.navigated) return;
      this.sawNavigation = true;
      this.stage.syncWithRoute(this.routeSlug());
    });
  }

  ngOnDestroy(): void {
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onScroll);
    if (this.scrollRaf) {
      cancelAnimationFrame(this.scrollRaf);
    }
  }

  /** Slug of the deepest activated `projects/:slug` route, if any. */
  private routeSlug(): string | null {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return route.paramMap.get('slug');
  }

  private readonly onScroll = (): void => {
    this.scheduleScrollProgress();
  };

  private scheduleScrollProgress(): void {
    if (this.scrollRaf) return;
    this.scrollRaf = requestAnimationFrame(() => {
      this.scrollRaf = 0;
      this.updateScrollProgress();
    });
  }

  private updateScrollProgress(): void {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - stableViewportHeight();
    const progress = scrollHeight > 0 ? Math.min(1, Math.max(0, scrollTop / scrollHeight)) : 0;

    document.body.style.setProperty('--scroll-progress', progress.toFixed(4));
  }
}
