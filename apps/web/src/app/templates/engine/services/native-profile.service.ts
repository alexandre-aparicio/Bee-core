import { Injectable } from '@angular/core';

export interface BeeAccountProfile {
  account: { id: string; email: string; enabled: boolean; createdAt?: string };
  identity: {
    id: string;
    type: 'person';
    displayName: string;
    person: { legalFirstName?: string; legalLastName?: string; preferredName?: string };
  };
}

export interface BeeProfilePersonalData {
  legalFirstName: string;
  legalLastName: string;
  preferredName: string;
}

/** Shared Profile API contract for every visual/interaction variant. */
@Injectable({ providedIn: 'root' })
export class BeeNativeProfileService {
  private async request<T>(accessToken: string, path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers || {});
    headers.set('authorization', 'Bearer ' + accessToken);
    if (init.body) headers.set('content-type', 'application/json');
    const response = await fetch('/api' + path, {
      ...init,
      headers,
      credentials: 'same-origin',
      cache: 'no-store'
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not complete the operation');
    return result as T;
  }

  load(accessToken: string): Promise<BeeAccountProfile> {
    return this.request<BeeAccountProfile>(accessToken, '/accounts/me');
  }

  save(accessToken: string, data: BeeProfilePersonalData): Promise<Partial<BeeAccountProfile>> {
    return this.request<Partial<BeeAccountProfile>>(accessToken, '/accounts/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  }
}
