import { Component, OnInit, OnDestroy, NgZone } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SmoothScrollService } from './core/services/smooth-scroll.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class App implements OnInit, OnDestroy {
  private scrollRaf = 0;

  constructor(
    private smoothScroll: SmoothScrollService,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.smoothScroll.init();
    this.zone.runOutsideAngular(() => {
      this.updateScrollProgress();
    });
  }

  ngOnDestroy(): void {
    if (this.scrollRaf) {
      cancelAnimationFrame(this.scrollRaf);
    }
  }

  private updateScrollProgress = (): void => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    
    document.body.style.setProperty('--scroll-progress', `${progress}%`);
    
    this.scrollRaf = requestAnimationFrame(this.updateScrollProgress);
  };
}
