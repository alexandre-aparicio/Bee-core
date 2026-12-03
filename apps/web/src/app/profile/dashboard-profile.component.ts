import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BeeIconComponent } from '../core/icons/bee-icon.component';

type AccountProfile = {
  account: { id: string; email: string; enabled: boolean; createdAt?: string };
  identity: {
    id: string;
    type: 'person';
    displayName: string;
    person: { legalFirstName?: string; legalLastName?: string; preferredName?: string };
  };
};

@Component({
  selector: 'bee-dashboard-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, BeeIconComponent],
  templateUrl: './dashboard-profile.component.html',
  styleUrl: './dashboard-profile.component.css'
})
export class BeeDashboardProfileComponent implements OnChanges {
  constructor(private readonly changeDetector: ChangeDetectorRef) {}
  @Input({ required: true }) accessToken = '';
  @Input({ required: true }) tenantId = '';
  @Input() workspaceName = '';
  @Input() workspaceRole = '';

  profile: AccountProfile | null = null;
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

  private async request(path: string, init: RequestInit = {}): Promise<any> {
    const headers = new Headers(init.headers || {});
    headers.set('authorization', 'Bearer ' + this.accessToken);
    if (init.body) headers.set('content-type', 'application/json');
    const response = await fetch('/api' + path, { ...init, headers, credentials: 'same-origin', cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'No se pudo completar la operación');
    return result;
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
      const result = await this.request('/accounts/me');
      if (revision !== this.requestRevision) return;
      this.profile = result as AccountProfile;
      this.legalFirstName = result.identity?.person?.legalFirstName || '';
      this.legalLastName = result.identity?.person?.legalLastName || '';
      this.preferredName = result.identity?.person?.preferredName || '';
    } catch (error) {
      if (revision === this.requestRevision) this.error = error instanceof Error ? error.message : 'No se pudo cargar tu perfil.';
    } finally {
      if (revision === this.requestRevision) {
        this.loading = false;
        // The dashboard can run with eager/zoneless change detection. Explicitly
        // publish the settled request state so the spinner cannot remain visible.
        this.changeDetector.detectChanges();
      }
    }
  }

  async saveProfile(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy || !this.profile) return;
    if (![this.legalFirstName, this.legalLastName, this.preferredName].some(value => value.trim())) {
      this.error = 'Introduce al menos un nombre válido.';
      return;
    }
    this.busy = true;
    this.error = '';
    this.success = '';
    try {
      const result = await this.request('/accounts/me/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          legalFirstName: this.legalFirstName,
          legalLastName: this.legalLastName,
          preferredName: this.preferredName
        })
      });
      if (this.profile) {
        this.profile = {
          ...this.profile,
          identity: { ...this.profile.identity, ...result.identity }
        };
      }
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
