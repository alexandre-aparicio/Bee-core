import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import type { BeeTemplateHeaderMenuItem } from '../header-config.types';

@Component({selector:'bee-native-user-dropdown-slide',standalone:true,imports:[CommonModule],changeDetection:ChangeDetectionStrategy.OnPush,
 template:`
 <nav class="bee-native-user-menu bee-native-user-menu--slide tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-[302px] tw:overflow-hidden tw:rounded tw:border tw:border-slate-300 tw:bg-slate-100 tw:p-2 tw:shadow-md"
 [class.bee-native-user-menu--slide-open]="open" [ngClass]="classes" [attr.aria-hidden]="!open" [attr.inert]="open?null:''" aria-label="User menu" role="menu">
 @if(showIdentity){<div class="tw:mb-2 tw:flex tw:items-center tw:gap-3 tw:border-b tw:border-slate-300 tw:px-3 tw:pb-4 tw:pt-2"><span class="tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-full tw:bg-slate-200 tw:text-xs tw:font-bold">{{initials}}</span><span class="tw:grid tw:min-w-0 tw:gap-1"><strong class="tw:truncate tw:text-sm">{{name}}</strong><small class="tw:truncate tw:text-xs tw:text-slate-500">{{email}}</small></span></div>}
 @for(item of items;track item.id){<a [href]="item.route" (click)="navigate(item.route,$event)" class="tw:flex tw:min-h-10 tw:items-center tw:gap-2 tw:rounded tw:px-3 tw:py-2 tw:text-sm tw:font-semibold tw:text-slate-700 tw:no-underline hover:tw:bg-slate-200" role="menuitem">{{item.label}}</a>}
 <div class="tw:my-2 tw:h-px tw:bg-slate-300"></div>
 <button type="button" class="tw:flex tw:min-h-10 tw:w-full tw:items-center tw:rounded tw:px-3 tw:py-2 tw:text-left tw:text-sm tw:font-semibold tw:text-slate-700 hover:tw:bg-slate-200" role="menuitem" (click)="logout.emit()">Sign Out</button>
 </nav>`,
 styles:[`.bee-native-user-menu--slide{transform:translate3d(calc(100% + 160px),0,0);visibility:hidden;opacity:0;pointer-events:none;transition:transform 500ms ease-in-out,opacity 180ms ease-in-out,visibility 0s linear 500ms;will-change:transform}.bee-native-user-menu--slide-open{transform:translate3d(0,0,0);visibility:visible;opacity:1;pointer-events:auto;transition:transform 500ms ease-in-out,opacity 180ms ease-in-out,visibility 0s}`]
})
export class BeeNativeUserDropdownSlideComponent {
 @Input() open=false;@Input() classes='';@Input() showIdentity=false;@Input() initials='U';@Input() name='User';@Input() email='';@Input() items:ReadonlyArray<BeeTemplateHeaderMenuItem>=[];
 @Output() closed=new EventEmitter<void>();@Output() routeRequested=new EventEmitter<string>();@Output() logout=new EventEmitter<void>();
 constructor(private readonly elementRef:ElementRef<HTMLElement>){}\n @HostListener('document:click',['$event']) closeOutside(event:MouseEvent):void{const target=event.target as HTMLElement;if(this.open&&!this.elementRef.nativeElement.contains(target)&&!target.closest('[data-user-menu-trigger]'))this.closed.emit();}\n @HostListener('document:keydown.escape') closeEscape():void{if(this.open)this.closed.emit();}\n navigate(route:string,event:MouseEvent):void{if(!route||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();this.routeRequested.emit(route);this.closed.emit();}
}