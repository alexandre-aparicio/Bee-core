import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BeeIconComponent } from '../core/icons/bee-icon.component';
import { BeeProfileService, type BeeAccountProfile } from './profile.service';

@Component({
  selector: 'bee-dashboard-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, BeeIconComponent],
  templateUrl: './dashboard-profile.component.html',
  styleUrl: './dashboard-profile.component.css'
})
export class BeeDashboardProfileComponent implements OnChanges {
  constructor(private readonly changeDetector: ChangeDetectorRef, private readonly profileService: BeeProfileService) {}
  @Input({ required: true }) accessToken = '';
  @Input({ required: true }) tenantId = '';
  @Input() workspaceName = '';
  @Input() workspaceRole = '';

  profile: BeeAccountProfile | null = null;
  legalFirstName = '';
  legalLastName = '';
  preferredName = '';
  loading = true;
  busy = false;
  error = '';
  success = '';
  private requestRevision = 0;

  ngOnChanges(changes: SimpleChanges): void {
    // /accounts/me is account-scoped, not workspace-scoped. Changing workspace
    // must not start a second request or leave an older request controlling the UI.
    if (changes['accessToken']) void this.load();
  }

  async load(): Promise<void> {
    const revision = ++this.requestRevision;
    this.loading = true;
    this.error = '';
    this.success = '';
    this.profile = null;
    if (!this.accessToken) {
      this.loading = false;
      this.error = 'No hay una sesión activa.';
      this.changeDetector.detectChanges();
      return;
    }
    this.changeDetector.detectChanges();
    try {
      const result = await this.profileService.load(this.accessToken);
      if (revision !== this.requestRevision) return;
      this.profile = result;
      this.legalFirstName = result.identity?.person?.legalFirstName || '';
      this.legalLastName = result.identity?.person?.legalLastName || '';
      this.preferredName = result.identity?.person?.preferredName || '';
    } catch (error) {
      if (revision === this.requestRevision) this.error = error instanceof Error ? error.message : 'No se pudo cargar tu perfil.';
    } finally {
      if (revision === this.requestRevision) {
        this.loading = false;
        this.changeDetector.detectChanges();
      }
    }
  }

  async saveProfile(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy || !this.profile) return;
    this.busy = true;
    this.error = '';
    this.success = '';
    try {
      this.profile = await this.profileService.save(this.accessToken, {
        legalFirstName: this.legalFirstName,
        legalLastName: this.legalLastName,
        preferredName: this.preferredName
      });
      this.success = 'Tus datos personales se han actualizado.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo guardar tu perfil.';
    } finally {
      this.busy = false;
    }
  }

  get createdAtLabel(): string {
    const value = this.profile?.account?.createdAt;
    if (!value) return 'No disponible';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'No disponible';
    return new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' }).format(date);
  }

  get displayName(): string {
    return this.profile?.identity?.displayName || this.profile?.account?.email || 'Mi perfil';
  }

  get initials(): string {
    const parts = this.displayName.trim().split(/\s+/).filter(Boolean);
    return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.slice(0, 2) || 'U').toUpperCase();
  }
}
