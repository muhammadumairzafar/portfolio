import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { SmoothScrollService } from '../../../../core/services/smooth-scroll.service';
import { ButtonHoverDirective } from '../../../../shared/button-hover/button-hover.directive';
import { VenomButtonDirective } from '../../../../shared/venom/venom-button.directive';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Contact — the closing section.
 *
 * One viewport that ends the page on purpose: availability, a single clear
 * action (email), and the small print. It doubles as the site footer, so the
 * navbar's "Contact" anchor finally lands somewhere.
 */
@Component({
  selector: 'app-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonHoverDirective, VenomButtonDirective],
  template: `
    <section class="contact" id="contact" #section aria-labelledby="contact-title">
      <div class="contact__stage">
        <!-- Mobile bleed background lives on its own layer so scrolling only
             moves/clips it instead of recalculating the panel's layout. -->
        <div class="contact__bleed" aria-hidden="true"></div>
        <div class="contact__panel" #panel>
          <div class="contact__head">
            <div class="contact__kicker-row">
              <p class="contact__kicker">Contact</p>
            </div>

            <h2 class="contact__title" id="contact-title">
              Let's build<br />
              something good.
            </h2>
          </div>

          <div class="contact__actions">
            <a
              class="contact__mail"
              appVenomButton
              [href]="gmailCompose"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span class="btn-fx__label">
                <span class="contact__mail-text">fareumair7&#64;gmail.com</span>
                <span class="contact__mail-arrow" aria-hidden="true">↗</span>
              </span>
            </a>
          </div>

          <footer class="contact__foot">
            <div class="contact__column contact__column--links">
              <span class="contact__label">Elsewhere</span>
              <nav class="contact__links" aria-label="Social links">
                <a
                  appButtonHover
                  href="https://github.com/muhammadumairzafar"
                  target="_blank"
                  rel="noopener noreferrer"
                ><span class="btn-fx__label">GitHub <span aria-hidden="true">↗</span></span></a>
                <a
                  appButtonHover
                  href="https://www.linkedin.com/in/umair-zafar-bab325438/"
                  target="_blank"
                  rel="noopener noreferrer"
                ><span class="btn-fx__label">LinkedIn <span aria-hidden="true">↗</span></span></a>
                <a appButtonHover href="tel:+923113650945"><span class="btn-fx__label">+92 311 365 0945</span></a>
              </nav>
            </div>

            <div class="contact__column contact__column--end">
              <span class="contact__label">Based in</span>
              <p class="contact__place">Pakistan · PKT (UTC+5)</p>
              <button type="button" class="contact__top-link" appButtonHover (click)="backToTop()">
                <span class="btn-fx__label">Back to top <span aria-hidden="true">↑</span></span>
              </button>
            </div>
          </footer>

          <div class="contact__colophon">
            <span>© {{ year }} Muhammad Umair Zafar</span>
            <span>Built with Angular, Three.js &amp; GSAP</span>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        background: var(--color-bg);
      }

      .contact {
        position: relative;
      }

      .contact__stage {
        /* --contact-bleed runs 0 → 1 while the section scrolls into view.
           It drives the dark panel from inset card to edge-to-edge full bleed. */
        --contact-gutter: clamp(1.1rem, 3vw, 2.75rem);
        --contact-radius: clamp(16px, 2vw, 28px);
        --contact-top-gap: clamp(6.5rem, calc(var(--vhu) * 12), 8.5rem);
        --contact-panel-pad: clamp(1.5rem, 5vw, 4.5rem);
        --contact-bleed: 0;
        /* Stable full-screen height even while mobile browser toolbars hide
           and show. */
        min-height: var(--vh100, 100svh);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: clamp(1.6rem, calc(var(--vhu) * 4), 3rem);
        /* Top gap collapses into the panel's own padding as it bleeds, so
           the dark surface reaches the top edge on small screens too. */
        padding: calc(var(--contact-top-gap) * (1 - var(--contact-bleed)))
          var(--contact-gutter) 0;
      }

      .contact__bleed {
        display: none;
      }

      /* ── Head group ─────────────────────────────────── */
      .contact__head {
        display: flex;
        flex-direction: column;
        gap: clamp(0.7rem, calc(var(--vhu) * 1.8), 1.2rem);
      }

      /* ── Kicker row ──────────────────────────────────── */
      .contact__kicker-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem 1rem;
      }

      /* ── Panel ───────────────────────────────────────── */
      .contact__panel {
        position: relative;
        overflow: hidden;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: clamp(1.1rem, calc(var(--vhu) * 2.6), 1.8rem);
        /* Absorbs the stage's top gap as the bleed variable rises: content
           stays put while the dark background grows up to the top edge. */
        padding: calc(var(--contact-top-gap) * var(--contact-bleed) + var(--contact-panel-pad))
          var(--contact-panel-pad) var(--contact-panel-pad);
        /* Negative side margins cancel the stage gutter as the bleed variable
           rises, so the panel spans the full viewport with no side gap. */
        margin-inline: calc(var(--contact-gutter) * var(--contact-bleed) * -1);
        border-radius: calc(var(--contact-radius) * (1 - var(--contact-bleed)));
        background: #000000;
        color: #ecece5;
      }

      .contact__kicker {
        font-size: 0.7rem;
        letter-spacing: 0.18em;
        text-transform: uppercase;
        color: rgba(236, 236, 229, 0.55);
      }
      .contact__title {
        font-size: clamp(2.6rem, 11vw, 7rem);
        font-weight: 500;
        line-height: 0.94;
        letter-spacing: -0.045em;
        text-wrap: balance;
      }

      .contact__actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: clamp(0.8rem, 2vw, 1.4rem);
        margin-top: clamp(0.4rem, calc(var(--vhu) * 1.6), 1rem);
      }

      .contact__mail {
        align-self: flex-start;
        display: inline-flex;
        align-items: baseline;
        gap: 0.45em;
        padding: 0.42em 0.78em 0.46em;
        border-radius: 999px;
        background: #ecece5;
        color: #0f0f0f;
        font-size: clamp(1.05rem, 3.3vw, 2.1rem);
        letter-spacing: -0.02em;
        /* The panel behind this button is near-black, so the hover fill
           uses the warm grey from the page palette instead of ink. */
        --fx-fill: #b5b5ad;
        --fx-hover-color: #0f0f0f;
      }

      .contact__mail .btn-fx__label {
        align-items: baseline;
      }

      .contact__mail-arrow {
        display: inline-block;
        transition: transform 0.25s ease;
      }

      .contact__mail:hover .contact__mail-arrow,
      .contact__mail:focus-visible .contact__mail-arrow {
        transform: translate(0.12em, -0.12em);
      }

      /* ── Footer ──────────────────────────────────────── */
      .contact__foot {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1.5rem 2.5rem;
        margin-top: auto;
        padding-top: clamp(2rem, calc(var(--vhu) * 6), 4.5rem);
      }

      .contact__column {
        display: flex;
        flex-direction: column;
        gap: 0.55rem;
      }

      .contact__column--end {
        align-items: flex-start;
        text-align: left;
      }

      .contact__label {
        font-size: 0.66rem;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: rgba(236, 236, 229, 0.5);
      }

      .contact__links {
        display: flex;
        flex-wrap: wrap;
        gap: 0.15rem 0.35rem;
        margin-left: -0.55rem;
        font-size: 0.95rem;
      }

      .contact__links a {
        display: inline-block;
        padding: 0.32rem 0.55rem;
        border-radius: 999px;
        color: #ecece5;
        --fx-fill: #ecece5;
        --fx-hover-color: #0f0f0f;
      }

      .contact__links .btn-fx__label,
      .contact__top-link .btn-fx__label {
        gap: 0.35em;
      }

      .contact__place {
        font-size: 0.95rem;
        color: #ecece5;
      }

      .contact__top-link {
        margin-left: -0.55rem;
        padding: 0.32rem 0.55rem;
        border: 0;
        border-radius: 999px;
        background: none;
        color: #ecece5;
        font: inherit;
        font-size: 0.95rem;
        cursor: pointer;
        --fx-fill: #ecece5;
        --fx-hover-color: #0f0f0f;
      }

      /* ── Small print ─────────────────────────────────── */
      .contact__colophon {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 0.4rem 1.5rem;
        padding-top: clamp(0.9rem, calc(var(--vhu) * 2), 1.4rem);
        border-top: 1px solid rgba(236, 236, 229, 0.16);
        font-size: 0.72rem;
        color: rgba(236, 236, 229, 0.55);
      }

      /* ── Entrance ────────────────────────────────────── */
      .contact__panel,
      .contact__foot,
      .contact__colophon {
        opacity: 0;
        transform: translateY(18px);
        transition:
          opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1),
          transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .contact.is-in .contact__panel,
      .contact.is-in .contact__foot,
      .contact.is-in .contact__colophon {
        opacity: 1;
        transform: none;
      }

      .contact.is-in .contact__panel {
        transition-delay: 0.06s;
      }

      .contact.is-in .contact__foot {
        transition-delay: 0.14s;
      }

      .contact.is-in .contact__colophon {
        transition-delay: 0.2s;
      }

      .contact {
        /* Keep the footer above the fixed work stage pinned underneath. */
        z-index: 2;
      }

      @media (max-width: 640px) {
        .contact__stage {
          /* Let the footer hug its content on phones. Forcing a full
             viewport height left a large void between the email CTA and
             the footer columns on tall screens. */
          position: relative;
          isolation: isolate;
          min-height: 0;
          /* No horizontal gutter on phones: keeps the content width (and so
             the title's line count) stable while the panel bleeds, and the
             footer hugs its content instead of leaving a void in the middle. */
          --contact-gutter: 0;
          /* Shorter top gap than desktop: the fixed navbar sits right above. */
          --contact-top-gap: clamp(4.5rem, calc(var(--vhu) * 10), 6.5rem);
          --contact-panel-pad: 1.35rem;
          gap: 1.2rem;
          /* Constant layout padding: the bleed is drawn by .contact__bleed. */
          padding-top: var(--contact-top-gap);
        }

        .contact__bleed {
          display: block;
          position: absolute;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          opacity: 0;
          transform: translateY(18px);
          transition:
            opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1),
            transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
          transition-delay: 0.06s;
        }

        .contact__bleed::before {
          content: '';
          position: absolute;
          inset: 0;
          background: #000000;
          /* Same rounded inset card -> full-bleed surface, without touching
             layout. Only paint/compositor properties change while scrolling. */
          clip-path: inset(
            calc(var(--contact-top-gap) * (1 - var(--contact-bleed))) 0 0 0
            round calc(var(--contact-radius) * (1 - var(--contact-bleed)))
          );
        }

        .contact.is-in .contact__bleed {
          opacity: 1;
          transform: none;
        }

        .contact__panel {
          position: relative;
          z-index: 1;
          gap: clamp(0.9rem, calc(var(--vhu) * 2.2), 1.4rem);
          padding: var(--contact-panel-pad);
          margin-inline: 0;
          border-radius: 0;
          background: transparent;
        }

        .contact__title {
          font-size: clamp(2.25rem, 11vw, 3.5rem);
        }

        .contact__foot {
          /* Keep the two footer columns side by side so the footer stays
             compact instead of turning into a tall stack. */
          flex-direction: row;
          flex-wrap: nowrap;
          justify-content: space-between;
          gap: 0.75rem;
          padding-top: clamp(1.4rem, calc(var(--vhu) * 4), 2.25rem);
        }

        .contact__column {
          flex: 1 1 0;
          min-width: 0;
          gap: 0.5rem;
          width: auto;
        }

        .contact__column--end {
          flex: 1.1 1 0;
        }

        .contact__links {
          flex-direction: column;
          margin-left: -0.4rem;
          gap: 0.15rem;
          font-size: clamp(0.85rem, 3.8vw, 0.95rem);
        }

        .contact__links a {
          align-self: flex-start;
          padding: 0.28rem 0.4rem;
        }

        .contact__place {
          font-size: clamp(0.85rem, 3.8vw, 0.95rem);
        }

        .contact__top-link {
          margin-left: 0;
          padding: 0.42rem 0.8rem;
          border: 1px solid rgba(236, 236, 229, 0.22);
          border-radius: 999px;
          font-size: 0.78rem;
        }

        .contact__colophon {
          flex-direction: column;
          gap: 0.4rem;
          font-size: 0.74rem;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .contact__panel,
        .contact__bleed,
        .contact__foot,
        .contact__colophon {
          opacity: 1;
          transform: none;
          transition: none;
        }
      }
    `,
  ],
})
export class ContactComponent implements AfterViewInit, OnDestroy {
  @ViewChild('section', { static: true }) sectionRef!: ElementRef<HTMLElement>;
  @ViewChild('panel', { static: true }) panelRef!: ElementRef<HTMLElement>;

