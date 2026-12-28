export interface SidebarEntry {
  parent: string | null;
  name: string;
  label: string;
  url: string;
  icon?: string;
}

export interface RouteConfig {
  path: string;
  sidebar: string;
  name: string;
  exact: boolean;
  component: () => React.ReactNode;
}

export interface RouteRegistration {
  sidebar?: SidebarEntry;
  routes: RouteConfig[];
}
