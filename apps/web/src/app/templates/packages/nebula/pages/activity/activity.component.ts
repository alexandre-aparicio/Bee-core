import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'nebula-activity-page',
  standalone: true,
  templateUrl: './activity.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class BeeNebulaActivityComponent {}
