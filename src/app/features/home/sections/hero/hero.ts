import {
  Component,
  ElementRef,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ThreeSceneComponent } from './three-scene/three-scene';
import { GlobeCssComponent } from '../../../../shared/components/globe/globe-css';
import { IntroService } from '../../../../core/services/intro.service';
import gsap from 'gsap';

@Component({
  selector: 'app-hero',
  imports: [ThreeSceneComponent, GlobeCssComponent],
  template: `
    <section class="hero" #heroSection>

      <!-- WebGL sphere -->
      <div class="hero__scene" #sceneWrap>
        <app-three-scene />
      </div>

      <!-- Diagonal arrow -->
      <div class="hero__arrow" #arrow>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="1.5"
             stroke-linecap="round" stroke-linejoin="round">
          <line x1="7" y1="7" x2="17" y2="17"/>
          <polyline points="17 7 17 17 7 17"/>
        </svg>
      </div>

      <!-- Bottom-right: role -->
      <div class="hero__role" #role>
        <span>Software</span>
        <span>Developer &amp; Designer</span>
      </div>

      <!-- Bottom-left: location pill -->
      <div class="hero__pill" #pill>
        <span class="hero__pill-text">
          Based in<br />Pakistan
        </span>
        <span class="hero__pill-icon">
          <app-globe-css />
        </span>
      </div>

      <!--
        Marquee name strip.
        Two identical copies sit side by side. GSAP reads the pixel width
        of copy 1 at runtime and animates by exactly that amount, so the
        loop is always seamless regardless of font rendering.
      -->
      <div class="hero__marquee" #marqueeWrap>
        <div class="hero__marquee-track" #marqueeTrack>
          <div class="hero__marquee-text" #marqueeItem>
            Umair Zafar&nbsp;&ndash;&nbsp;Muhammad&nbsp;
          </div>
          <div class="hero__marquee-text" aria-hidden="true">
            Umair Zafar&nbsp;&ndash;&nbsp;Muhammad&nbsp;
          </div>
        </div>
      </div>

    </section>
  `,
  styles: [`
    /* ── Hero shell ─────────────────────────────────── */
    .hero {
      position: relative;
      width: 100%;
      height: var(--vh100, 100svh);
      background-color: var(--color-bg);
      overflow: hidden;
    }

    /* ── WebGL scene — full hero width so cue stick has room ── */
    .hero__scene {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    app-three-scene {
      display: block;
      width: 100%;
      height: 100%;
    }

    /* ── Diagonal arrow ─────────────────────────────── */
    .hero__arrow {
      position: absolute;
      bottom: calc(var(--marquee-height) + 4.5rem);
      right: 2.5rem;
      transform: translateX(-7.5rem);
      color: var(--color-fg);
      opacity: 0.55;
    }

    @media (max-width: 720px) {
      .hero__arrow {
        bottom: calc(var(--marquee-height) + 4rem);
        right: 1.5rem;
        transform: translateX(-5rem);
      }
    }

    /* ── Role text ──────────────────────────────────── */
    .hero__role {
      position: absolute;
      right: 2.5rem;
      bottom: calc(var(--marquee-height) + 2.5rem);
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      line-height: 1.25;
    }

    .hero__role span {
      font-size: clamp(0.9rem, 1.3vw, 1.1rem);
      font-weight: 400;
      letter-spacing: -0.015em;
      color: var(--color-fg);
    }

    /* ── Location pill ──────────────────────────────── */
    .hero__pill {
      position: absolute;
      left: 0;
      bottom: calc(var(--marquee-height) + 2.5rem);
      display: flex;
      align-items: center;
      gap: 0;
      background-color: var(--color-pill-bg);
      color: var(--color-pill-fg);
      border-radius: 0 999px 999px 0;
      padding: 0.9rem 0 0.9rem 1.4rem;
      overflow: visible;
    }

    .hero__pill-text {
      font-size: 0.78rem;
      font-weight: 400;
      line-height: 1.5;
      letter-spacing: 0.01em;
      padding-right: 1rem;
    }

    .hero__pill-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 3.6rem;
      height: 3.6rem;
      border-radius: 50%;
      background-color: #999d9e;
      flex-shrink: 0;
      margin-right: 0.5rem;
    }

    app-globe-css {
      display: block;
      --globe-size: 1.9rem;
      --globe-color: #ffffff;
    }

    /* Phones: trim the location pill so it sits lighter against the smaller
       sphere. Desktop keeps the original proportions. */
    @media (max-width: 720px) {
      .hero__pill {
        padding: 0.75rem 0 0.75rem 1.2rem;
      }

      .hero__pill-text {
        font-size: 0.73rem;
        padding-right: 0.85rem;
      }

      .hero__pill-icon {
        width: 3.15rem;
        height: 3.15rem;
        margin-right: 0.4rem;
      }

      app-globe-css {
        --globe-size: 1.65rem;
      }
    }

    /* ── Marquee strip ──────────────────────────────── */
    /*
      The strip sits flush at the bottom.
      --marquee-height is used by pill/role to position themselves above it.
    */
    :host {
      --marquee-height: clamp(5rem, 13vw, 13rem);
    }

    .hero__marquee {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: var(--marquee-height);
      overflow: hidden;
      pointer-events: none;
      /* Clip the top edge so text doesn't bleed into the scene */
      -webkit-mask-image: linear-gradient(
        to bottom,
        transparent 0%,
        black 18%
      );
      mask-image: linear-gradient(
        to bottom,
        transparent 0%,
        black 18%
      );
    }

    .hero__marquee-track {
      display: flex;
      flex-wrap: nowrap;
      align-items: flex-end;
      width: max-content;
      height: 100%;
      will-change: transform;
    }

    .hero__marquee-text {
      display: block;
      flex-shrink: 0;
      white-space: nowrap;
      width: max-content;
      font-size: clamp(5rem, 13vw, 13rem);
      font-weight: 700;
      letter-spacing: -0.04em;
      line-height: 0.9;
      color: var(--color-fg);
      padding-bottom: 0.02em;
      padding-right: 0.15em;
    }
  `],
})
export class HeroComponent implements AfterViewInit, OnDestroy {
  @ViewChild('heroSection')  heroRef!: ElementRef<HTMLElement>;
  @ViewChild('sceneWrap')    sceneRef!: ElementRef<HTMLElement>;
  @ViewChild('marqueeWrap')  marqueeWrapRef!: ElementRef<HTMLElement>;
  @ViewChild('marqueeTrack') marqueeTrackRef!: ElementRef<HTMLElement>;
  @ViewChild('marqueeItem')  marqueeItemRef!: ElementRef<HTMLElement>;
  @ViewChild('pill')         pillRef!: ElementRef<HTMLElement>;
  @ViewChild('role')         roleRef!: ElementRef<HTMLElement>;
  @ViewChild('arrow')        arrowRef!: ElementRef<HTMLElement>;

