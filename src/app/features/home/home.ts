import { Component } from '@angular/core';
import { NavbarComponent } from '../../shared/components/navbar/navbar';
import { HeroComponent } from './sections/hero/hero';
import { AboutComponent } from './sections/about/about';
import { WorkComponent } from './sections/work/work';
import { ContactComponent } from './sections/contact/contact';

@Component({
  selector: 'app-home',
  imports: [NavbarComponent, HeroComponent, AboutComponent, WorkComponent, ContactComponent],
  template: `
    <app-navbar />
    <main>
      <app-hero />
      <app-about />
      <app-work />
      <app-contact />
    </main>
  `,
})
export class HomeComponent {}
