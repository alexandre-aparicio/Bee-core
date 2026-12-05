import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { AppComponent } from '../../../../../app.component';
import { BeeProfileBaseComponent } from '../../../../core/profile/profile-base.component';
import { BeeProfileController } from '../../../../core/profile/profile-controller';

@Component({
  selector: 'native-profile-page',
  standalone: true,
  imports: [FormsModule, BeeProfileBaseComponent],
  templateUrl: './profile.component.html',
  styleUrl: '../../components/user-dropdown/profile.css',
  styleUrl: './profile.component.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class BeeNativeProfileComponent {
  @Input({ required: true }) vm!: AppComponent;
  @Input({ required: true }) controller!: BeeProfileController;
}
