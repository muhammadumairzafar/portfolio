import { Injectable, OnDestroy } from '@angular/core';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export interface SmoothScrollToOptions {
  immediate?: boolean;
  duration?: number;
  /** Block wheel/touch input until this programmatic scroll completes. */
  lock?: boolean;
}

@Injectable({ providedIn: 'root' })
export class SmoothScrollService implements OnDestroy {
  private lenis!: Lenis;
  private readonly tick = (time: number) => {
    this.lenis?.raf(time * 1000);
  };

  init(): void {
    // The page owns its scroll position (Lenis + carousel transitions), so the
    // browser must not restore an older scroll offset underneath a closing
    // case study before the card has folded back into its slot.
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }

    // Mobile browsers fire resize when their address bar hides/shows. Never
    // let that re-measure every ScrollTrigger (which would resize pinned /
    // sticky sections mid-scroll); real width/orientation changes still refresh.
    ScrollTrigger.config({ ignoreMobileResize: true });

    this.lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });

    // Tie Lenis into GSAP ticker and notify ScrollTrigger on every scroll
    // update so pinned/sticky triggers never drift out of sync.
    this.lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(this.tick);
    gsap.ticker.lagSmoothing(0);
  }

  /** Current animated scroll position, in pixels. */
  get scrollTop(): number {
    return this.lenis?.scroll ?? window.scrollY;
  }

  /** Freeze the page behind an overlay (e.g. the project detail view). */
  stop(): void {
    this.lenis?.stop();
  }

  /** Release the page after the overlay closes. */
  start(): void {
    this.lenis?.start();
  }

  /**
   * Programmatic scroll that stays in sync with Lenis (used by the work
   * carousel's drag / arrows). Falls back to a native jump before init.
   */
  scrollTo(target: number, options: SmoothScrollToOptions = {}): void {
    if (!this.lenis) {
      window.scrollTo({ top: target, behavior: options.immediate ? 'auto' : 'smooth' });
      return;
    }
    this.lenis.scrollTo(target, {
      immediate: options.immediate,
      duration: options.duration,
      lock: options.lock,
      force: true,
    });
  }

  ngOnDestroy(): void {
    gsap.ticker.remove(this.tick);
    this.lenis?.destroy();
  }
}
