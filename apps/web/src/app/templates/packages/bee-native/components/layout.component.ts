import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'bee-template-bee-native-layout',
  standalone: true,
  template: '<ng-content></ng-content>',
  styleUrl: '../styles/native.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { 'data-bee-template': 'bee-native' }
})
export class BeeNativeLayoutComponent {}
