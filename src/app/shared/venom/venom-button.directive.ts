import { Directive, ElementRef, Input, NgZone, OnDestroy, OnInit, inject } from '@angular/core';
import { createVenom, VenomHandle, VenomOptions } from './venom-engine';

/**
 * Applies the Framer "Venom" liquid-metal button to a real `<a>` or `<button>`.
 *
 * The host element keeps its layout, semantics, links, click handlers and
 * native cursor; only its painted look is replaced while the WebGL pill is
 * active (class `is-venom-ready`). A transparent stage is mounted as an
 * absolutely positioned child, inflated around the host so tendrils can
 * reach toward the cursor; the engine draws a pill that matches the host's
 * box. The engine's built-in 3D hand cursor stays disabled: the shared
 * `app-dot-cursor` component draws the site's circular cursor instead, and
 * the browser cursor remains as a fallback when the dot is inactive.
 *
 * Progressive enhancement: without WebGL2, or when the visitor prefers
 * reduced motion, the stage is never mounted and the host keeps its normal
 * CSS styling.
 *
 * Usage:
 *   <a class="my-pill" appVenomButton href="...">Get in touch</a>
 *   <button class="my-pill" [appVenomButton]="'Custom label'">...</button>
 */
@Directive({
  selector: '[appVenomButton]',
  host: { class: 'venom-host' },
})
export class VenomButtonDirective implements OnInit, OnDestroy {
  /** Optional label override. Defaults to the host's trimmed text content. */
  @Input('appVenomButton')
  set appVenomButton(value: string | null | undefined) {
    const next = value != null && String(value).trim() ? String(value).trim() : null;
    if (next === this.labelOverride) return;
    this.labelOverride = next;
    this.syncOptions();
  }

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);

  private labelOverride: string | null = null;
  private engine: VenomHandle | null = null;
  private entry: StageEntry | null = null;
  private stage: HTMLSpanElement | null = null;
  private prevInlinePosition: string | null = null;
  private optsKey = '';
  private retries = 0;
  private disabled = false;
  private destroyed = false;

  private resizeObserver: ResizeObserver | null = null;
  private mutationObserver: MutationObserver | null = null;
  private motionQuery: MediaQueryList | null = null;
  private finePointerQuery: MediaQueryList | null = null;
  private visibilityObserver: IntersectionObserver | null = null;

  ngOnInit(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Venom is a cursor-driven WebGL effect: keep the lightweight CSS button
    // on phones/tablets and other touch-first devices.
    this.finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    this.motionQuery.addEventListener('change', this.onEligibilityChange);
    this.finePointerQuery.addEventListener('change', this.onEligibilityChange);

    this.zone.runOutsideAngular(() => {
      this.resizeObserver = new ResizeObserver(() => this.syncOptions());
      this.resizeObserver.observe(this.host);

      this.mutationObserver = new MutationObserver(() => this.syncOptions());
      this.mutationObserver.observe(this.host, {
        childList: true,
        characterData: true,
        subtree: true,
      });

      if (this.canRunVenom()) this.observeVisibility();
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.motionQuery?.removeEventListener('change', this.onEligibilityChange);
    this.finePointerQuery?.removeEventListener('change', this.onEligibilityChange);
    this.visibilityObserver?.disconnect();
    this.visibilityObserver = null;
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
    this.resizeObserver = null;
    this.mutationObserver = null;
    this.unmount();
    this.host.classList.remove('venom-host', 'is-venom-ready');
  }

  private canRunVenom(): boolean {
    return !this.motionQuery?.matches && !!this.finePointerQuery?.matches;
  }

  private readonly onEligibilityChange = (): void => {
    if (this.destroyed) return;
    if (!this.canRunVenom()) {
      this.disconnectVisibilityObserver();
      this.unmount();
    } else if (!this.disabled && !this.engine) {
      this.observeVisibility();
    }
  };

  /** Delay the WebGL engine until the button is about to enter the viewport. */
  private observeVisibility(): void {
    if (this.visibilityObserver || this.destroyed || !this.canRunVenom()) return;

    this.visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry?.isIntersecting) return;
        this.disconnectVisibilityObserver();
        if (!this.canRunVenom() || this.disabled || this.engine) return;
        this.zone.runOutsideAngular(() => this.mount());
      },
      { rootMargin: '200px 0px' },
    );
    this.visibilityObserver.observe(this.host);
  }

  private disconnectVisibilityObserver(): void {
    this.visibilityObserver?.disconnect();
    this.visibilityObserver = null;
  }

  private mount(): void {
    if (this.destroyed || this.engine || this.disabled || !this.canRunVenom()) return;
    const host = this.host;

    const stage = document.createElement('span');
    stage.className = 'venom-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.style.inset = `-${STAGE_PADDING}px`;

    const canvas = document.createElement('canvas');
    canvas.style.cssText =
      'position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none';
    stage.appendChild(canvas);

    // The injected stage needs the host to be a positioning context.
    this.prevInlinePosition = host.style.position;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(stage);

    const entry: StageEntry = { host, stage };
    this.entry = entry;
    registeredStages.add(entry);
    this.stage = stage;

    const options = this.readOptions();
    const engine = createVenom(stage, canvas, host, options, {
      isOwner: (x, y) => ownerOfPointer(x, y) === entry,
      onFail: () => {
        this.disabled = true;
        this.unmount();
      },
      onLost: () => this.handleContextLost(),
    });

    if (!engine) {
      // No WebGL2 (or shader setup failed): restore the regular CSS button.
      this.disabled = true;
      this.unmount();
      return;
    }

    this.engine = engine;
    this.optsKey = optionsKey(options);
    host.classList.add('is-venom-ready');
  }

  private unmount(): void {
    if (this.engine) {
      try {
        this.engine.destroy();
      } catch {
        /* already torn down */
      }
      this.engine = null;
    }
    if (this.entry) {
      registeredStages.delete(this.entry);
      this.entry = null;
    }
    if (this.stage) {
      this.stage.remove();
      this.stage = null;
    }
    this.host.classList.remove('is-venom-ready');
    this.restoreHostPosition();
  }

  private handleContextLost(): void {
    // The engine has already torn itself down.
    this.engine = null;
    if (this.entry) {
      registeredStages.delete(this.entry);
      this.entry = null;
    }
    if (this.stage) {
      this.stage.remove();
      this.stage = null;
    }
    this.host.classList.remove('is-venom-ready');
    this.restoreHostPosition();
    if (this.destroyed || this.disabled) return;
    if (this.retries++ >= MAX_RETRIES) {
      this.disabled = true;
      return;
    }
    const delay = 80 * this.retries;
    window.setTimeout(() => {
      if (this.destroyed || this.disabled || this.engine) return;
      if (!this.canRunVenom()) return;
      this.zone.runOutsideAngular(() => this.mount());
    }, delay);
  }

  private restoreHostPosition(): void {
    if (this.prevInlinePosition !== null) {
      this.host.style.position = this.prevInlinePosition;
      this.prevInlinePosition = null;
    }
  }

  private syncOptions(): void {
    if (this.destroyed || !this.engine) return;
    const options = this.readOptions();
    const key = optionsKey(options);
    if (key === this.optsKey) return;
    this.optsKey = key;
    this.engine.update(options);
  }

  private readOptions(): VenomOptions {
    const cs = getComputedStyle(this.host);
    const rawText =
      this.labelOverride ?? (this.host.textContent ?? '').replace(/\s+/g, ' ').trim();
    const fontSize = parseFloat(cs.fontSize);
    const labelSize = Math.min(96, Math.max(8, Number.isFinite(fontSize) ? fontSize : 16));
    return {
      text: rawText || 'Button',
      fontCss: `${cs.fontStyle || 'normal'} ${cs.fontWeight || '500'} {px} ${cs.fontFamily}`,
      labelSize,
      customCursor: false,
      quality: 'balanced',
    };
  }
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ shared stage registry â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Every mounted venom button inflates a transparent stage around its host.
// Stages can overlap (stacked or neighbouring buttons), so each engine asks
// `isOwner` on pointer events: the button whose host is nearest to the pointer
// wins, keeping a single 3D cursor and a single set of tendrils alive.

