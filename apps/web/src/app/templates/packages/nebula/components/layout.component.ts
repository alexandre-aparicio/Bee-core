import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'bee-template-nebula-layout',
  standalone: true,
  template: '<ng-content></ng-content>',
  styleUrl: '../styles/nebula.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { 'data-bee-template': 'nebula' }
})
export class BeeNebulaLayoutComponent {}
