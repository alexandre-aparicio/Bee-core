import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'bee-template-tailwind-layout',
  standalone: true,
  template: '<ng-content></ng-content>',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    class: 'bee-template-package-host bee-template-package-host--tailwind',
    'data-bee-template': 'tailwind'
  },
})
export class BeeTailwindLayoutComponent {}
