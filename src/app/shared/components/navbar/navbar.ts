import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { SmoothScrollService } from '../../../core/services/smooth-scroll.service';
import { stableViewportHeight } from '../../../core/utils/viewport-height';

interface MobileNavLink {
  id: string;
  label: string;
}

interface MobileSocialLink {
  label: string;
  href: string;
  external: boolean;
}

@Component({
  selector: 'app-navbar',
  template: `
    <!-- Logo lives in the document flow at the top of the hero so it scrolls
         away with the hero instead of following every section. -->
    <a class="navbar__logo" href="/">© Umair Zafar</a>

    <header class="navbar">
      <nav class="navbar__nav" aria-label="Primary">
        <a href="#about" (click)="scrollTo($event, 'about')">About</a>
        <a href="#work" (click)="scrollTo($event, 'work')">Work</a>
        <a href="#contact" (click)="scrollTo($event, 'contact')">Contact</a>
      </nav>
    </header>

    <!-- Mobile menu trigger: fixed round hamburger whose bars morph into an X
         while the menu is open. Kept outside the blended .navbar header. -->
    <button
      #menuToggle
      type="button"
      class="menu-toggle"
      [class.is-open]="menuOpen()"
      [attr.aria-expanded]="menuOpen()"
      [attr.aria-label]="menuOpen() ? 'Close menu' : 'Open menu'"
      aria-controls="mobile-menu"
      (click)="toggleMenu()"
    >
      <span class="menu-toggle__bars" aria-hidden="true"></span>
    </button>

    <!-- Full-screen slide-in navigation (mobile only). -->
    <div
      class="mobile-menu"
      id="mobile-menu"
      [class.is-open]="menuOpen()"
      [attr.aria-hidden]="menuOpen() ? null : 'true'"
      [attr.inert]="menuOpen() ? null : ''"
    >
      <div class="mobile-menu__curve" aria-hidden="true"></div>

      <nav class="mobile-menu__inner" aria-label="Mobile">
        <div class="mobile-menu__top">
          <span class="mobile-menu__label">Navigation</span>
          <div class="mobile-menu__stripe" aria-hidden="true"></div>

          <ul class="mobile-menu__links">
            @for (link of links; track link.id; let i = $index) {
              <li class="mobile-menu__item" [style.--i]="i">
                <a
                  [href]="link.id === 'home' ? '#' : '#' + link.id"
                  (click)="onMobileLinkClick($event, link.id)"
                >
                  <span>{{ link.label }}</span>
                  <span class="mobile-menu__dot" aria-hidden="true"></span>
                </a>
              </li>
            }
          </ul>
        </div>

        <div class="mobile-menu__bottom">
          <div class="mobile-menu__stripe" aria-hidden="true"></div>

          <div class="mobile-menu__socials-block">
            <span class="mobile-menu__label">Socials</span>
            <ul class="mobile-menu__socials">
              @for (social of socials; track social.href) {
                <li>
                  <a
                    [href]="social.href"
                    [attr.target]="social.external ? '_blank' : null"
                    [attr.rel]="social.external ? 'noopener noreferrer' : null"
                  >
                    <span>{{ social.label }}</span>
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.3"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M2.5 9.5L9.5 2.5M4 2.5h5.5V8" />
                    </svg>
                  </a>
                </li>
              }
            </ul>
          </div>

          <p class="mobile-menu__foot">© {{ year }} Muhammad Umair Zafar</p>
        </div>
      </nav>
    </div>
  `,
  styles: [`
    .navbar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 100;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding: 1.5rem 2rem;
      /* White text + difference blend: stays readable over the light page,
         dark cards and the dark footer by inverting what is underneath. */
      color: #fff;
      mix-blend-mode: difference;
      pointer-events: none;
    }

    .navbar__logo,
    .navbar__nav a {
      pointer-events: auto;
    }

    .navbar__logo {
      position: absolute;
      top: 1.5rem;
      left: 2rem;
      z-index: 100;
      pointer-events: auto;
      font-size: 0.875rem;
      font-weight: 400;
      letter-spacing: -0.01em;
      color: #fff;
      opacity: 0.85;
      mix-blend-mode: difference;
      transition: opacity 0.2s;
    }

    .navbar__logo:hover {
      opacity: 1;
    }

    .navbar__nav {
      display: flex;
      align-items: center;
      gap: 2rem;
    }

    .navbar__nav a {
      font-size: 0.875rem;
      font-weight: 400;
      color: #fff;
      opacity: 0.85;
      transition: opacity 0.2s;
    }

    .navbar__nav a:hover {
      opacity: 1;
    }

    /* ── Mobile menu trigger ───────────────────────────────────────────── */

    .menu-toggle {
      position: fixed;
      top: 0.85rem;
      right: 1.2rem;
      z-index: 130;
      display: none;
      width: 2.5rem;
      height: 2.5rem;
      padding: 0;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 50%;
      background: #000000;
      color: #ecece5;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      transition:
        background-color 0.35s ease,
        border-color 0.35s ease,
        color 0.35s ease,
        transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    .menu-toggle:active {
      transform: scale(0.94);
    }

    .menu-toggle:focus-visible {
      outline: 2px solid #0f0f0f;
      outline-offset: 3px;
    }

    .menu-toggle.is-open {
      background: #ecece5;
      border-color: #ecece5;
      color: #0f0f0f;
    }

    .menu-toggle.is-open:focus-visible {
      outline-color: #ecece5;
    }

    .menu-toggle__bars {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 0.875rem;
      height: 0.4rem;
      transform: translate(-50%, -50%);
    }

    .menu-toggle__bars::before,
    .menu-toggle__bars::after {
      content: '';
      position: absolute;
      left: 50%;
      top: 0;
      width: 100%;
      height: 1.5px;
      border-radius: 999px;
      background: currentColor;
      transform: translate(-50%, -50%);
      transition:
        top 0.35s cubic-bezier(0.7, 0, 0.2, 1),
        transform 0.35s cubic-bezier(0.7, 0, 0.2, 1);
    }

    .menu-toggle__bars::after {
      top: 100%;
    }

    .menu-toggle.is-open .menu-toggle__bars::before {
      top: 50%;
      transform: translate(-50%, -50%) rotate(45deg);
    }

    .menu-toggle.is-open .menu-toggle__bars::after {
      top: 50%;
      transform: translate(-50%, -50%) rotate(-45deg);
    }

    /* ── Full-screen slide-in menu ─────────────────────────────────────── */

    .mobile-menu {
      --menu-bg: #000000;
      --menu-fg: #ecece5;
      position: fixed;
      inset: 0;
      z-index: 120;
      display: none;
      color: var(--menu-fg);
      background: var(--menu-bg);
      visibility: hidden;
      pointer-events: none;
      /* 32vw clears the rounded leading edge as well as the panel itself. */
      transform: translateX(calc(100% + 32vw));
      transition:
        transform 0.8s cubic-bezier(0.7, 0, 0.2, 1),
        visibility 0s linear 0.8s;
      will-change: transform;
    }

    .mobile-menu.is-open {
      visibility: visible;
      pointer-events: auto;
      transform: translateX(0);
      transition:
        transform 0.8s cubic-bezier(0.7, 0, 0.2, 1),
        visibility 0s linear 0s;
    }

    /* Convex rounded edge that trails the panel in and flattens as it lands
       (same construction as the reference's .fixed-nav-rounded-div). */
    .mobile-menu__curve {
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

    .mobile-menu__curve::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 0;
      width: 775%;
      height: 150%;
      border-radius: 50%;
      background: var(--menu-bg);
      transform: translate(-6.5%, -50%);
    }

    .mobile-menu.is-open .mobile-menu__curve {
      width: 0;
    }

    .mobile-menu__inner {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 2rem;
      height: 100%;
      padding: calc(6.25rem + env(safe-area-inset-top))
        1.5rem
        calc(1.75rem + env(safe-area-inset-bottom));
      overflow-y: auto;
      overscroll-behavior: contain;
      scrollbar-width: none;
      transform: translateX(12vw);
      transition: transform 0.65s cubic-bezier(0.7, 0, 0.2, 1);
    }

    .mobile-menu__inner::-webkit-scrollbar {
      display: none;
    }

    .mobile-menu.is-open .mobile-menu__inner {
      transform: translateX(0);
      transition-delay: 0.08s;
    }

    .mobile-menu__top {
      display: flex;
      flex-direction: column;
    }

    .mobile-menu__label {
      font-size: 0.7rem;
      font-weight: 500;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: rgba(236, 236, 229, 0.48);
    }

    .mobile-menu__stripe {
      width: 100%;
      height: 1px;
      background: rgba(236, 236, 229, 0.16);
      transform: scaleX(0);
      transform-origin: left center;
      transition: transform 0.45s cubic-bezier(0.7, 0, 0.2, 1);
    }

    .mobile-menu.is-open .mobile-menu__stripe {
      transform: scaleX(1);
      transition: transform 0.75s cubic-bezier(0.7, 0, 0.2, 1) 0.15s;
    }

    .mobile-menu__top > .mobile-menu__stripe {
      margin-top: 1.1rem;
    }

    .mobile-menu__links {
      list-style: none;
      margin: 0;
      padding: 0.5rem 0 0;
      display: flex;
      flex-direction: column;
    }

    .mobile-menu__item {
      border-bottom: 1px solid rgba(236, 236, 229, 0.14);
      opacity: 0;
      transform: translateX(2.75rem);
      transition:
        opacity 0.3s ease,
        transform 0.4s cubic-bezier(0.7, 0, 0.2, 1);
    }

    .mobile-menu__item:first-child {
      border-top: 1px solid rgba(236, 236, 229, 0.14);
    }

    .mobile-menu.is-open .mobile-menu__item {
      opacity: 1;
      transform: translateX(0);
      transition:
        opacity 0.5s ease,
        transform 0.75s cubic-bezier(0.7, 0, 0.2, 1);
      transition-delay: calc(0.14s + var(--i, 0) * 0.05s);
    }

    .mobile-menu__item a {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.62rem 0 0.68rem;
      color: var(--menu-fg);
      font-size: clamp(2.35rem, 10.5vw, 3.25rem);
      font-weight: 500;
      line-height: 1.05;
      letter-spacing: -0.045em;
      -webkit-tap-highlight-color: transparent;
      transition:
        color 0.25s ease,
        padding-left 0.4s cubic-bezier(0.34, 1.2, 0.64, 1);
    }

    .mobile-menu__item a:hover,
    .mobile-menu__item a:active {
      padding-left: 0.4rem;
      color: #ffffff;
    }

    .mobile-menu__item a:focus-visible {
      outline: 2px solid rgba(236, 236, 229, 0.6);
      outline-offset: -2px;
      border-radius: 4px;
      padding-left: 0.4rem;
      color: #ffffff;
    }

    .mobile-menu__dot {
      flex: none;
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 50%;
      background: var(--menu-fg);
      opacity: 0;
      transform: scale(0.4);
      transition:
        opacity 0.25s ease,
        transform 0.3s ease;
    }

    .mobile-menu__item a:hover .mobile-menu__dot,
    .mobile-menu__item a:active .mobile-menu__dot,
    .mobile-menu__item a:focus-visible .mobile-menu__dot {
      opacity: 1;
      transform: scale(1);
    }

    .mobile-menu__bottom {
      display: flex;
      flex-direction: column;
    }

    .mobile-menu__bottom > .mobile-menu__stripe {
      margin-bottom: 1.35rem;
    }

    .mobile-menu__socials-block {
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }

    .mobile-menu__socials {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-wrap: wrap;
      column-gap: 1.5rem;
      row-gap: 0.55rem;
    }

    .mobile-menu__socials a {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.1rem 0;
      font-size: 1rem;
      letter-spacing: -0.01em;
      color: rgba(236, 236, 229, 0.78);
      border-bottom: 1px solid transparent;
      -webkit-tap-highlight-color: transparent;
      transition:
        color 0.25s ease,
        border-color 0.25s ease;
    }

    .mobile-menu__socials a:hover,
    .mobile-menu__socials a:focus-visible {
      color: #ffffff;
      border-color: rgba(236, 236, 229, 0.45);
      outline: none;
    }

    .mobile-menu__socials svg {
      transition: transform 0.25s ease;
    }

    .mobile-menu__socials a:hover svg,
    .mobile-menu__socials a:focus-visible svg {
      transform: translate(2px, -2px);
    }

    .mobile-menu__foot {
      margin-top: 1.6rem;
      font-size: 0.72rem;
      letter-spacing: 0.02em;
      color: rgba(236, 236, 229, 0.36);
    }

    @media (max-width: 768px) {
      .navbar {
        padding: 1.5rem;
      }

      .navbar__logo {
        top: 1.5rem;
        left: 1.5rem;
      }

      .navbar__nav {
        display: none;
      }

      .menu-toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .mobile-menu {
        display: block;
      }
    }

    /* Short phones / landscape: tighten the layout so all four links and the
       socials block still fit in one screen without scrolling the panel. */
    @media (max-width: 768px) and (max-height: 640px) {
      .mobile-menu__inner {
        gap: 1rem;
        padding-top: calc(4.75rem + env(safe-area-inset-top));
      }

      .mobile-menu__item a {
        padding: 0.45rem 0 0.5rem;
        font-size: clamp(1.85rem, calc(var(--vhu) * 8.5), 2.75rem);
      }

      .mobile-menu__bottom > .mobile-menu__stripe {
        margin-bottom: 1rem;
      }

      .mobile-menu__foot {
        margin-top: 1rem;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .mobile-menu,
      .mobile-menu.is-open,
      .mobile-menu__inner,
      .mobile-menu__curve,
      .mobile-menu__item,
      .mobile-menu.is-open .mobile-menu__item,
      .mobile-menu__stripe,
      .mobile-menu.is-open .mobile-menu__stripe,
      .menu-toggle,
      .menu-toggle__bars::before,
      .menu-toggle__bars::after {
        transition-duration: 0.01ms !important;
        transition-delay: 0ms !important;
      }
    }
  `],
})
export class NavbarComponent {
  private readonly smoothScroll = inject(SmoothScrollService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toggleButton = viewChild<ElementRef<HTMLButtonElement>>('menuToggle');

  protected readonly menuOpen = signal(false);
  protected readonly year = new Date().getFullYear();
  protected readonly links: readonly MobileNavLink[] = [
    { id: 'home', label: 'Home' },
    { id: 'work', label: 'Work' },
    { id: 'about', label: 'About' },
    { id: 'contact', label: 'Contact' },
  ];
  protected readonly socials: readonly MobileSocialLink[] = [
    { label: 'GitHub', href: 'https://github.com/muhammadumairzafar', external: true },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/umair-zafar-bab325438/', external: true },
    { label: 'Email', href: 'mailto:fareumair7@gmail.com', external: false },
  ];

  private pageLocked = false;

  constructor() {
    this.destroyRef.onDestroy(() => this.releasePage());
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.menuOpen()) this.closeMenu();
  }

