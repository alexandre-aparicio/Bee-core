import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { BeeIconComponent } from '../../../../../core/icons/bee-icon.component';
import type { AppComponent } from '../../../../../app.component';

@Component({
  selector: 'nebula-sidebar',
  standalone: true,
  imports: [BeeIconComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './sidebar.component.css',
  templateUrl: './sidebar.component.html'
})
export class BeeNebulaSidebarComponent {
  @Input({ required: true }) vm!: AppComponent;
  @Input() collapsed = false;
}
