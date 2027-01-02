import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { VenomButtonDirective } from '../../../../shared/venom/venom-button.directive';

gsap.registerPlugin(ScrollTrigger);

/**
 * About — the second section.
 *
 * An editorial spread of vertical columns, each one a fragment of the story
 * and each one a "stripe" that animates on its own. One scrubbed
 * ScrollTrigger timeline:
 *
 *   the columns rise into place, strictly left to right, each one starting
 *   once the previous has settled ~45%; the finished spread holds for a beat,
 *   then the pin releases and the work section takes over.
 *
 * The section is pinned for the duration so the scroll reads as one
 * controlled sequence rather than an autoplay animation.
 */
@Component({
  selector: 'app-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VenomButtonDirective],
  template: `
    <section class="about" id="about" #aboutSection aria-labelledby="about-title">
      <div class="about__stage" #stage>
        <div class="about__grid">
          <!-- 01 · identity ───────────────────────────────── -->
          <article class="stripe stripe--identity">
            <header class="stripe__head">
              <span class="stripe__label">About</span>
              <span class="stripe__index" aria-hidden="true">01</span>
            </header>
            <figure class="stripe__portrait">
              <h2 class="stripe__name" id="about-title">
                <span>Muhammad</span>
                <span>Umair</span>
                <span>Zafar</span>
              </h2>
              <img
                src="images/portrait.webp"
                alt="Muhammad Umair Zafar"
                draggable="false"
                loading="lazy"
                decoding="async"
              />
            </figure>
            <div class="stripe__meta">
              <span>Software Developer &amp; Designer</span>
              <span>Pakistan</span>
            </div>
          </article>

          <!-- 02 · profile ────────────────────────────────── -->
          <article class="stripe stripe--profile">
            <header class="stripe__head">
              <span class="stripe__label">Profile</span>
              <span class="stripe__index" aria-hidden="true">02</span>
            </header>
            <div class="stripe__body">
              <p class="stripe__lede">
                I'm a software developer who enjoys building digital products and exploring the
                intersection of development and design.
              </p>
              <p class="stripe__lede stripe__lede--gap">
                I care about clean interfaces, thoughtful interactions and experiences that feel
                good to use.
              </p>
              <p class="stripe__lede stripe__lede--gap">
                Previously part of a product team delivering software for international clients.
                Now operating independently building, shipping, and iterating on my own terms.
              </p>
              <p class="stripe__lede stripe__lede--gap">
                I work across the full stack — from database to interface — and I'm comfortable
                owning a feature end to end, from the first sketch to the final deploy.
              </p>
            </div>
            <p class="stripe__note stripe__note--end">Open to freelance &amp; full-time roles.</p>
          </article>

          <!-- 03 · focus ──────────────────────────────────── -->
          <article class="stripe stripe--focus">
            <header class="stripe__head">
              <span class="stripe__label">Focus</span>
              <span class="stripe__index" aria-hidden="true">03</span>
            </header>
            <p class="stripe__statement">
              Building web &amp; mobile applications with clean interfaces and thoughtful
              interactions.
            </p>
            <ul class="stripe__services">
              <li>Web Applications</li>
              <li>Mobile Apps</li>
              <li>UI / UX Design</li>
              <li>API Integration</li>
            </ul>
            <div class="stripe__trending">
              <span class="stripe__stack-label">Exploring</span>
              <ul class="stripe__trending-list">
                <li>AI Integration</li>
                <li>Edge &amp; Serverless</li>
                <li>PWA / Offline-first</li>
              </ul>
            </div>
            <p class="stripe__note stripe__note--end">Design-aware engineering.</p>
          </article>

          <!-- 04 · technologies ───────────────────────────── -->
          <article class="stripe stripe--stack">
            <header class="stripe__head">
              <span class="stripe__label">Stack</span>
              <span class="stripe__index" aria-hidden="true">04</span>
            </header>
            <div class="stripe__stack-group">
              <span class="stripe__stack-label">Frontend</span>
              <ul class="stripe__list">
                <li><span>01</span>Angular</li>
                <li><span>02</span>React</li>
                <li><span>03</span>TypeScript</li>
                <li><span>04</span>Tailwind</li>
                <li><span>05</span>Ionic</li>
              </ul>
            </div>
            <div class="stripe__stack-group">
              <span class="stripe__stack-label">Backend</span>
              <ul class="stripe__list">
                <li><span>06</span>Python</li>
                <li><span>07</span>Django</li>
                <li><span>08</span>Express.js</li>
                <li><span>09</span>PostgreSQL</li>
              </ul>
            </div>
            <div class="stripe__stack-group">
              <span class="stripe__stack-label">Tools</span>
              <ul class="stripe__list">
                <li><span>10</span>Node.js</li>
                <li><span>11</span>Git</li>
                <li><span>12</span>Figma</li>
              </ul>
            </div>
            <p class="stripe__note stripe__note--end">Core stack.</p>
          </article>

          <!-- 05 · experience ─────────────────────────────── -->
          <article class="stripe stripe--stat">
            <header class="stripe__head">
              <span class="stripe__label">Experience</span>
              <span class="stripe__index" aria-hidden="true">05</span>
            </header>
            <p class="stripe__big">2<span>+</span></p>
            <div class="stripe__stat-foot">
              <span class="stripe__note">Years of experience</span>
              <span class="stripe__pill">
                <span class="stripe__dot" aria-hidden="true"></span>
                Available
              </span>
            </div>
            <ul class="stripe__exp-list">
              <li>
                <span class="stripe__exp-role">Freelance Developer</span>
                <span class="stripe__exp-period">2025 — Now</span>
              </li>
              <li>
                <span class="stripe__exp-role">Software House</span>
                <span class="stripe__exp-period">2023 — 2025</span>
              </li>
            </ul>
            <p class="stripe__note stripe__note--end">International client work.</p>
          </article>

          <!-- 06 · contact ────────────────────────────────── -->
          <article class="stripe stripe--contact">
            <header class="stripe__head">
              <span class="stripe__label">Contact</span>
              <span class="stripe__index" aria-hidden="true">06</span>
            </header>
            <div class="stripe__body">
              <p class="stripe__lede stripe__lede--small">
                Have a project or a role in mind? I'd like to hear about it.
              </p>
              <a
                class="stripe__cta"
                appVenomButton
                href="https://mail.google.com/mail/?view=cm&fs=1&to=fareumair7@gmail.com"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span class="btn-fx__label">
                  Get in touch <span aria-hidden="true">↗</span>
                </span>
              </a>
            </div>
            <ul class="stripe__contact-list">
              <li>
                <a
                  href="https://mail.google.com/mail/?view=cm&fs=1&to=fareumair7@gmail.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >fareumair7&#64;gmail.com</a>
              </li>
              <li>
                <a href="tel:+923113650945">+92 311 365 0945</a>
              </li>
              <li>
                <a href="https://github.com/muhammadumairzafar" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              </li>
              <li>
                <a href="https://www.linkedin.com/in/umair-zafar-bab325438/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
              </li>
            </ul>
            <p class="stripe__note stripe__note--end">Pakistan · PKT</p>
          </article>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        --about-line: rgba(15, 15, 15, 0.24);
        --about-line-soft: rgba(15, 15, 15, 0.11);
        display: block;
        position: relative;
        background: var(--color-bg);
      }

      .about {
        position: relative;
        background: var(--color-bg);
      }

      /* ── Stage ──────────────────────────────────────── */
      .about__stage {
        --pad-top: clamp(4.2rem, calc(var(--vhu) * 8.5), 6.25rem);
        position: relative;
        /* Stable viewport height (set once per width) so mobile browser
           chrome hiding/showing never resizes the sticky stage mid-scroll. */
        height: var(--vh100, 100svh);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        padding: var(--pad-top) clamp(1.1rem, 3vw, 2.75rem) clamp(1rem, calc(var(--vhu) * 3.2), 2.25rem);
      }

      /* The columns slide behind this veil on their way out, so the
         fixed navbar never sits on top of the dark portrait block. */
      .about__stage::before {
        content: '';
        position: absolute;
        inset: 0 0 auto;
        height: calc(var(--pad-top) - 0.5rem);
        background: linear-gradient(to bottom, var(--color-bg) 76%, transparent);
        z-index: 2;
        pointer-events: none;
      }

      .about__grid {
        position: relative;
        z-index: 1;
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns:
          minmax(0, 1.55fr) minmax(0, 1.28fr) minmax(0, 1fr) minmax(0, 0.92fr)
          minmax(0, 0.9fr) minmax(0, 0.95fr);
        align-items: stretch;
      }

      /* ── Column shell ───────────────────────────────── */
      .stripe {
        position: relative;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
        height: 100%;
        min-height: 0;
        padding: clamp(0.4rem, calc(var(--vhu) * 1), 0.8rem) clamp(0.5rem, 1.1vw, 1.15rem);
        will-change: transform;
      }

      .stripe__body {
        display: flex;
        flex-direction: column;
      }

      .stripe + .stripe {
        border-left: 1px solid var(--about-line);
      }

      .stripe__head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 0.4rem;
        padding-bottom: clamp(0.3rem, calc(var(--vhu) * 0.8), 0.5rem);
        border-bottom: 1px solid var(--about-line);
        margin-bottom: clamp(0.45rem, calc(var(--vhu) * 1.6), 1.15rem);
        font-size: clamp(0.54rem, 0.66vw, 0.62rem);
        letter-spacing: 0.15em;
        text-transform: uppercase;
        white-space: nowrap;
      }

      .stripe__label {
        opacity: 0.55;
      }

      .stripe__index {
        font-size: 0.92em;
        font-variant-numeric: tabular-nums;
        opacity: 0.35;
      }

      /* ── 01 · identity ──────────────────────────────── */
      .stripe--identity {
        padding-right: clamp(0.55rem, 1.3vw, 1.4rem);
      }

      .stripe__portrait {
        position: relative;
        margin: clamp(0.5rem, calc(var(--vhu) * 1.8), 1.1rem) 0 0;
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        background: var(--color-fg);
        overflow: hidden;
      }

      .stripe__name {
        margin: 0;
        padding: clamp(0.5rem, 0.9vw, 0.9rem) clamp(0.5rem, 0.8vw, 0.9rem) 0;
        color: #f2f2ec;
        font-size: clamp(1.3rem, 2.55vw, 2.75rem);
        font-weight: 600;
        line-height: 0.93;
        letter-spacing: -0.05em;
      }

      .stripe__name span {
        display: block;
      }

      .stripe__portrait img {
        flex: 1;
        min-height: 0;
        display: block;
        width: 100%;
        object-fit: contain;
        object-position: bottom center;
        filter: grayscale(1) contrast(1.04);
        transform: scale(1.03);
        transform-origin: bottom center;
      }

      .stripe__meta {
        display: flex;
        flex-direction: column;
        gap: 0.1rem;
        margin-top: clamp(0.4rem, calc(var(--vhu) * 1.2), 0.7rem);
        font-size: clamp(0.58rem, 0.78vw, 0.76rem);
        line-height: 1.35;
        opacity: 0.68;
      }

      /* ── 02 · profile ───────────────────────────────── */
      .stripe__lede {
        margin: 0;
        font-size: clamp(0.8rem, 1.05vw, 1rem);
        line-height: 1.5;
        letter-spacing: -0.005em;
      }

      .stripe__lede--gap {
        margin-top: clamp(0.4rem, calc(var(--vhu) * 1.2), 0.7rem);
        opacity: 0.78;
      }

      .stripe__lede--small {
        font-size: clamp(0.66rem, 0.86vw, 0.82rem);
        line-height: 1.4;
      }

      .stripe__note {
        margin: 0;
        font-size: clamp(0.58rem, 0.74vw, 0.72rem);
        line-height: 1.4;
        opacity: 0.6;
      }

      .stripe__note--end {
        padding-top: 0.8rem;
      }

      /* ── 03 · focus ─────────────────────────────────── */
      .stripe__statement {
        margin: 0;
        font-size: clamp(0.88rem, 1.42vw, 1.4rem);
        font-weight: 500;
        line-height: 1.16;
        letter-spacing: -0.028em;
      }

      /* ── 04 · stack ─────────────────────────────────── */
      .stripe__list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
      }

      .stripe__list li {
        display: flex;
        align-items: baseline;
        gap: 0.45rem;
        padding: clamp(0.24rem, calc(var(--vhu) * 0.8), 0.5rem) 0;
        border-bottom: 1px solid var(--about-line-soft);
        font-size: clamp(0.68rem, 0.92vw, 0.86rem);
      }

      .stripe__list li:last-child {
        border-bottom: 0;
      }

      .stripe__list li span {
        min-width: 1rem;
        font-size: 0.58rem;
        letter-spacing: 0.06em;
        font-variant-numeric: tabular-nums;
        opacity: 0.38;
      }

      /* ── 05 · experience ────────────────────────────── */
      .stripe__big {
        margin: 0;
        font-size: clamp(2.2rem, 4.2vw, 4rem);
        font-weight: 600;
        line-height: 0.82;
        letter-spacing: -0.06em;
      }

      .stripe__big span {
        font-size: 0.38em;
        vertical-align: top;
        letter-spacing: 0;
      }

      .stripe__stat-foot {
        display: flex;
        flex-direction: column;
        gap: 0.55rem;
        align-items: flex-start;
        padding-top: 0.9rem;
      }

      .stripe__pill {
        display: inline-flex;
        align-items: center;
        gap: 0.38rem;
        padding: 0.3rem 0.55rem;
        border-radius: 999px;
        background: var(--color-fg);
        color: #f2f2ec;
        font-size: clamp(0.52rem, 0.62vw, 0.58rem);
        letter-spacing: 0.04em;
        white-space: nowrap;
      }

      .stripe__dot {
        width: 0.32rem;
        height: 0.32rem;
        border-radius: 50%;
        background: #a8cf8d;
      }

      /* ── 06 · contact ───────────────────────────────── */
      .stripe--contact {
        padding-right: 0;
      }

      .stripe__cta {
        align-self: flex-start;
        display: inline-flex;
        align-items: center;
        gap: 0.35em;
        margin-top: clamp(0.6rem, calc(var(--vhu) * 2), 1.2rem);
        padding: 0.52em 0.95em;
        border-radius: 999px;
        background: #ecece5;
        color: var(--color-fg);
        font-size: clamp(0.64rem, 0.8vw, 0.78rem);
        font-weight: 500;
        letter-spacing: 0.01em;
        --fx-fill: var(--color-fg);
      }

      /* ── Focus services list ────────────────────────── */
      .stripe__services {
        list-style: none;
        margin: clamp(0.6rem, calc(var(--vhu) * 1.6), 1rem) 0 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 0;
      }

      .stripe__services li {
        padding: clamp(0.22rem, calc(var(--vhu) * 0.7), 0.4rem) 0;
        border-bottom: 1px solid var(--about-line-soft);
        font-size: clamp(0.62rem, 0.82vw, 0.78rem);
        letter-spacing: 0.01em;
        opacity: 0.75;
      }

      .stripe__services li:last-child {
        border-bottom: 0;
      }

      /* ── Focus: trending / exploring ───────────────── */
      .stripe__trending {
        margin-top: clamp(0.6rem, calc(var(--vhu) * 1.6), 1rem);
        padding-top: clamp(0.5rem, calc(var(--vhu) * 1.2), 0.8rem);
        border-top: 1px solid var(--about-line-soft);
        display: flex;
        flex-direction: column;
        gap: 0.3rem;
      }

      .stripe__trending-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 0;
      }

      .stripe__trending-list li {
        padding: clamp(0.18rem, calc(var(--vhu) * 0.5), 0.3rem) 0;
        border-bottom: 1px solid var(--about-line-soft);
        font-size: clamp(0.58rem, 0.76vw, 0.72rem);
        letter-spacing: 0.01em;
        opacity: 0.55;
      }

      .stripe__trending-list li:last-child {
        border-bottom: 0;
      }

      /* ── Stack groups ───────────────────────────────── */
      .stripe__stack-group {
        display: flex;
        flex-direction: column;
        gap: 0;
      }

      .stripe__stack-group + .stripe__stack-group {
        margin-top: clamp(0.5rem, calc(var(--vhu) * 1.4), 0.9rem);
        padding-top: clamp(0.5rem, calc(var(--vhu) * 1.4), 0.9rem);
        border-top: 1px solid var(--about-line-soft);
      }

      .stripe__stack-label {
        font-size: clamp(0.48rem, 0.58vw, 0.54rem);
        letter-spacing: 0.14em;
        text-transform: uppercase;
        opacity: 0.4;
        margin-bottom: 0.3rem;
      }

      /* ── Experience timeline list ───────────────────── */
      .stripe__exp-list {
        list-style: none;
        margin: clamp(0.6rem, calc(var(--vhu) * 1.6), 1rem) 0 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 0;
      }

      .stripe__exp-list li {
        display: flex;
        flex-direction: column;
        gap: 0.1rem;
        padding: clamp(0.22rem, calc(var(--vhu) * 0.7), 0.42rem) 0;
        border-bottom: 1px solid var(--about-line-soft);
      }

      .stripe__exp-list li:last-child {
        border-bottom: 0;
      }

      .stripe__exp-role {
        font-size: clamp(0.6rem, 0.76vw, 0.72rem);
        font-weight: 500;
        letter-spacing: -0.005em;
      }

      .stripe__exp-period {
        font-size: clamp(0.52rem, 0.62vw, 0.58rem);
        letter-spacing: 0.04em;
        opacity: 0.45;
      }

      /* ── Contact links list ─────────────────────────── */
      .stripe__contact-list {
        list-style: none;
        margin: clamp(0.6rem, calc(var(--vhu) * 1.6), 1rem) 0 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 0;
      }

      .stripe__contact-list li {
        padding: clamp(0.2rem, calc(var(--vhu) * 0.6), 0.38rem) 0;
        border-bottom: 1px solid var(--about-line-soft);
      }

      .stripe__contact-list li:last-child {
        border-bottom: 0;
      }

      .stripe__contact-list a {
        font-size: clamp(0.56rem, 0.7vw, 0.66rem);
        letter-spacing: 0.01em;
        opacity: 0.72;
        transition: opacity 0.18s ease;
        word-break: break-all;
      }

      .stripe__contact-list a:hover {
        opacity: 1;
      }

      /* ── Short desktop windows ──────────────────────── */
      @media (min-width: 721px) and (max-height: 700px) {
        .about__stage {
          --pad-top: clamp(3.6rem, calc(var(--vhu) * 8), 4.4rem);
        }

        .stripe__name {
          font-size: clamp(1.25rem, 2.4vw, 2.1rem);
        }

        .stripe__lede {
          font-size: 0.7rem;
          line-height: 1.4;
        }

        .stripe__statement {
          font-size: clamp(0.8rem, 1.3vw, 1.1rem);
        }

        .stripe__big {
          font-size: clamp(1.9rem, 3.4vw, 2.8rem);
        }

        .stripe__list li {
          padding: 0.22rem 0;
          font-size: 0.68rem;
        }

        .stripe__head {
          margin-bottom: 0.5rem;
        }
      }

      /* ── Mobile: one column, bands top to bottom ────── */
      @media (max-width: 720px) {
        .about__stage {
          --pad-top: clamp(4.5rem, calc(var(--vhu) * 10), 6rem);
          height: var(--vh100, 100svh);
          justify-content: center;
          padding: var(--pad-top) 1.1rem clamp(1.1rem, calc(var(--vhu) * 4), 2rem);
        }

        /* No opaque header veil on phones: stripes must stay visible behind
           the transparent navbar instead of being masked by a top band. */
        .about__stage::before {
          display: none;
        }

        .about__grid {
          flex: 0 0 auto;
          min-height: 0;
          grid-template-columns: minmax(0, 1fr);
          align-content: center;
          row-gap: clamp(0.35rem, calc(var(--vhu) * 0.9), 0.6rem);
        }

        .stripe {
          height: auto;
          padding: 0.5rem 0.15rem 0.55rem;
        }

        .stripe + .stripe {
          border-left: 0;
          border-top: 1px solid var(--about-line);
        }

        .stripe__head {
          margin-bottom: 0.4rem;
          padding-bottom: 0.3rem;
          font-size: 0.52rem;
        }

        .stripe__index {
          display: none;
        }

        .stripe--identity {
          padding-right: 0.15rem;
        }

        .stripe__portrait {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 88px;
          align-items: end;
          gap: 0.55rem;
          margin: 0.35rem 0 0;
          padding: 0.5rem 0.55rem 0;
          min-height: 100px;
        }

        .stripe__name {
          padding: 0;
          align-self: center;
          font-size: clamp(1.35rem, 7vw, 1.85rem);
        }

        .stripe__portrait img {
          height: 100%;
          /* Phones: crop to the head/upper body instead of showing the whole
             frame, where the figure is only a small part of the width. */
          object-fit: cover;
          object-position: 50% 0;
          transform: scale(1.6);
          transform-origin: 50% 0;
        }

        .stripe__meta {
          font-size: 0.62rem;
          margin-top: 0.35rem;
          gap: 0.05rem;
        }

        .stripe__lede {
          font-size: 0.72rem;
          line-height: 1.42;
        }

        .stripe__statement {
          font-size: 0.92rem;
          line-height: 1.2;
        }

        .stripe__list {
          flex: 0 1 auto;
          flex-direction: row;
          flex-wrap: wrap;
          justify-content: flex-start;
          gap: 0 0.9rem;
        }

        .stripe__list li {
          padding: 0.16rem 0;
          border-bottom: 0;
          font-size: 0.68rem;
        }

        .stripe__list li span {
          display: none;
        }

        .stripe__big {
          font-size: 1.9rem;
        }

        .stripe__stat-foot {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          gap: 0.6rem;
          padding-top: 0.4rem;
          margin-top: 0;
        }

        .stripe__note--end {
          padding-top: 0.35rem;
        }

        .stripe__cta {
          margin-top: 0.4rem;
          font-size: 0.66rem;
        }

        .stripe__services {
          flex-direction: row;
          flex-wrap: wrap;
          gap: 0 0.8rem;
        }

        .stripe__services li {
          border-bottom: 0;
          font-size: 0.68rem;
          padding: 0.1rem 0;
        }

        .stripe__stack-group {
          flex-direction: row;
          align-items: baseline;
          gap: 0.5rem;
        }

        .stripe__stack-group + .stripe__stack-group {
          margin-top: 0.3rem;
          padding-top: 0;
          border-top: 0;
          border-left: 1px solid var(--about-line-soft);
          padding-left: 0.6rem;
          margin-left: 0.1rem;
        }

        .stripe__stack-label {
          flex-shrink: 0;
        }

        .stripe__exp-list {
          flex-direction: row;
          gap: 0.6rem;
          margin-top: 0.4rem;
        }

        .stripe__exp-list li {
          border-bottom: 0;
          padding: 0;
        }

        .stripe__exp-role {
          font-size: 0.62rem;
        }

        .stripe__exp-period {
          font-size: 0.52rem;
        }

        .stripe__contact-list {
          flex-direction: row;
          flex-wrap: wrap;
          gap: 0.1rem 0.9rem;
          margin-top: 0.4rem;
        }

        .stripe__contact-list li {
          border-bottom: 0;
          padding: 0.1rem 0;
        }

        .stripe__contact-list a {
          font-size: 0.6rem;
        }
      }

      /* Mobile conveyor frame. The stripes leave the document flow and sit on
         one fixed frame (the stage's content box), so JS can place them in
         viewport space. Only when motion is allowed — reduced motion keeps
         the plain stacked flow. Use native position: sticky instead of GSAP
         pin so exiting into Work never snaps or fights Lenis. */
      @media (max-width: 720px) and (prefers-reduced-motion: no-preference) {
        .about__stage {
          position: sticky;
          top: 0;
        }

        .about__grid {
          position: absolute;
          inset: var(--pad-top) 1.1rem clamp(1.1rem, calc(var(--vhu) * 4), 2rem);
        }

        .stripe {
          position: absolute;
          top: 0;
          right: 0;
          left: 0;
          /* Opaque, so a rising stripe covers the one it crosses instead of
             letting its text show through mid-transition. */
          background: var(--color-bg);
          will-change: transform;
        }
      }

      @media (max-width: 720px) and (max-height: 700px) {
        .about__stage {
          --pad-top: clamp(3.9rem, calc(var(--vhu) * 9.5), 4.8rem);
        }

        .stripe {
          padding: 0.35rem 0.15rem 0.4rem;
        }

        .stripe__lede {
          font-size: 0.68rem;
          line-height: 1.36;
        }

        .stripe__statement {
          font-size: 0.82rem;
        }

        .stripe__name {
          font-size: clamp(1.25rem, 6.3vw, 1.7rem);
        }

        .stripe__portrait {
          min-height: 62px;
        }

        .stripe__note {
          font-size: 0.56rem;
        }

        /* Not enough height for the column footnotes — drop them
           rather than squeeze the actual copy. */
        .stripe__note--end {
          display: none;
        }

        .stripe__exp-list {
          display: none;
        }

        .stripe__contact-list {
          gap: 0.05rem 0.7rem;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .stripe {
          opacity: 1;
        }
      }
    `,
  ],
})
export class AboutComponent implements AfterViewInit, OnDestroy {
  @ViewChild('aboutSection', { static: true }) private sectionRef!: ElementRef<HTMLElement>;
  @ViewChild('stage', { static: true }) private stageRef!: ElementRef<HTMLElement>;
  private media?: gsap.MatchMedia;