  @HostListener('window:resize')
  protected onResize(): void {
    // Leaving the mobile breakpoint dismisses the overlay and frees scroll.
    if (this.menuOpen() && window.innerWidth > 768) {
      this.closeMenu();
    }
  }

  protected toggleMenu(): void {
    if (this.menuOpen()) {
      this.closeMenu();
    } else {
      this.openMenu();
    }
  }

  private openMenu(): void {
    this.menuOpen.set(true);
    this.lockPage();
    this.setBackgroundInert(true);
  }

  protected closeMenu(): void {
    if (!this.menuOpen()) return;

    // If focus was on a menu link, park it back on the toggle before the
    // panel becomes inert so keyboard users do not lose their place.
    const active = document.activeElement;
    const focusWasInMenu = active instanceof HTMLElement && !!active.closest('.mobile-menu');

    this.menuOpen.set(false);
    this.releasePage();
    this.setBackgroundInert(false);

    if (focusWasInMenu) {
      this.toggleButton()?.nativeElement.focus({ preventScroll: true });
    }
  }

  protected onMobileLinkClick(event: MouseEvent, id: string): void {
    // Let modified clicks (new tab etc.) follow the plain hash link.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      this.closeMenu();
      return;
    }
    this.closeMenu();
    this.scrollTo(event, id);
  }

  protected scrollTo(event: MouseEvent, id: string): void {
    // Let modified clicks (new tab etc.) follow the plain hash link.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }

    if (id === 'home') {
      event.preventDefault();
      const duration = Math.min(6, Math.max(2, 1.6 + Math.abs(this.smoothScroll.scrollTop) / 1500));
      this.smoothScroll.scrollTo(0, { duration });
      history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      return;
    }

    const section = document.getElementById(id);
    if (!section) return;

    event.preventDefault();

    const maxScroll = document.documentElement.scrollHeight - stableViewportHeight();
    // Contact is the last section: land at the very bottom of the page so the
    // dark footer fills the whole screen with no light strip above it.
    const target = id === 'contact'
      ? maxScroll
      : Math.min(this.sectionTarget(id, section), maxScroll);
    const distance = Math.abs(target - this.smoothScroll.scrollTop);
    const duration = Math.min(6, Math.max(2, 1.6 + distance / 1500));

    this.smoothScroll.scrollTo(target, { duration });
    history.replaceState(null, '', `#${id}`);
  }

  /** Freeze Lenis and native scroll behind the open overlay. */
  private lockPage(): void {
    if (this.pageLocked) return;
    this.pageLocked = true;
    this.smoothScroll.stop();
    document.documentElement.classList.add('menu-open');
  }

  /** Release the page once the overlay has been dismissed or destroyed. */
  private releasePage(): void {
    if (!this.pageLocked) return;
    this.pageLocked = false;
    this.smoothScroll.start();
    document.documentElement.classList.remove('menu-open');
  }

  /** Keep keyboard focus inside the toggle + menu while it is open. */
  private setBackgroundInert(inert: boolean): void {
    const targets = [
      document.querySelector('main'),
      document.querySelector('.navbar'),
      document.querySelector('.navbar__logo'),
    ];
    for (const target of targets) {
      if (!target) continue;
      if (inert) {
        target.setAttribute('inert', '');
      } else {
        target.removeAttribute('inert');
      }
    }
  }

  /**
   * Document position to scroll to for a section.
   *
   * GSAP pins wrap their target in a `.pin-spacer`. While pinned, the section
   * itself reports `top: 0`, so measure the spacer instead. The pinned About
   * section tells us (via `data-nav-progress`) which point of its scrub is
   * the right resting frame: desktop's settled spread, and on mobile the
   * first filled frame of the conveyor rather than its bottom end.
   */
  private sectionTarget(id: string, section: HTMLElement): number {
    const parent = section.parentElement;
    if (parent?.classList.contains('pin-spacer')) {
      const top = parent.getBoundingClientRect().top + window.scrollY;
      const pinDistance = parent.offsetHeight - section.offsetHeight;
      if (pinDistance > 0) {
        const raw = parseFloat(section.dataset['navProgress'] ?? (id === 'about' ? '1' : '0'));
        const progress = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
        return top + Math.max(0, pinDistance * progress - 1);
      }
      return top;
    }
    const top = section.getBoundingClientRect().top + window.scrollY;
    const raw = section.dataset['navProgress'];
    if (raw !== undefined) {
      const scrollRange = section.offsetHeight - stableViewportHeight();
      const progress = Number.isFinite(parseFloat(raw)) ? Math.min(1, Math.max(0, parseFloat(raw))) : 0;
      if (scrollRange > 0) {
        return top + Math.max(0, scrollRange * progress - 1);
      }
    }
    return top;
  }
}
