import { Injectable, OnDestroy } from '@angular/core';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export interface SmoothScrollToOptions {
  immediate?: boolean;
  duration?: number;
}

@Injectable({ providedIn: 'root' })
export class SmoothScrollService implements OnDestroy {
  private lenis!: Lenis;

  init(): void {
    this.lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });

    // Tie Lenis into GSAP ticker and notify ScrollTrigger on every scroll
    // update so pinned/sticky triggers never drift out of sync.
    this.lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      this.lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  /** Current animated scroll position, in pixels. */
  get scrollTop(): number {
    return this.lenis?.scroll ?? window.scrollY;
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
      force: true,
    });
  }

  ngOnDestroy(): void {
    this.lenis?.destroy();
    gsap.ticker.remove(() => {});
  }
}
