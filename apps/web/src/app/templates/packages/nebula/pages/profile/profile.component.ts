import { ChangeDetectionStrategy, Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { AppComponent } from '../../../../../app.component';
import { BeeProfileBaseComponent } from '../../../../core/profile/profile-base.component';
import { BeeProfileController } from '../../../../core/profile/profile-controller';
import { BeeProfileService } from '../../../../../profile/profile.service';

@Component({
  selector: 'nebula-profile-page',
  standalone: true,
  imports: [FormsModule, BeeProfileBaseComponent],
  templateUrl: './profile.component.html',
  styleUrl: '../../components/user-dropdown/profile.css',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class BeeNebulaProfileComponent extends BeeProfileController implements OnInit {
  @Input({ required: true }) vm!: AppComponent;

  constructor(profileService: BeeProfileService) {
    super(profileService);
  }

  protected get profileVm(): AppComponent { return this.vm; }

  ngOnInit(): void {
    void this.loadProfile();
  }
}
