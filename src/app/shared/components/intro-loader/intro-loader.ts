import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import gsap from 'gsap';
import { IntroService } from '../../../core/services/intro.service';
import { ProjectStageService } from '../../../core/services/project-stage.service';
import { SmoothScrollService } from '../../../core/services/smooth-scroll.service';

/**
 * Initial page-load overlay, inspired by the Dennis Snellenberg loader:
 * a dark screen cycles through greetings, then slides up with a rounded
 * trailing edge to reveal the hero. DOM/CSS/GSAP only — no WebGL.
 *
 * Mounted once by the home component. Because the home route is reused while
 * a case study is open, it never replays when returning from a project.
 */
@Component({
  selector: 'app-intro-loader',
  template: `
    <div
      #root
      class="intro"
      [class.is-revealing]="revealing()"
      [class.is-done]="done()"
      role="status"
      aria-label="Loading"
    >
      <div class="intro__screen" #screen>
        <div class="intro__words">
          @for (word of words; track word; let i = $index) {
            <span class="intro__word" [class.is-first]="i === 0">
              <span class="intro__dot" aria-hidden="true"></span>
              <span>{{ word }}</span>
            </span>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: contents;
    }

    .intro {
      --intro-bg: #0f0f0f;
      --intro-fg: #ecece5;
      position: fixed;
      inset: 0;
      z-index: 700;
      overflow: hidden;
      pointer-events: auto;
    }

    .intro.is-revealing {
      pointer-events: none;
    }

    .intro.is-done {
      display: none;
    }

    .intro__screen {
      position: absolute;
      inset: 0;
      background: var(--intro-bg);
      color: var(--intro-fg);
      transform: translate3d(0, 0, 0);
      will-change: transform;
    }

    /* Curved trailing edge that follows the screen as it lifts away. */
    .intro__screen::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 0;
      width: 100%;
      height: clamp(42px, calc(var(--vhu) * 8), 88px);
      background: var(--intro-bg);
      border-bottom-left-radius: 50% 100%;
      border-bottom-right-radius: 50% 100%;
    }

    .intro__words {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      pointer-events: none;
    }

    .intro__word {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.17em;
      padding: 0 1.25rem;
      font-size: clamp(2.6rem, 5.5vw, 4.6rem);
      font-weight: 400;
      line-height: 1;
      letter-spacing: -0.045em;
      white-space: nowrap;
      color: var(--intro-fg);
      opacity: 0;
      will-change: transform, opacity;
    }

    .intro__word.is-first {
      opacity: 1;
    }

    .intro__dot {
      flex: none;
      width: 0.16em;
      height: 0.16em;
      border-radius: 50%;
      background: currentColor;
    }

    @media (prefers-reduced-motion: reduce) {
      .intro {
        display: none;
      }
    }
  `],
})
export class IntroLoaderComponent implements AfterViewInit, OnDestroy {
  @ViewChild('root', { static: true }) private rootRef!: ElementRef<HTMLElement>;
  @ViewChild('screen', { static: true }) private screenRef!: ElementRef<HTMLElement>;

  private readonly intro = inject(IntroService);
  private readonly smoothScroll = inject(SmoothScrollService);
  private readonly stage = inject(ProjectStageService);
  private readonly zone = inject(NgZone);

  protected readonly words = [
    'Hello',
    'Bonjour',
    'Hallo',
    'Ciao',
    'Olá',
    'Hola',
    'Hallå',
    'Salam',
  ];
  protected readonly revealing = signal(false);
  protected readonly done = signal(false);

  private ctx?: gsap.Context;
  private timeline?: gsap.core.Timeline;
  private pageLocked = false;
  private scrollStopped = false;

  ngAfterViewInit(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.intro.startReveal();
      this.done.set(true);
      return;
    }

    this.lockPage();
    this.zone.runOutsideAngular(() => {
      this.ctx = gsap.context(() => this.playWords(), this.rootRef.nativeElement);
    });
  }

  /**
   * Cycle through the greetings. Words are stacked on top of each other and
   * slide vertically so only transforms and opacity are animated.
   */
  private playWords(): void {
    const words = Array.from(
      this.rootRef.nativeElement.querySelectorAll<HTMLElement>('.intro__word'),
    );
    const step = 0.15;

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => this.reveal(),
    });

    words.forEach((word, index) => {
      if (index > 0) {
        tl.fromTo(
          word,
          { yPercent: 110, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.2 },
          index * step - 0.06,
        );
      }
      if (index < words.length - 1) {
        tl.to(
          word,
          { yPercent: -110, opacity: 0, duration: 0.2, ease: 'power3.in' },
          (index + 1) * step - 0.04,
        );
      }
    });

    // Let the final greeting sit for a beat before the page opens.
    tl.to({}, { duration: 0.18 });
    this.timeline = tl;
  }

  private reveal(): void {
    const screen = this.screenRef.nativeElement;
    this.revealing.set(true);
    this.intro.startReveal();

    // Overshoot by the height of the curved pseudo-element below the screen so
    // no sliver of it is left hanging at the top once the reveal completes.
    const distance = Math.round(screen.offsetHeight * 1.12) + 8;

    const tl = gsap.timeline({
      defaults: { ease: 'power4.inOut' },
      onComplete: () => this.finish(),
    });
    tl.to(screen, { y: -distance, duration: 0.92 }, 0);
    this.timeline = tl;
  }

  private finish(): void {
    this.done.set(true);
    this.unlockPage();
  }

  private lockPage(): void {
    if (this.pageLocked) return;
    this.pageLocked = true;
    document.documentElement.classList.add('intro-open');
    this.smoothScroll.stop();
    this.scrollStopped = true;
  }

  private unlockPage(): void {
    if (!this.pageLocked) return;
    this.pageLocked = false;
    document.documentElement.classList.remove('intro-open');
    // A deep link opens straight onto a case study, which keeps the home
    // page's Lenis stopped. Only release the scroll when no project is open.
    if (this.scrollStopped && !this.stage.activeProject()) {
      this.smoothScroll.start();
    }
    this.scrollStopped = false;
  }

  ngOnDestroy(): void {
    this.timeline?.kill();
    this.ctx?.revert();
    this.unlockPage();
  }
}
