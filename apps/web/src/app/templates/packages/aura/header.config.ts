import type { BeeTemplateHeaderConfig } from '../../engine/header-config.types';

export const AURA_HEADER_CONFIG: BeeTemplateHeaderConfig = {
  composition: 'header-sidebar-toggle',
  slots: {
    right: [
      {
        id: 'notifications',
        elements: [
          { element: 'notification-bell', group: 'notifications' },
          { element: 'notification-dropdown', group: 'notifications' }
        ]
      },
      {
        id: 'fullscreen',
        elements: [{ element: 'header-fullscreen-toggle' }]
      },
      {
        id: 'user-menu',
        elements: [
          { element: 'user-avatar-identity', group: 'user-menu' },
          {
            element: 'user-dropdown-slide',
            group: 'user-menu',
            config: {
              showIdentity: true,
              presentation: {
                root: 'tw:absolute tw:right-0 tw:top-full tw:z-50 tw:mt-2 tw:w-[302px] tw:overflow-hidden tw:rounded-lg tw:border tw:border-slate-200 tw:bg-white tw:p-2 tw:text-slate-900 tw:shadow-sm tw:transition-all tw:duration-500 tw:ease-in-out tw:motion-reduce:duration-0 tw:dark:border-slate-700 tw:dark:bg-slate-900 tw:dark:text-slate-100',
                open: 'tw:translate-x-0 tw:visible tw:opacity-100 tw:pointer-events-auto',
                closed: 'tw:translate-x-full tw:invisible tw:opacity-0 tw:pointer-events-none',
                identity: 'tw:mb-2 tw:flex tw:items-center tw:gap-3 tw:border-b tw:border-slate-200 tw:px-3 tw:pb-4 tw:pt-2 tw:dark:border-slate-700',
                identityContent: 'tw:grid tw:min-w-0 tw:gap-1',
                avatar: 'tw:grid tw:size-10 tw:shrink-0 tw:place-items-center tw:rounded-full tw:bg-slate-100 tw:text-xs tw:font-bold tw:text-slate-700 tw:dark:bg-slate-800 tw:dark:text-slate-200',
                name: 'tw:block tw:truncate tw:text-sm tw:font-semibold',
                email: 'tw:block tw:truncate tw:text-xs tw:text-slate-500 tw:dark:text-slate-400',
                item: 'tw:flex tw:min-h-10 tw:w-full tw:items-center tw:gap-3 tw:rounded-lg tw:border-0 tw:bg-transparent tw:px-3 tw:py-2 tw:text-left tw:text-sm tw:font-semibold tw:text-slate-700 tw:no-underline tw:transition-colors hover:tw:bg-slate-50 tw:dark:text-slate-200 tw:dark:hover:bg-slate-800 focus-visible:tw:outline-none focus-visible:tw:ring-2 focus-visible:tw:ring-blue-600 active:tw:bg-slate-100 tw:dark:active:bg-slate-700',
                iconSize: '16px'
              },
              menuItemIds: ['profile', 'tenant-profile', 'sign-out'],
              menuIcons: {
                profile: 'id-card',
                'account-settings': 'sliders-horizontal',
                'activity-log': 'chart-no-axes-combined'
              },
              logoutIcon: 'door-open'
            }
          }
        ]
      }
    ]
  }
};
