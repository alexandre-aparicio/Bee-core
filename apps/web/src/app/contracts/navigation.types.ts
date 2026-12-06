/**
 * Shared navigation data contract.
 *
 * Core resolves the available destinations and access rules; the template
 * engine consumes this presentation-ready model without depending on the
 * Core navigation service implementation.
 */
export interface BeeCoreNavigationChild {
  id: string;
  label: string;
  icon: string;
  description?: string;
  route?: string;
}

export interface BeeCoreNavigationItem {
  id: string;
  label: string;
  labelKey: string;
  icon: string;
  group: string;
  children: BeeCoreNavigationChild[];
  route?: string;
  /** Core-resolved first destination used when the engine expands this group. */
  defaultChildId?: string;
}

export interface BeeCoreNavigationGroup {
  id: string;
  label: string;
}

export interface BeeCoreSettingsNavigationItem {
  id: string;
  label: string;
  labelKey: string;
  icon: string;
  description: string;
  route: string;
}

/** Core-authorized user-menu destination or action. */
export interface BeeCoreUserMenuItem {
  id: string;
  label: string;
  icon: string;
  route?: string;
  action?: 'logout';
}

/** Complete navigation snapshot consumed by the template engine. */
export interface BeeCoreNavigationModel {
  groups: BeeCoreNavigationGroup[];
  items: BeeCoreNavigationItem[];
}
