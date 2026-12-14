import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon?: LucideIcon;
  description?: string;
}

export interface NavGroup {
  heading: string;
  items: NavItem[];
}
