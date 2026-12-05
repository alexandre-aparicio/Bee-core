import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import type { AppComponent } from '../../../../app.component';
import { BeeNebulaSidebarComponent } from '../components/sidebar/sidebar.component';
import { BeeNebulaHeaderComponent } from '../components/header/header.component';
import { BeeNebulaProfileComponent } from './profile/profile.component';
import { BeeNebulaAccountSettingsComponent } from './account-settings/account-settings.component';
import { BeeNebulaActivityComponent } from './activity/activity.component';

@Component({
  selector: 'bee-template-nebula-page',
  standalone: true,
  imports: [
    BeeNebulaSidebarComponent,
    BeeNebulaHeaderComponent,
    BeeNebulaProfileComponent,
    BeeNebulaAccountSettingsComponent,
    BeeNebulaActivityComponent
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './dashboard.component.html'
})
export class BeeNebulaPageComponent {
  @Input({ required: true }) vm!: AppComponent;
  sidebarCollapsed = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  get currentPage(): string {
    if (this.vm.path === '/dashboard/account-settings') return 'account-settings';
    if (this.vm.path === '/dashboard/activity') return 'activity';
    return 'dashboard';
  }
}
