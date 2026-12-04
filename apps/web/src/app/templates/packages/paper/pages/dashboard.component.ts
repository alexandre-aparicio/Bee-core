import { Component, Input, ViewEncapsulation, ChangeDetectionStrategy } from '@angular/core';
import { BeeDashboardPageComponent } from '../../shared/dashboard-page.component';
import { BeePaperDashboardHeaderComponent } from '../components/header.component';
import type { DashboardTemplateContext } from '../../../core/dashboard-template-context';

@Component({
  selector: 'bee-template-paper-page',
  standalone: true,
  imports: [BeeDashboardPageComponent, BeePaperDashboardHeaderComponent],
  template: `
    <bee-template-dashboard-page [vm]="vm" [passSettingsAccessToken]="true" [useProjectedHeader]="true">
      <bee-paper-dashboard-header paper-dashboard-header [vm]="vm"></bee-paper-dashboard-header>
    </bee-template-dashboard-page>
  `,
  styles: [],
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.None,
})
export class BeePaperPageComponent {
  @Input({ required: true }) vm!: DashboardTemplateContext;
}
