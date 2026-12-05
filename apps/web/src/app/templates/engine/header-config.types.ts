export interface BeeTemplateHeaderElementConfig {
  visible?: boolean;
  icon?: string;
  classes?: string;
}

export interface BeeTemplateHeaderConfig {
  elements: Record<string, BeeTemplateHeaderElementConfig>;
}
