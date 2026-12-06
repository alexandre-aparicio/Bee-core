import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import type { BeeTemplatePageHeaderConfig } from '../page-header-config.types';
import { DEFAULT_PAGE_HEADER_CONFIG } from '../page-header-config.types';
import type { BeeNativePageHeaderContext } from '../native-page-header-element.registry';
import { nativePageHeaderElementDefinition } from '../native-page-header-element.registry';

@Component({
  selector: 'bee-native-page-header-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="tw:mb-8 tw:flex tw:flex-col tw:gap-3">
      <ng-content />
    </header>
  `,
})
export class BeeNativePageHeaderContainerComponent {}

@Component({
  selector: 'bee-native-page-header',
  standalone: true,
  imports: [CommonModule, BeeNativePageHeaderContainerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (hasElements) {
      <bee-native-page-header-container>
        @if (breadcrumbComponent) {
          <ng-container *ngComponentOutlet="breadcrumbComponent; inputs: breadcrumbInputs"></ng-container>
        }
        @if (headingComponent) {
          <ng-container *ngComponentOutlet="headingComponent; inputs: headingInputs"></ng-container>
        }
      </bee-native-page-header-container>
    }
  `,
})
export class BeeNativePageHeaderComponent {
  @Input({ required: true }) page!: BeeNativePageHeaderContext;
  @Input() config: BeeTemplatePageHeaderConfig = DEFAULT_PAGE_HEADER_CONFIG;

  get hasElements(): boolean {
    return Boolean(this.config.elements.breadcrumb || this.config.elements.heading);
  }

  get breadcrumbComponent() {
    const id = this.config.elements.breadcrumb;
    return id ? nativePageHeaderElementDefinition(id).component : null;
  }

  get breadcrumbInputs(): Record<string, unknown> {
    const id = this.config.elements.breadcrumb;
    return id ? nativePageHeaderElementDefinition(id).inputs(this.page) : {};
  }

  get headingComponent() {
    const id = this.config.elements.heading;
    return id ? nativePageHeaderElementDefinition(id).component : null;
  }

  get headingInputs(): Record<string, unknown> {
    const id = this.config.elements.heading;
    return id ? nativePageHeaderElementDefinition(id).inputs(this.page) : {};
  }
}
