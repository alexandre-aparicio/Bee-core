import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { AppComponent } from '../../../../../app.component';
import { BeeProfileController } from '../../../../core/profile/profile-controller';
import { BeeProfileService } from '../../../../../profile/profile.service';

@Component({
  selector: 'native-profile-page',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './profile.component.html',
  styleUrl: '../../components/user-dropdown/profile.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class BeeNativeProfileComponent extends BeeProfileController implements OnInit {
  @Input({ required: true }) vm!: AppComponent;

  constructor(profileService: BeeProfileService) {
    super(profileService);
  }

  protected get profileVm(): AppComponent { return this.vm; }

  ngOnInit(): void {
    void this.loadProfile();
  }
}
