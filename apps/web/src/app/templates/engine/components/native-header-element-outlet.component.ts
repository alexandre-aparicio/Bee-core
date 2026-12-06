import { ChangeDetectionStrategy, Component, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild, ViewContainerRef } from '@angular/core';
import type { ComponentRef, Type } from '@angular/core';
import { nativeHeaderSlotDefinition } from '../native-element.registry';
import type { BeeNativeHeaderContext, BeeNativeHeaderOutletCallbacks, BeeNativeTemplateElementId } from '../native-element.registry';
import type { BeeTemplateHeaderElementConfig } from '../header-config.types';

@Component({
  selector: 'bee-native-header-element-outlet',
  standalone: true,
  template: '<ng-container #host></ng-container>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BeeNativeHeaderElementOutletComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) element!: BeeNativeTemplateElementId;
  @Input() group = '';
  @Input() config: BeeTemplateHeaderElementConfig = {};
  @Input({ required: true }) context!: BeeNativeHeaderContext;
  @Input() open = false;
  @Input({ required: true }) callbacks!: BeeNativeHeaderOutletCallbacks;

  @ViewChild('host', { read: ViewContainerRef, static: true }) private host!: ViewContainerRef;
  private componentRef?: ComponentRef<unknown>;
  private componentType?: Type<unknown>;
  private outputSubscriptions: Array<{ unsubscribe(): void }> = [];

  ngOnChanges(_changes: SimpleChanges): void {
    const definition = nativeHeaderSlotDefinition(this.element);
    if (!definition) {
      this.destroyComponent();
      return;
    }
    if (!this.componentRef || this.componentType !== definition.component) {
      this.destroyComponent();
      this.componentType = definition.component;
      this.componentRef = this.host.createComponent(definition.component);
      const instance = this.componentRef.instance as Record<string, unknown>;
      for (const [outputName, action] of Object.entries(definition.outputs)) {
        const output = instance[outputName] as { subscribe?: (callback: (value: unknown) => void) => { unsubscribe(): void } } | undefined;
        if (typeof output?.subscribe !== 'function') continue;
        this.outputSubscriptions.push(output.subscribe(value => this.dispatch(action, value)));
      }
    }
    if (this.componentRef) {
      const inputs = definition.inputs(this.context, this.config, this.open);
      for (const [name, value] of Object.entries(inputs)) this.componentRef.setInput(name, value);
      this.componentRef.changeDetectorRef.markForCheck();
    }
  }

  ngOnDestroy(): void {
    this.destroyComponent();
  }

  private dispatch(action: string, value: unknown): void {
    switch (action) {
      case 'toggle-group': this.callbacks.toggleGroup(this.group); break;
      case 'close-group': this.callbacks.closeGroup(this.group); break;
      case 'route': if (typeof value === 'string') this.callbacks.routeRequested(value); break;
      case 'logout': this.callbacks.logout(); break;
      case 'unread-count': if (typeof value === 'number') this.callbacks.unreadCountChange(value); break;
      case 'notification-selected': this.callbacks.notificationSelected(value); break;
    }
  }

  private destroyComponent(): void {
    for (const subscription of this.outputSubscriptions) subscription.unsubscribe();
    this.outputSubscriptions = [];
    this.componentRef?.destroy();
    this.componentRef = undefined;
    this.componentType = undefined;
    this.host?.clear();
  }
}
