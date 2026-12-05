import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { AppComponent } from '../../../../../app.component';
import { BeeProfileController } from '../../../../core/profile/profile-controller';

@Component({
  selector: 'native-profile-page',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './profile.component.html',
  styleUrl: '../../components/user-dropdown/profile.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class BeeNativeProfileComponent {
  @Input({ required: true }) vm!: AppComponent;
  @Input({ required: true }) controller!: BeeProfileController;
}
