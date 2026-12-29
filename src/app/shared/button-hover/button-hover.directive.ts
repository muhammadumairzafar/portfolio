/* From Uiverse.io by shah1345 - https://uiverse.io/shah1345/spicy-liger-32
   MIT License, Copyright (c) shah1345 (Shah Newaz) */
import { Directive, HostListener } from '@angular/core';

/**
 * Applies the shared hover animation class (`btn-fx`, adapted from the
 * Uiverse "spicy-liger-32" button) and keeps its hover / focus state in
 * sync for pointer and keyboard users. The effect lives in `src/styles.css`;
 * each button keeps its own resting look in its component styles.
 */
@Directive({
  selector: '[appButtonHover]',
  host: {
    class: 'btn-fx',
    '[class.is-fx-active]': 'active',
  },
})
export class ButtonHoverDirective {
  protected active = false;
  private hovered = false;
  private focusVisible = false;

  @HostListener('pointerenter', ['$event'])
  onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    this.hovered = true;
    this.active = true;
  }

  @HostListener('pointerleave', ['$event'])
  onPointerLeave(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    this.hovered = false;
    if (!this.focusVisible) this.active = false;
  }

  @HostListener('focusin', ['$event'])
  onFocusIn(event: FocusEvent): void {
    const host = event.currentTarget as HTMLElement;
    if (!host.matches(':focus-visible')) return;
    this.focusVisible = true;
    this.active = true;
  }

  @HostListener('focusout')
  onFocusOut(): void {
    this.focusVisible = false;
    if (!this.hovered) this.active = false;
  }
}
