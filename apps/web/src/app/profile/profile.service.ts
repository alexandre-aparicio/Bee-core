import { Injectable } from '@angular/core';

export interface BeeAccountIdentity {
  displayName?: string;
  person?: {
    preferredName?: string;
    legalFirstName?: string;
    legalLastName?: string;
  };
}

export interface BeeAccountProfile {
  identity?: BeeAccountIdentity;
  account: {
    id?: string;
    email?: string;
    enabled?: boolean;
    status?: string;
    createdAt?: string | Date;
  };
}

export interface BeeProfileNameChanges {
  legalFirstName: string;
  legalLastName: string;
  preferredName: string;
}

/**
 * Shared account-profile data and persistence for every dashboard template.
 * Templates own presentation only; this service owns the API contract,
 * validation, request de-duplication, and the per-session profile cache.
 */
@Injectable({ providedIn: 'root' })
export class BeeProfileService {
  private readonly cache = new Map<string, BeeAccountProfile>();
  private readonly pending = new Map<string, Promise<BeeAccountProfile>>();

  async load(accessToken: string): Promise<BeeAccountProfile> {
    const token = accessToken.trim();
    if (!token) throw new Error('No active session.');

    const cached = this.cache.get(token);
    if (cached) return cached;

    const existing = this.pending.get(token);
    if (existing) return existing;

    const request = (async () => {
      const response = await fetch('/api/accounts/me', {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { authorization: 'Bearer ' + token }
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load your profile.');
      const profile = result as BeeAccountProfile;
      this.cache.set(token, profile);
      return profile;
    })();

    this.pending.set(token, request);
    try {
      return await request;
    } finally {
      if (this.pending.get(token) === request) this.pending.delete(token);
    }
  }

  async save(accessToken: string, changes: BeeProfileNameChanges): Promise<BeeAccountProfile> {
    const token = accessToken.trim();
    if (!token) throw new Error('No active session.');
    if (![changes.legalFirstName, changes.legalLastName, changes.preferredName].some(value => value.trim())) {
      throw new Error('Enter at least one valid name.');
    }

    const response = await fetch('/api/accounts/me/profile', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify({
        legalFirstName: changes.legalFirstName,
        legalLastName: changes.legalLastName,
        preferredName: changes.preferredName
      })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to save your profile.');

    const current = this.cache.get(token) || { account: {} };
    const updated: BeeAccountProfile = result.identity
      ? { ...current, identity: { ...current.identity, ...result.identity } }
      : current;
    this.cache.set(token, updated);
    return updated;
  }

  invalidate(accessToken?: string): void {
    if (accessToken) this.cache.delete(accessToken.trim());
    else this.cache.clear();
  }
}
