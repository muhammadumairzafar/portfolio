# Mobile About — stripe sequence fix

## What the section should do on a phone

1. Stripes rise from below, one at a time, until the screen is genuinely full.
2. Then the top stripe leaves upward while everything under it slides up; the
   next stripe rises into the space that opens at the bottom. The frame is
   never left with an empty band. Repeat until all six have been shown.
3. The stripes left on screen slide out together, then the outro fades in.

## Why the old version could never do it

The stripes were normal grid children in a stack **taller than the screen**
(the six stripes summed to ~1.1 screens). The stage centred that stack and
clipped the ends. GSAP only ever moved them with `translateY`, so:

- `y: 0` meant *"this stripe's own slot in the tall stack"*, **not** *"top of
  the screen"*.
- Stripe 01's slot was at the top edge, so it looked like it was already
  leaving.
- Stripe 06's slot was below the bottom edge, so its `y: 0` was still
  off-screen — the last stripe never appeared.
- The four middle slots happened to sit on screen, which is exactly why only
  the middle transitions ever looked right.
- No stripe ever moved *up* when the top one left, so every exit opened a gap.

The live console numbers confirmed it: `visibleCount: 5` (five compact stripes
really do fill a phone), `gap: 8.64px`. The height measurement was the only
part that was already correct.

### What the earlier attempts got wrong

- Changing `ENTER / HOLD / STEP / EXIT_STAGGER` could not help: the problem was
  where the stripes rest, not when they move.
- Forcing `visibleCount = 3` made it worse — the fill phase stopped after three
  compact stripes, leaving ~45% of the screen empty before any exit.
- The old `MOBILE_STRIPE_FIX.md` recorded that timing theory. It was wrong.

## The fix

### 1. One fixed frame

`@media (max-width: 720px) and (prefers-reduced-motion: no-preference)`

- `.about__grid` becomes an absolute box equal to the stage's content box
  (`inset: var(--pad-top) …`), i.e. the visible area under the navbar.
- Every `.stripe` becomes `position: absolute; top: 0; left/right: 0` with an
  opaque background.

Now `y` is a real viewport-space number for all six stripes, and a stripe that
crosses another covers it instead of letting text bleed through.

### 2. Measured slots

`buildMobile()` reads the frame height, the real `row-gap` and every stripe's
height, then computes:

- `tops[i]` — where each stripe's slot starts in the full stack.
- `coverEnd(start)` — the last stripe needed for `start…end` to reach the bottom
  of the frame. This replaces the guessed `visibleCount`.
- `positions(start, end)` — the on-frame offset of each stripe in a visible
  window. If the final window is shorter than the frame, the leftover is spread
  into the gaps so the bottom edge still closes flush.

### 3. Phases

| Phase | What happens |
|---|---|
| fill | `0 … fillEnd` each rise from below the stage to `fillPos[i]`, staggered `ENTER_STAGGER`. Nothing exits. |
| conveyor | Each beat: the top stripe goes to `-(height + 60)`, the survivors tween to `nextPos[i]`, and the new stripes enter from below. If the departing stripe was taller than the arriving one, a **second** stripe follows `ENTER_STAGGER` later, so the bottom is covered again — but they arrive one after the other, never as a glued block. |
| clear | Every remaining stripe moves up by the group's real bottom (`restPos[last] + height[last] + 80`), so nothing is left hanging under the outro. |

All mobile tweens animate **position only**. Opacity was removed: these are
opaque cards, so a cross-fade made the card behind show through.

The exit and the survivor shift share `power2.inOut`; with an `in` exit the
leaving stripe was overtaken by the stripe rising under it.

### 4. Rebuilds

The positions come from measured heights, so the timeline is rebuilt:

- once after `document.fonts.ready` (and window `load`),
- when the window's **width** changes (rotation).

Height-only resizes (the mobile URL bar) are ignored, as before.

## Verified

Chrome, emulated device metrics, real page:

- 390×844 — frame 728px, heights `172, 255, 244, 139, 150, 137`, four stripes
  fill it. Fill → full frame → three conveyor beats → final window flush to the
  frame bottom (812) → clear → outro. The departing stripe no longer crosses
  the one rising under it.
- 320×568 — frame 483px, the final window overflows the frame; the clear now
  carries every stripe fully above the frame before the outro.
- 1440×900 — desktop column sequence unchanged.

Scrub is `0.85`, pin distance `innerHeight × max(3, timeline × 0.85)`.

## Tunables

Inside `buildMobile()`:

```ts
const ENTER         = 0.9;   // one stripe sliding in
const ENTER_STAGGER = 0.3;   // delay before a second stripe follows
const HOLD          = 0.45;  // pause once the frame is full
const MIN_STEP      = 0.9;   // shortest conveyor beat
const CLEAR         = 1.1;   // group slide-out
```

`total * 0.85` in the `ScrollTrigger.end` controls how much page scroll the
whole sequence takes.
