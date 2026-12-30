import { Component, DestroyRef, NgZone, OnInit, inject } from '@angular/core';

/**
 * Small circular dot cursor inspired by the Framer marketplace site.
 *
 * A 14px circle follows the pointer and inverts/hardens the pixels behind it
 * (via CSS `backdrop-filter: invert(1) contrast(3)`), so it reads as a pure
 * black dot on light surfaces, white on dark surfaces, and flips across edges
 * (text, the Venom pill, etc.).
 *
 * Only enabled for fine, hovering pointers (mouse/trackpad); touch devices
 * and browsers without matchMedia support keep the native behaviour. The OS
 * cursor is hidden with `html.site-cursor-active` only while the dot is
 * actually visible, and restored as soon as the pointer leaves the window.
 */
@Component({
  selector: 'app-dot-cursor',
  template: '',
  styles: ':host { display: none; }',
})
export class DotCursorComponent implements OnInit {
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    let teardown: (() => void) | null = null;

    const sync = (): void => {
      if (finePointer.matches) {
        if (!teardown) teardown = this.mount();
      } else if (teardown) {
        teardown();
        teardown = null;
      }
    };

    this.zone.runOutsideAngular(() => {
      sync();
      finePointer.addEventListener?.('change', sync);
      this.destroyRef.onDestroy(() => {
        finePointer.removeEventListener?.('change', sync);
        teardown?.();
        teardown = null;
      });
    });
  }

  private mount(): () => void {
    const SIZE = 14;
    const HALF = SIZE / 2;
    const root = document.documentElement;

    const dot = document.createElement('div');
    dot.className = 'site-cursor';
    dot.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dot);

    let visible = false;
    let lastX = -100;
    let lastY = -100;

    const place = (x: number, y: number): void => {
      lastX = x;
      lastY = y;
      dot.style.transform = `translate3d(${x - HALF}px, ${y - HALF}px, 0)`;
    };

    const show = (): void => {
      if (visible) return;
      visible = true;
      place(lastX, lastY);
      dot.classList.add('is-visible');
      root.classList.add('site-cursor-active');
    };

    const hide = (): void => {
      if (!visible) return;
      visible = false;
      dot.classList.remove('is-visible');
      root.classList.remove('site-cursor-active');
    };

    const onPointerMove = (e: PointerEvent): void => {
      if (e.pointerType === 'touch') {
        hide();
        return;
      }
      place(e.clientX, e.clientY);
      show();
    };

    const onPointerDown = (e: PointerEvent): void => {
      if (e.pointerType === 'touch') hide();
    };

    const onPointerLeave = (): void => hide();
    const onMouseOut = (e: MouseEvent): void => {
      if (!e.relatedTarget) hide();
    };
    const onBlur = (): void => hide();
    const onVisibility = (): void => {
      if (document.hidden) hide();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('mouseout', onMouseOut);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('mouseout', onMouseOut);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      dot.remove();
      root.classList.remove('site-cursor-active');
    };
  }
}