  constructor(private readonly ngZone: NgZone) {
    // Run cleanup synchronously in the constructor — before ngAfterViewInit
    // of this instance fires. During HMR, Angular constructs the new instance
    // before destroying the old one, so ngOnDestroy of the old instance races
    // with ngAfterViewInit of the new one. Killing all about-related triggers
    // here, synchronously, wins that race every time.
    this.ngZone.runOutsideAngular(() => {
      ScrollTrigger.getAll().forEach(st => {
        const el = st.trigger ?? st.pin;
        if (el instanceof HTMLElement && el.closest('#about')) {
          st.kill();
        }
      });
      // Also revert any lingering gsap.matchMedia contexts scoped to #about
      // by clearing all — matchMedia contexts don't expose their scope, so
      // we nuke and let the hero re-register on its own (it uses gsap.context,
      // not matchMedia, so it isn't affected by this).
      gsap.globalTimeline.getChildren(true, false, true).forEach(tween => {
        const target = (tween as gsap.core.Tween).targets?.()[0];
        if (target instanceof HTMLElement && target.closest('#about')) {
          tween.kill();
        }
      });
    });
  }

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => {
      this.buildScrollSequence();
    });
  }

  ngOnDestroy(): void {
    this.media?.revert();
  }

  private buildScrollSequence(): void {
    const section = this.sectionRef.nativeElement;
    const stage = this.stageRef.nativeElement;
    const stripes = gsap.utils.toArray<HTMLElement>('.stripe', stage);

    // Mobile browsers fire a resize event when the address bar appears or
    // hides. ScrollTrigger ignores those globally (configured in
    // SmoothScrollService.init), so pinned timelines keep one stable size.
    this.media = gsap.matchMedia();

    // Respect reduced motion: no pin, no transforms — just the final layout.
    this.media.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set(stripes, { clearProps: 'transform', opacity: 1 });
    });

    const buildDesktop = (order: HTMLElement[]) => {
      const enterY = () => stage.clientHeight + 64;

      const ENTER         = 1.05;
      const ENTER_STAGGER = 0.46;
      const HOLD          = 0.7;

      const context = gsap.context(() => {
        gsap.set(stripes, { y: enterY, opacity: 0 });

        const tl = gsap.timeline({
          defaults: { force3D: true },
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => '+=' + Math.round(stage.clientHeight * 1.8),
            pin: section,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: 0.8,
            invalidateOnRefresh: true,
          },
        });

        order.forEach((stripe, index) => {
          tl.fromTo(
            stripe,
            { y: enterY, opacity: 0 },
            { y: 0, opacity: 1, duration: ENTER, ease: 'power3.out' },
            index * ENTER_STAGGER,
          );
        });

        // Once the last column has landed, hold the finished spread for a
        // beat, then release the section — the work carousel is next.
        tl.to({}, { duration: HOLD });
      }, section);

      // Navbar "About" link lands at the end of the pin on desktop (the full
      // settled spread).
      section.dataset['navProgress'] = '1';

      document.fonts?.ready.then(() => ScrollTrigger.refresh());
      return () => {
        delete section.dataset['navProgress'];
        context.revert();
      };
    };

    /**
     * Mobile — one vertical column, pinned.
     *
     * The stripes leave the document flow (see the mobile CSS block) and sit on
     * one fixed frame: the stage's content box. That makes every position a
     * viewport-space number instead of the stripe's own slot inside a stack
     * that is taller than the screen.
     *
     *   fill     — the first stripes rise in one by one until the box is full
     *   conveyor — the top stripe leaves while the rest slide up, and the next
     *              stripe (a second one follows when the departing stripe was
     *              taller than the arriving one) rises into the space that
     *              opens at the bottom
     */
    const buildMobile = (order: HTMLElement[]) => {
      const context = gsap.context(() => {
        const grid = stage.querySelector<HTMLElement>('.about__grid');
        if (!grid) return;

        const boxH = grid.clientHeight;
        if (boxH <= 0) return;

        const gap = parseFloat(getComputedStyle(grid).rowGap) || 8;

        // Natural height of every stripe and the offset of its slot on the
        // frame. Slot 0 sits at the very top of the frame.
        const heights = order.map((stripe) => stripe.offsetHeight);
        const tops: number[] = [];
        heights.reduce((acc, height, index) => {
          tops[index] = acc;
          return acc + height + gap;
        }, 0);

        const ENTER         = 0.9;   // one stripe sliding in
        const ENTER_STAGGER = 0.3;   // delay before a second stripe follows
        const HOLD          = 0.1;   // brief beat once the frame is full
        const MIN_STEP      = 0.9;   // shortest conveyor beat

        // Last stripe needed for `start`..`end` to reach the bottom of the
        // frame. Never looks past the last stripe.
        const coverEnd = (start: number, from: number) => {
          let end = from;
          while (
            end < order.length - 1 &&
            tops[end] + heights[end] - tops[start] < boxH
          ) {
            end++;
          }
          return end;
        };

        const fillEnd = coverEnd(0, 0);

        // Where each stripe of a visible window sits on the frame. When the
        // window is the last one and cannot fill the frame on its own, the
        // leftover is spread between the stripes so the bottom never opens.
        const positions = (start: number, end: number) => {
          const count = end - start;
          const stack = tops[end] + heights[end] - tops[start];
          const useGap = count > 0 && stack < boxH ? gap + (boxH - stack) / count : gap;

          const pos: number[] = [];
          let y = 0;
          for (let i = start; i <= end; i++) {
            pos[i] = y;
            y += heights[i] + useGap;
          }
          return pos;
        };

        const fillPos = positions(0, fillEnd);

        // Everything waits below the stage, where the stage's overflow clips it.
        // No opacity: these are opaque cards, so one sliding over another must
        // never let the one behind show through.
        gsap.set(order, { y: boxH + 40 });

        const tl = gsap.timeline({ defaults: { force3D: true } });

        // Track each stripe's scheduled linear motion segments so any newly
        // entering stripe spawns strictly below the stripe ahead of it —
        // preventing mid-transition overlaps on every frame.
        const segs: { t0: number; t1: number; y0: number; y1: number }[][] =
          order.map(() => []);

        const record = (idx: number, t0: number, t1: number, y0: number, y1: number) => {
          segs[idx].push({ t0, t1, y0, y1 });
        };

        const yAt = (idx: number, t: number): number => {
          const list = segs[idx];
          if (list.length === 0) return boxH + 40;
          if (t <= list[0].t0) return list[0].y0;
          for (const s of list) {
            if (t >= s.t0 && t <= s.t1) {
              const p = s.t1 > s.t0 ? (t - s.t0) / (s.t1 - s.t0) : 1;
              return s.y0 + (s.y1 - s.y0) * p;
            }
          }
          return list[list.length - 1].y1;
        };

        // ── Phase 1: fill the frame ──────────────────────────────────────
        for (let i = 0; i <= fillEnd; i++) {
          const t0 = i * ENTER_STAGGER;
          const t1 = t0 + ENTER;
          const startY =
            i === 0
              ? boxH + 40
              : Math.max(boxH + 40, yAt(i - 1, t0) + heights[i - 1] + gap);
          record(i, t0, t1, startY, fillPos[i]);
          // Linear motion keeps the scrub strictly proportional to scroll —
          // eased stops at every arrival read as a stuck scroll on touch.
          tl.fromTo(
            order[i],
            { y: startY },
            { y: fillPos[i], duration: ENTER, ease: 'none' },
            t0,
          );
        }

        let at = fillEnd * ENTER_STAGGER + ENTER + HOLD;
        // Moment the first frame of stripes has finished filling the screen.
        const fillDone = at;

        // ── Phase 2: conveyor ────────────────────────────────────────────
        let start = 0;
        let end = fillEnd;

        while (end < order.length - 1) {
          const nextStart = start + 1;
          const nextEnd = coverEnd(nextStart, end + 1);
          const nextPos = positions(nextStart, nextEnd);
          const incoming = nextEnd - end; // one, sometimes two
          const step = Math.max(MIN_STEP, (incoming - 1) * ENTER_STAGGER + ENTER);

          // Guarantee the leaving top stripe travels up at least as far as the
          // stripe rising beneath it, so they never overlap during the exit.
          const nextLeadTravel = Math.max(0, yAt(start + 1, at) - nextPos[start + 1]);
          const exitY = -Math.max(heights[start] + 60, nextLeadTravel + 20);
          record(start, at, at + step, yAt(start, at), exitY);
          tl.to(
            order[start],
            {
              y: exitY,
              duration: step,
              ease: 'none',
            },
            at,
          );

          // everything still on screen rises into its new place. Linear, same
          // as the exit, so the leaving stripe never overtakes it and every
          // step flows into the next without a deceleration pause.
          for (let i = start + 1; i <= end; i++) {
            record(i, at, at + step, yAt(i, at), nextPos[i]);
            tl.to(
              order[i],
              { y: nextPos[i], duration: step, ease: 'none' },
              at,
            );
          }

          // the new stripes rise from strictly below the stripe immediately
          // ahead, one after the other, so they never overlap or read as a
          // single glued block
          for (let i = end + 1; i <= nextEnd; i++) {
            const t0 = at + (i - end - 1) * ENTER_STAGGER;
            const t1 = t0 + ENTER;
            const prevBottom = yAt(i - 1, t0) + heights[i - 1];
            const startY = Math.max(boxH + 40, prevBottom + gap);
            record(i, t0, t1, startY, nextPos[i]);
            tl.fromTo(
              order[i],
              { y: startY },
              {
                y: nextPos[i],
                duration: ENTER,
                ease: 'none',
              },
              t0,
            );
          }

          at += step;
          start = nextStart;
          end = nextEnd;
        }

        // No hold after the last stripe lands: any empty tail in the scrubbed
        // timeline is scroll distance with zero motion, which reads as the
        // pin getting stuck just before releasing into the Work section.
        const total = Math.max(0.001, at);

        // On mobile the pin ends on the bottom stripes of the conveyor; the
        // navbar "About" link should instead land on the first filled frame
        // (identity + opening stripes), so store that progress for it.
        section.dataset['navProgress'] = String(Math.min(1, fillDone / total));

        // Use a real scroll run-up height with the sticky stage instead of
        // GSAP pin: section — avoids pin-spacer/fixed-position snaps when
        // scrolling off the end of About into Work. Measure the stage (stable
        // viewport height) rather than window.innerHeight so browser-bar
        // changes cannot resize the section while scrolling.
        const scrollDist = () => Math.round(stage.clientHeight * Math.max(1.8, total * 0.65));
        section.style.height = `calc(var(--vh100, 100svh) + ${scrollDist()}px)`;

        ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          // Exact sticky travel; avoids viewport-height-based end drift when
          // the mobile address bar hides.
          end: () => '+=' + scrollDist(),
          // Lenis already smooths scroll itself; keep mobile scrub tight so
          // the conveyor doesn't trail behind and feel stuck at the end.
          scrub: 0.3,
          animation: tl,
          invalidateOnRefresh: true,
        });
      }, section);

      return () => {
        section.style.height = '';
        delete section.dataset['navProgress'];
        context.revert();
      };
    };

    // Desktop: the columns are laid out left to right, so sorting by
    // their left edge gives an exact visual sweep.
    this.media.add('(prefers-reduced-motion: no-preference) and (min-width: 721px)', () =>
      buildDesktop([...stripes].sort((a, b) => a.offsetLeft - b.offsetLeft || a.offsetTop - b.offsetTop)),
    );

    // Mobile: stripes are stacked vertically. The frame is measured at build
    // time, so the sequence is rebuilt once the webfont has settled and again
    // when the phone is rotated (a real width change, unlike the URL bar).
    this.media.add('(prefers-reduced-motion: no-preference) and (max-width: 720px)', () => {
      const order = [...stripes].sort(
        (a, b) => a.offsetTop - b.offsetTop || a.offsetLeft - b.offsetLeft,
      );

      let dispose = buildMobile(order);
      let disposed = false;

      const rebuild = () => {
        if (disposed) return;
        dispose();
        dispose = buildMobile(order);
        ScrollTrigger.refresh();
      };

      let settled = false;
      const settle = () => {
        if (settled) return;
        settled = true;
        rebuild();
      };

      document.fonts?.ready.then(settle, () => undefined);
      if (document.readyState !== 'complete') {
        window.addEventListener('load', settle, { once: true });
      }

      let width = window.innerWidth;
      let timer: number | undefined;
      const onResize = () => {
        if (window.innerWidth === width) return;
        width = window.innerWidth;
        window.clearTimeout(timer);
        timer = window.setTimeout(rebuild, 220);
      };
      window.addEventListener('resize', onResize);

      return () => {
        disposed = true;
        window.removeEventListener('resize', onResize);
        window.removeEventListener('load', settle);
        window.clearTimeout(timer);
        dispose();
      };
    });
  }
}