interface StageEntry {
  host: HTMLElement;
  stage: HTMLElement;
}

// Room around the host for tendrils, the cursor coil, and the soft ground
// shadow; must stay well beyond physics.reach (120) so the canvas never
// clips the effect near its outer edge.
const STAGE_PADDING = 200;
const MAX_RETRIES = 3;

const registeredStages = new Set<StageEntry>();

function ownerOfPointer(clientX: number, clientY: number): StageEntry | null {
  let best: StageEntry | null = null;
  let bestDistance = Infinity;
  let bestArea = Infinity;
  for (const entry of registeredStages) {
    if (!entry.stage.isConnected) continue;
    const stageRect = entry.stage.getBoundingClientRect();
    if (
      clientX < stageRect.left ||
      clientX > stageRect.right ||
      clientY < stageRect.top ||
      clientY > stageRect.bottom
    ) {
      continue;
    }
    const hostRect = entry.host.getBoundingClientRect();
    const distance = distanceToRect(hostRect, clientX, clientY);
    const area = stageRect.width * stageRect.height;
    if (distance < bestDistance - 0.5 || (Math.abs(distance - bestDistance) <= 0.5 && area <= bestArea)) {
      best = entry;
      bestDistance = distance;
      bestArea = area;
    }
  }
  return best;
}

function distanceToRect(rect: DOMRect, x: number, y: number): number {
  const dx = Math.max(rect.left - x, 0, x - rect.right);
  const dy = Math.max(rect.top - y, 0, y - rect.bottom);
  return Math.hypot(dx, dy);
}

function optionsKey(options: VenomOptions): string {
  return JSON.stringify([options.text, options.fontCss, options.labelSize]);
}
