import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'bee-native-template-layout',
  standalone: true,
  template: '<main class="tw:min-h-screen tw:w-full"><ng-content></ng-content></main>',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: {
    class: 'bee-template-package-host bee-template-package-host--rounded-avatar',
    'data-bee-template': 'rounded-avatar'
  },
})
export class BeeNativeTemplateLayoutComponent {}
