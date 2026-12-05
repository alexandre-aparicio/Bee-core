import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import type { AppComponent } from '../../../../../app.component';

@Component({
  selector: 'nebula-account-settings-page',
  standalone: true,
  templateUrl: './account-settings.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class BeeNebulaAccountSettingsComponent {
  @Input({ required: true }) vm!: AppComponent;
  @Input({ required: true }) userName = '';
}
