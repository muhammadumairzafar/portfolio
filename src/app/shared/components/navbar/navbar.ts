import { Component } from '@angular/core';
import { SmoothScrollService } from '../../../core/services/smooth-scroll.service';

@Component({
  selector: 'app-navbar',
  template: `
    <header class="navbar">
      <a class="navbar__logo" href="/">© Umair Zafar</a>
      <nav class="navbar__nav">
        <a href="#about" (click)="scrollTo($event, 'about')">About</a>
        <a href="#work" (click)="scrollTo($event, 'work')">Work</a>
        <a href="#contact" (click)="scrollTo($event, 'contact')">Contact</a>
      </nav>
    </header>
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
      justify-content: space-between;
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
      font-size: 0.875rem;
      font-weight: 400;
      letter-spacing: -0.01em;
      color: #fff;
      opacity: 0.85;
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
  `],
})
export class NavbarComponent {
  constructor(private readonly smoothScroll: SmoothScrollService) {}

  scrollTo(event: MouseEvent, id: string): void {
    // Let modified clicks (new tab etc.) follow the plain hash link.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }

    const section = document.getElementById(id);
    if (!section) return;

    event.preventDefault();

    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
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
      const scrollRange = section.offsetHeight - window.innerHeight;
      const progress = Number.isFinite(parseFloat(raw)) ? Math.min(1, Math.max(0, parseFloat(raw))) : 0;
      if (scrollRange > 0) {
        return top + Math.max(0, scrollRange * progress - 1);
      }
    }
    return top;
  }
}
