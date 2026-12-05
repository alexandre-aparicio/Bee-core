import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'bee-template-nebula-layout',
  standalone: true,
  template: '<ng-content></ng-content>',
  styleUrls: [
    '../styles/nebula.css',
    '../components/ui/ui.css'
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { 'data-bee-template': 'nebula' }
})
export class BeeNebulaLayoutComponent {}
