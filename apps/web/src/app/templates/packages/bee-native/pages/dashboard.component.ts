import { ChangeDetectionStrategy, Component, ElementRef, HostListener, Input } from '@angular/core';
import type { AppComponent } from '../../../../app.component';

@Component({
  selector: 'bee-template-bee-native-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: '../components/user-dropdown/user-dropdown.component.css',
  template: `
    <div class="tw:flex tw:min-h-screen tw:flex-col tw:bg-white tw:text-slate-900">
      <header class="tw:flex tw:h-16 tw:shrink-0 tw:items-center tw:justify-end tw:border-b tw:border-slate-200 tw:px-4 tw:sm:px-6">
        <div class="native-user-dropdown">
          <button
            type="button"
            class="native-user-trigger native-focus tw:flex tw:items-center tw:justify-center tw:rounded-full tw:outline-none tw:ring-offset-2"
            aria-label="Open user menu"
            [attr.aria-expanded]="menuOpen"
            aria-haspopup="menu"
            (click)="toggleMenu()">
            @if (avatarUrl) {
              <img [src]="avatarUrl" [alt]="userName" class="native-avatar tw:h-9 tw:w-9 tw:ring-1 tw:ring-slate-200">
            } @else {
              <span class="native-avatar-fallback tw:h-9 tw:w-9 tw:text-sm tw:ring-1 tw:ring-slate-200">{{ vm.avatarInitials }}</span>
            }
          </button>

          @if (menuOpen) {
            <div class="native-user-panel native-menu tw:py-1" role="menu">
              <div class="native-user-identity native-divider tw:border-b tw:px-4 tw:py-3">
                @if (avatarUrl) {
                  <img [src]="avatarUrl" [alt]="userName" class="native-avatar tw:h-12 tw:w-12 tw:ring-1 tw:ring-slate-200">
                } @else {
                  <span class="native-avatar-fallback tw:h-12 tw:w-12 tw:text-sm">{{ vm.avatarInitials }}</span>
                }
                <div class="tw:min-w-0 tw:flex-1">
                  <p class="tw:truncate tw:text-sm tw:font-semibold tw:text-slate-900">{{ userName }}</p>
                  <p class="native-muted tw:truncate tw:text-xs">{{ vm.signedEmail }}</p>
                </div>
              </div>
              <button type="button" role="menuitem" class="native-menu-item native-user-action tw:px-4 tw:text-sm" (click)="openProfile()">Profile</button>
              <button type="button" role="menuitem" class="native-menu-item native-user-action native-user-action--danger tw:px-4 tw:text-sm" (click)="signOut()">Sign out</button>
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
