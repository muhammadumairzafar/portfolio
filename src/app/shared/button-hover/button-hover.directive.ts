/* From Uiverse.io by shah1345 - https://uiverse.io/shah1345/spicy-liger-32
   MIT License, Copyright (c) shah1345 (Shah Newaz) */
import { Directive, HostListener, OnDestroy, signal } from '@angular/core';

/**
 * Applies the shared hover animation class (`btn-fx`, adapted from the
 * Uiverse "spicy-liger-32" button) and keeps its hover / focus state in
 * sync for pointer and keyboard users. When the pointer leaves, the fill
 * continues upward out of the button before resetting below it for the
 * next hover. The effect lives in `src/styles.css`; each button keeps its
 * own resting look in its component styles.
 */
@Directive({
  selector: '[appButtonHover]',
  host: {
    class: 'btn-fx',
    '[class.is-fx-active]': 'active()',
    '[class.is-fx-leaving]': 'leaving()',
    '[class.is-fx-resetting]': 'resetting()',
  },
})
export class ButtonHoverDirective implements OnDestroy {
  protected readonly active = signal(false);
  protected readonly leaving = signal(false);
  protected readonly resetting = signal(false);
  private hovered = false;
  private focusVisible = false;
  private timers: number[] = [];

  @HostListener('pointerenter', ['$event'])
  onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    this.hovered = true;
    this.sync();
  }

  @HostListener('pointerleave', ['$event'])
  onPointerLeave(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    this.hovered = false;
    this.sync();
  }

  @HostListener('focusin', ['$event'])
  onFocusIn(event: FocusEvent): void {
    const host = event.currentTarget as HTMLElement;
    if (!host.matches(':focus-visible')) return;
    this.focusVisible = true;
    this.sync();
  }

  @HostListener('focusout')
  onFocusOut(): void {
    this.focusVisible = false;
    this.sync();
  }

  ngOnDestroy(): void {
    this.clearTimers();
  }

  private sync(): void {
    if (this.hovered || this.focusVisible) {
      this.activate();
    } else {
      this.deactivate();
    }
  }

  private activate(): void {
    this.clearTimers();
    if (this.leaving() || this.resetting()) {
      // Snap the exiting fill back below the button, then let it rise again.
      this.leaving.set(false);
      this.active.set(false);
      this.resetting.set(true);
      this.timers.push(
        window.setTimeout(() => {
          this.resetting.set(false);
          if (this.hovered || this.focusVisible) this.active.set(true);
        }, 20),
      );
      return;
    }
    this.active.set(true);
  }

  private deactivate(): void {
    this.clearTimers();
    if (!this.active() && !this.leaving()) {
      this.resetting.set(false);
      return;
    }
    this.active.set(false);
    this.resetting.set(false);
    this.leaving.set(true);

    // Wait for the 0.5s transition (+ 0.1s delay) to carry the fill out the
    // top, then disable transitions briefly so it can snap back below.
    this.timers.push(
      window.setTimeout(() => {
        this.leaving.set(false);
        this.resetting.set(true);
        this.timers.push(
          window.setTimeout(() => {
            this.resetting.set(false);
            this.timers = [];
          }, 40),
        );
      }, 640),
    );
  }

  private clearTimers(): void {
    for (const timer of this.timers) window.clearTimeout(timer);
    this.timers = [];
  }
}
