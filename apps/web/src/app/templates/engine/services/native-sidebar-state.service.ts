import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface BeeNativeSidebarState {
  collapsed: boolean;
  mobileOpen: boolean;
}

@Injectable({ providedIn: 'root' })
export class BeeNativeSidebarStateService {
  private readonly stateSubject = new BehaviorSubject<BeeNativeSidebarState>({ collapsed: false, mobileOpen: false });
  readonly state$ = this.stateSubject.asObservable();

  get snapshot(): BeeNativeSidebarState { return this.stateSubject.value; }

  toggle(): void {
    const current = this.snapshot;
    const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
    this.stateSubject.next(mobile
      ? { ...current, mobileOpen: !current.mobileOpen }
      : { collapsed: !current.collapsed, mobileOpen: false });
  }

  closeMobile(): void {
    if (this.snapshot.mobileOpen) this.stateSubject.next({ ...this.snapshot, mobileOpen: false });
  }
}
