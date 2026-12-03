import { CommonModule } from "@angular/common";
import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { BeeIconComponent } from "../core/icons/bee-icon.component";

type PersonalProfile = {
  person: { id: string; displayName: string; person: { legalFirstName?: string; legalLastName?: string; preferredName?: string } };
  account: { email: string };
  preferences: { locale: "es" | "en"; timeZone: string; emailNotifications: boolean };
};
type PersonalRelationship = {
  id: string; type: string; title?: string; department?: string; validFrom?: string;
  business: { id: string; displayName: string; legalName?: string; tradingName?: string };
};

@Component({
  selector: "bee-personal-area-page",
  standalone: true,
  imports: [CommonModule, FormsModule, BeeIconComponent],
  templateUrl: "./personal-area-page.component.html",
  styleUrl: "./personal-area-page.component.css"
})
export class BeePersonalAreaPageComponent implements OnInit {
  private readonly api = "/api";
  private readonly refreshKey = "bee.personal-area.refresh";
  accessToken = "";
  refreshToken = "";
  accessExpiresAt = 0;
  private refreshPromise: Promise<void> | null = null;
  loading = true;
  busy = false;
  error = "";
  success = "";
  profile: PersonalProfile | null = null;
  relationships: PersonalRelationship[] = [];
  email = "";
  password = "";
  legalFirstName = "";
  legalLastName = "";
  preferredName = "";
  locale: "es" | "en" = "es";
  timeZone = "Europe/Madrid";
  emailNotifications = true;

  ngOnInit(): void { void this.restoreSession(); }

  private setSession(result: any): void {
    this.accessToken = String(result.accessToken || "");
    this.refreshToken = String(result.refreshToken || this.refreshToken || "");
    this.accessExpiresAt = Date.now() + Math.max(60, Number(result.expiresIn) || 1200) * 1000;
    if (this.refreshToken) sessionStorage.setItem(this.refreshKey, this.refreshToken);
  }

  private async restoreSession(): Promise<void> {
    this.loading = true;
    const saved = sessionStorage.getItem(this.refreshKey) || "";
    if (!saved) { this.loading = false; return; }
    this.refreshToken = saved;
    try {
      await this.refreshSession();
      await this.loadPersonalArea();
    } catch {
      this.clearSession();
    } finally { this.loading = false; }
  }

  async signIn(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy) return;
    this.busy = true; this.error = ""; this.success = "";
    try {
      const response = await fetch(this.api + "/auth/login", {
        method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: this.email.trim(), password: this.password, client: "public" })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo iniciar sesión");
      this.setSession(result);
      this.password = "";
      await this.loadPersonalArea();
    } catch (error) {
      this.error = error instanceof Error ? error.message : "No se pudo iniciar sesión";
      this.clearSession(false);
    } finally { this.busy = false; }
  }

  private refreshSession(): Promise<void> {
    if (this.refreshPromise) return this.refreshPromise;
    this.refreshPromise = this.performRefresh()
      .catch(error => { this.clearSession(); throw error; })
      .finally(() => { this.refreshPromise = null; });
    return this.refreshPromise;
  }

  private async performRefresh(): Promise<void> {
    if (!this.refreshToken) throw new Error("La sesión ha caducado. Inicia sesión de nuevo.");
    const response = await fetch(this.api + "/auth/refresh", {
      method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ refreshToken: this.refreshToken })
    });
    const result = await response.json();
    if (!response.ok || !result.accessToken) throw new Error(result.error || "La sesión ha caducado");
    this.setSession(result);
  }

  private async authorizedFetch(path: string, init: RequestInit = {}): Promise<any> {
    if (!this.accessToken || this.accessExpiresAt <= Date.now() + 30000) await this.refreshSession();
    const headers = new Headers(init.headers || {});
    headers.set("authorization", "Bearer " + this.accessToken);
    if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
    let response = await fetch(this.api + path, { ...init, headers, credentials: "same-origin" });
    if (response.status === 401) {
      await this.refreshSession();
      headers.set("authorization", "Bearer " + this.accessToken);
      response = await fetch(this.api + path, { ...init, headers, credentials: "same-origin" });
    }
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "No se pudo completar la operación");
    return result;
  }

  private async loadPersonalArea(): Promise<void> {
    const [profile, relationships] = await Promise.all([
      this.authorizedFetch("/personal-area/me"),
      this.authorizedFetch("/personal-area/relationships")
    ]);
    this.profile = profile;
    this.relationships = Array.isArray(relationships.relationships) ? relationships.relationships : [];
    this.email = profile.account?.email || this.email;
    this.legalFirstName = profile.person?.person?.legalFirstName || "";
    this.legalLastName = profile.person?.person?.legalLastName || "";
    this.preferredName = profile.person?.person?.preferredName || "";
    this.locale = profile.preferences?.locale === "en" ? "en" : "es";
    this.timeZone = profile.preferences?.timeZone || "Europe/Madrid";
    this.emailNotifications = profile.preferences?.emailNotifications !== false;
  }

  async saveProfile(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy) return;
    this.busy = true; this.error = ""; this.success = "";
    try {
      const result = await this.authorizedFetch("/personal-area/profile", {
        method: "PATCH",
        body: JSON.stringify({ legalFirstName: this.legalFirstName, legalLastName: this.legalLastName, preferredName: this.preferredName })
      });
      if (this.profile) this.profile = { ...this.profile, person: { ...this.profile.person, ...result.person } };
      this.success = "Perfil actualizado";
    } catch (error) { this.error = error instanceof Error ? error.message : "No se pudo guardar el perfil"; }
    finally { this.busy = false; }
  }

  async savePreferences(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy) return;
    this.busy = true; this.error = ""; this.success = "";
    try {
      const result = await this.authorizedFetch("/personal-area/preferences", {
        method: "PATCH",
        body: JSON.stringify({ locale: this.locale, timeZone: this.timeZone, emailNotifications: this.emailNotifications })
      });
      if (this.profile) this.profile = { ...this.profile, preferences: result.preferences };
      this.success = "Preferencias guardadas";
    } catch (error) { this.error = error instanceof Error ? error.message : "No se pudieron guardar las preferencias"; }
    finally { this.busy = false; }
  }

  async logout(): Promise<void> {
    try {
      if (this.accessToken) await fetch(this.api + "/auth/logout", {
        method: "POST", credentials: "same-origin",
        headers: { "content-type": "application/json", authorization: "Bearer " + this.accessToken },
        body: JSON.stringify({ refreshToken: this.refreshToken })
      });
    } finally { this.clearSession(); }
  }

  private clearSession(clearMessage = true): void {
    sessionStorage.removeItem(this.refreshKey);
    this.accessToken = ""; this.refreshToken = ""; this.accessExpiresAt = 0;
    this.profile = null; this.relationships = [];
    if (clearMessage) this.success = "";
  }

  relationshipLabel(type: string): string {
    const labels: Record<string, string> = { employment: "Empleado/a", representative: "Representante", commercial_contact: "Contacto comercial", contact_person: "Persona de contacto", owner: "Titular" };
    return labels[type] || type;
  }
}
