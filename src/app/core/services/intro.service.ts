import { Injectable, signal } from '@angular/core';

/**
 * Tiny handshake between the initial loading overlay and the hero.
 *
 * The hero entrance and the Three.js scene wait for `revealStarted` so nothing
 * WebGL runs while the greeting screen is still covering the page.
 */
@Injectable({ providedIn: 'root' })
export class IntroService {
  private readonly _revealStarted = signal(false);

  readonly revealStarted = this._revealStarted.asReadonly();

  startReveal(): void {
    this._revealStarted.set(true);
  }
}
