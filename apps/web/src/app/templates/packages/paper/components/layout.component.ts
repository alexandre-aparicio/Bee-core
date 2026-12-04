import { Component, ViewEncapsulation, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'bee-template-paper-layout',
  standalone: true,
  template: '<ng-content></ng-content>',
  styleUrls: ['../styles.css', '../styles/paper-uno.css', '../../../core/appearance-modes.css'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'bee-template-package-host bee-template-package-host--paper', 'data-bee-template': 'paper' },
})
export class BeePaperLayoutComponent {}
