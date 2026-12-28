import { SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Typography from '@mui/material/Typography';
import { RouteConfig, RouteRegistration, SidebarEntry } from './types';

/**
 * 创建占位组件
 */
export const createSectionComponent = (t: any, title: string, message: string) => () =>
  (
    <SectionBox title={title} textAlign="center" paddingTop={2}>
      <Typography>{t(message)}</Typography>
    </SectionBox>
  );

/**
 * 创建单路由注册
 */
export const createRouteRegistration = (
  sidebarConfig: Omit<SidebarEntry, 'label'> & { label: (t: any) => string },
  routesConfig: Omit<RouteConfig, 'component'> & { component: (t: any) => React.ReactNode }
): ((t: any) => RouteRegistration) => {
  return (t: any): RouteRegistration => ({
    sidebar: { ...sidebarConfig, label: sidebarConfig.label(t) },
    routes: [
      {
        ...routesConfig,
        exact: routesConfig.exact ?? true,
        component: () => routesConfig.component(t),
      },
    ],
  });
};

/**
 * 创建多路由注册
 */
export const createMultiRouteRegistration = (
  sidebarConfig: Omit<SidebarEntry, 'label'> & { label: (t: any) => string },
  routesConfigs: Array<Omit<RouteConfig, 'component'> & { component: (t: any) => React.ReactNode }>
): ((t: any) => RouteRegistration) => {
  return (t: any): RouteRegistration => ({
    sidebar: { ...sidebarConfig, label: sidebarConfig.label(t) },
    routes: routesConfigs.map(route => ({
      ...route,
      exact: route.exact ?? true,
      component: () => route.component(t),
    })),
  });
};
