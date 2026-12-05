import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'native-activity-page',
  standalone: true,
  templateUrl: './activity.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class BeeNativeActivityComponent {}