  private readonly intro = inject(IntroService);
  private readonly viewReady = signal(false);

  private ctx?: gsap.Context;
  private started = false;
  private marqueeTick?: (time: number, deltaTime: number) => void;
  private marqueeObserver?: ResizeObserver;
  private marqueeVisibilityObserver?: IntersectionObserver;
  private marqueeVisible = true;

  constructor() {
    effect(() => {
      this.intro.revealStarted();
      this.tryStart();
    });
  }

  ngAfterViewInit(): void {
    this.viewReady.set(true);
    this.tryStart();
  }

  private tryStart(): void {
    if (this.started || !this.viewReady() || !this.intro.revealStarted()) return;
    this.started = true;
    this.playIntro();
  }

  private playIntro(): void {
    this.ctx = gsap.context(() => {

      // ── Entrance timeline ──────────────────────────
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      // Marquee strip slides up from below the fold on load
      tl.from(this.marqueeWrapRef.nativeElement, {
        y: '100%',
        duration: 1.2,
        ease: 'power4.out',
      }, 0);

      // Sphere scales + fades in
      tl.from(this.sceneRef.nativeElement, {
        opacity: 0,
        scale: 0.84,
        duration: 1.3,
        ease: 'power3.out',
      }, 0.1);

      // Pill slides in from left
      tl.from(this.pillRef.nativeElement, {
        x: -24,
        opacity: 0,
        duration: 0.75,
      }, 0.55);

      // Role slides in from right
      tl.from(this.roleRef.nativeElement, {
        x: 24,
        opacity: 0,
        duration: 0.75,
      }, 0.55);

      // Arrow fades in
      tl.from(this.arrowRef.nativeElement, {
        opacity: 0,
        duration: 0.5,
      }, 0.75);

      // ── Scroll-reactive marquee loop ───────────────
      // The strip drifts left (right-to-left) at a constant, seamless pace when idle.
      // Scroll direction drives the strip, and scroll speed drives how fast:
      //   · scrolling down (top → bottom) → strip runs left-to-right (rightwards)
      //   · scrolling up   (bottom → top) → strip runs right-to-left (leftwards, faster)
      // Either way the faster you scroll, the faster it moves. On release it
      // eases back to the idle drift (right-to-left). Driven by the GSAP ticker so the motion
      // is frame-rate independent (and already shares a clock with Lenis).
      const track = this.marqueeTrackRef.nativeElement;
      const item = this.marqueeItemRef.nativeElement;

      let itemWidth = item.offsetWidth;
      let x = -itemWidth;
      let speed = 0;
      let prevScrollY = window.scrollY;
      let scrollVelocity = 0;
      // 1 = scrolling down (left-to-right), 0 = idle (right-to-left), -1 = scrolling up (right-to-left faster)
      let scrollDir: -1 | 0 | 1 = 0;

      const baseSpeed = () => -itemWidth / 14; // px per second (negative = right-to-left)

      const tick = (_time: number, deltaTime: number) => {
        if (!this.marqueeVisible || document.hidden) {
          prevScrollY = window.scrollY;
          scrollVelocity = 0;
          return;
        }

        const dt = Math.min(deltaTime / 1000, 0.05) || 1 / 60;

        // Smoothed scroll velocity in px/s (positive = scrolling down)
        const rawVelocity = (window.scrollY - prevScrollY) / dt;
        prevScrollY = window.scrollY;
        scrollVelocity +=
          (rawVelocity - scrollVelocity) * (1 - Math.exp(-dt * 9));

        // Hysteresis keeps direction changes from flickering around zero
        if (scrollVelocity > 45) scrollDir = 1; // scrolling down
        else if (scrollVelocity < -45) scrollDir = -1; // scrolling up
        else if (Math.abs(scrollVelocity) < 12) scrollDir = 0;

        // Direction follows the scroll, magnitude follows the scroll speed
        const boost = Math.min(Math.abs(scrollVelocity) * 0.45, 2000);
        const targetSpeed =
          scrollDir === 0
            ? baseSpeed() // idle → right-to-left (negative)
            : scrollDir === 1
              ? boost // scrolling down → left-to-right (positive/rightward)
              : baseSpeed() - boost; // scrolling up → right-to-left faster (more negative)

        // Ease the real speed toward the target for buttery transitions
        speed += (targetSpeed - speed) * (1 - Math.exp(-dt * 6));

        x += speed * dt;

        // Seamless wrap: both copies are identical, so shifting by exactly
        // one copy width lands on visually identical pixels.
        if (x > 0) x -= itemWidth;
        else if (x < -itemWidth) x += itemWidth;

        gsap.set(track, { x });
      };

      gsap.ticker.add(tick);
      this.marqueeTick = tick;

      // Keep the loop honest when the text reflows (resize / font load)
      const ro = new ResizeObserver(() => {
        const nextWidth = item.offsetWidth;
        if (nextWidth && Math.abs(nextWidth - itemWidth) > 1) {
          x = (((x % nextWidth) + nextWidth) % nextWidth) - nextWidth;
          itemWidth = nextWidth;
        }
      });
      ro.observe(item);
      this.marqueeObserver = ro;

      // Skip the offscreen marquee update; the ticker itself stays shared.
      const visibility = new IntersectionObserver((entries) => {
        const entry = entries[entries.length - 1];
        this.marqueeVisible = !!entry?.isIntersecting;
        if (!this.marqueeVisible) {
          scrollVelocity = 0;
          prevScrollY = window.scrollY;
        }
      });
      visibility.observe(this.heroRef.nativeElement);
      this.marqueeVisibilityObserver = visibility;

    }, this.heroRef.nativeElement);
  }

  ngOnDestroy(): void {
    if (this.marqueeTick) gsap.ticker.remove(this.marqueeTick);
    this.marqueeObserver?.disconnect();
    this.marqueeVisibilityObserver?.disconnect();
    this.ctx?.revert();
    gsap.set(this.marqueeTrackRef.nativeElement, { clearProps: 'transform' });
  }
}