  readonly year = new Date().getFullYear();
  readonly gmailCompose =
    'https://mail.google.com/mail/?view=cm&fs=1&to=fareumair7@gmail.com';

  private observer?: IntersectionObserver;
  private media?: gsap.MatchMedia;

  constructor(
    private readonly zone: NgZone,
    private readonly smoothScroll: SmoothScrollService,
  ) {}

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      const section = this.sectionRef.nativeElement;
      this.observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (!entry?.isIntersecting) return;
          section.classList.add('is-in');
          this.observer?.disconnect();
          this.observer = undefined;
        },
        { threshold: 0.15 },
      );
      this.observer.observe(section);

      this.initBleed(section);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.media?.revert();
  }

  /**
   * Scroll-linked full-bleed expansion.
   *
   * `--contact-bleed` runs 0 → 1 as the section travels from just entering the
   * viewport to filling it. CSS turns that number into negative side margins
   * (cancelling the stage gutter) and a shrinking corner radius, so the dark
   * panel starts as the inset rounded card seen above and ends edge-to-edge.
   */
  private initBleed(section: HTMLElement): void {
    const panel = this.panelRef.nativeElement;
    // The variable drives both the panel (padding, negative margins, radius)
    // and its parent stage (top gap). Set it on the stage so the panel
    // inherits it; setting it on the panel alone leaves the stage stuck at 0.
    const stage = panel.parentElement ?? panel;

    this.media = gsap.matchMedia();
    this.media.add('(prefers-reduced-motion: no-preference)', () => {
      const state = { bleed: 0 };
      const context = gsap.context(() => {
        gsap.to(state, {
          bleed: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            // Finish when the section bottom meets the viewport bottom so a
            // content-height mobile footer still ends fully bled.
            end: 'bottom bottom',
            scrub: 0.6,
            invalidateOnRefresh: true,
            // Refresh last, after the pinned About section above has inserted
            // its spacer, so the start/end offsets are measured correctly.
            refreshPriority: -1,
          },
          onUpdate: () => {
            stage.style.setProperty('--contact-bleed', state.bleed.toFixed(4));
          },
        });
      }, section);

      return () => {
        context.revert();
        stage.style.removeProperty('--contact-bleed');
      };
    });
  }

  backToTop(): void {
    this.smoothScroll.scrollTo(0, { duration: 1.4 });
  }

}
