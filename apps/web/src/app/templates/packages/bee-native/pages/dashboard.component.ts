import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Input } from '@angular/core';
import type { AppComponent } from '../../../../app.component';

@Component({
  selector: 'bee-template-bee-native-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="tw:flex tw:min-h-screen tw:flex-col tw:bg-white tw:text-slate-900">
      <header class="tw:flex tw:h-16 tw:shrink-0 tw:items-center tw:justify-end tw:border-b tw:border-slate-200 tw:px-4 tw:sm:px-6">
        <div class="tw:relative">
          <button
            type="button"
            class="tw:flex tw:items-center tw:justify-center tw:rounded-full tw:outline-none tw:ring-offset-2 tw:focus-visible:ring-2 tw:focus-visible:ring-slate-400"
            aria-label="Open user menu"
            [attr.aria-expanded]="menuOpen"
            aria-haspopup="menu"
            (click)="toggleMenu()">
            @if (avatarUrl) {
              <img [src]="avatarUrl" [alt]="userName" class="tw:h-9 tw:w-9 tw:rounded-full tw:object-cover tw:ring-1 tw:ring-slate-200">
            } @else {
              <span class="tw:flex tw:h-9 tw:w-9 tw:items-center tw:justify-center tw:rounded-full tw:bg-slate-100 tw:text-sm tw:font-semibold tw:text-slate-700 tw:ring-1 tw:ring-slate-200">{{ vm.avatarInitials }}</span>
            }
          </button>

          @if (menuOpen) {
            <div class="tw:absolute tw:right-0 tw:top-12 tw:z-50 tw:w-64 tw:overflow-hidden tw:rounded-xl tw:border tw:border-slate-200 tw:bg-white tw:py-1 tw:shadow-xl" role="menu">
              <div class="tw:border-b tw:border-slate-100 tw:px-4 tw:py-3">
                <p class="tw:truncate tw:text-sm tw:font-semibold tw:text-slate-900">{{ userName }}</p>
                <p class="tw:truncate tw:text-xs tw:text-slate-500">{{ vm.signedEmail }}</p>
              </div>
              <button type="button" role="menuitem" class="tw:block tw:w-full tw:px-4 tw:py-2.5 tw:text-left tw:text-sm tw:text-slate-700 tw:hover:bg-slate-50" (click)="openProfile()">Profile</button>
              <button type="button" role="menuitem" class="tw:block tw:w-full tw:px-4 tw:py-2.5 tw:text-left tw:text-sm tw:text-red-600 tw:hover:bg-red-50" (click)="signOut()">Sign out</button>
            </div>
          }
        </div>
      </header>
      <main class="tw:min-h-0 tw:flex-1"></main>
    </div>
  `
})
export class BeeNativePageComponent {
  @Input({ required: true }) vm!: AppComponent;
  menuOpen = false;

  constructor(private readonly element: ElementRef<HTMLElement>) {}

  get avatarUrl(): string {
    const user = this.vm.auth?.user;
    return user?.avatarUrl || user?.avatar_url || user?.photoUrl || user?.imageUrl || '';
  }

  get userName(): string {
    return this.vm.auth?.user?.name || this.vm.auth?.user?.displayName || this.vm.firstName;
  }

  toggleMenu(): void { this.menuOpen = !this.menuOpen; }

  openProfile(): void {
    this.menuOpen = false;
    this.vm.navigateSection('profile');
  }

  signOut(): void {
    this.menuOpen = false;
    this.vm.logout();
  }

  @HostListener('document:click', ['$event'])
  closeOnOutsideClick(event: MouseEvent): void {
    if (this.menuOpen && !this.element.nativeElement.contains(event.target as Node)) this.menuOpen = false;
  }

  @HostListener('document:keydown.escape')
  closeOnEscape(): void { this.menuOpen = false; }
}
