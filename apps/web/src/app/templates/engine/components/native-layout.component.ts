import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'bee-native-template-layout',
  standalone: true,
  template: '<main class="tw:min-h-screen tw:w-full"><ng-content></ng-content></main>',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    class: 'bee-native-template-host',
    'data-bee-native-layout': 'true'
  },
})
export class BeeNativeTemplateLayoutComponent {}
