import { Component, Input, ViewEncapsulation, ChangeDetectionStrategy } from '@angular/core';
import { BeePaperDashboardPageComponent } from './paper-dashboard-page.component';
import type { AppComponent } from '../../../../app.component';

@Component({
  selector: 'bee-template-paper-page',
  standalone: true,
  imports: [BeePaperDashboardPageComponent],
  template: '<bee-template-paper-dashboard-page [vm]="vm" [passSettingsAccessToken]="true"></bee-template-paper-dashboard-page>',
  styles: [],
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.None,
})
export class BeePaperPageComponent {
  @Input({ required: true }) vm!: AppComponent;
}
