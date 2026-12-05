import { Injectable } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { BehaviorSubject, filter } from 'rxjs';

export interface BeeNativeSidebarState {
  collapsed: boolean;
  mobileOpen: boolean;
}

@Injectable({ providedIn: 'root' })
export class BeeNativeSidebarStateService {
  private readonly stateSubject = new BehaviorSubject<BeeNativeSidebarState>({ collapsed: false, mobileOpen: false });
  readonly state$ = this.stateSubject.asObservable();

  constructor(router: Router) {
    router.events.pipe(
      filter((event): event is NavigationStart => event instanceof NavigationStart)
    ).subscribe(() => this.closeMobile());
  }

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
