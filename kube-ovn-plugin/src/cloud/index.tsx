import { registerRoute, registerSidebarEntry } from '@kinvolk/headlamp-plugin/lib';
import {
  accessControlRegistration,
  networkAccessControlRegistration,
  securityGroupsRegistration,
} from './accessControl';
import {
  baseNetworkRegistration,
  bossRegistration,
  eipAccessPointRegistration,
  eipGroupRegistration,
  testRegistration,
} from './boss';
import {
  cloudServersRegistration,
  computeRegistration,
  devicesRegistration,
  imagesRegistration,
  networkInterfacesRegistration,
  sshKeysRegistration,
} from './compute';
import {
  backendGroupRegistration,
  cloudLabelRegistration,
  edgeRouterRegistration,
  envoyGWRegistration,
  intranetDnsAliasesRegistration,
  loadBalancerRegistration,
  natGatewayRegistration,
  networkingRegistration,
  networkTrafficMirroringRegistration,
  privateNetworkRegistration,
  publicIPRegistration,
  routeTableRegistration,
  subnetVipRegistration,
  vpcRegistration,
} from './networking';
import {
  backupRegistration,
  disksRegistration,
  sharedStorageRegistration,
  storageRegistration,
} from './storage';
import { RouteRegistration } from './types';
import { createSectionComponent } from './utils';

/**
 * 获取所有路由注册信息
 */
const getRouteRegistrations = (t: any): RouteRegistration[] => [
  // Cloud 一级菜单
  {
    sidebar: {
      parent: null,
      name: 'cloud',
      label: t('Cloud'),
      url: '/cloud',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud',
        sidebar: 'cloud',
        name: 'cloud',
        exact: true,
        component: () => {
          const Section = createSectionComponent(t, t('Cloud'), 'This is cloud');
          return <Section />;
        },
      },
    ],
  },
  // Networking 模块（二级 + 三级）
  networkingRegistration(t),
  vpcRegistration(t),
  envoyGWRegistration(t),
  publicIPRegistration(t),
  loadBalancerRegistration(t),
  privateNetworkRegistration(t),
  routeTableRegistration(t),
  natGatewayRegistration(t),
  subnetVipRegistration(t),
  cloudLabelRegistration(t),
  backendGroupRegistration(t),
  // bindEipRegistration(t),
  edgeRouterRegistration(t),
  networkTrafficMirroringRegistration(t),
  intranetDnsAliasesRegistration(t),
  // Compute 模块（二级 + 三级）
  computeRegistration(t),
  cloudServersRegistration(t),
  imagesRegistration(t),
  sshKeysRegistration(t),

  devicesRegistration(t),
  networkInterfacesRegistration(t),
  // Storage 模块（二级 + 三级）
  storageRegistration(t),
  disksRegistration(t),
  backupRegistration(t),
  sharedStorageRegistration(t),
  // Access Control 模块（二级 + 三级）
  accessControlRegistration(t),
  securityGroupsRegistration(t),
  networkAccessControlRegistration(t),
  // BOSS 模块（二级 + 三级）
  bossRegistration(t),
  baseNetworkRegistration(t),
  eipAccessPointRegistration(t),
  eipGroupRegistration(t),
  testRegistration(t),
];

/**
 * 注册云平台相关路由和侧边栏
 */
export default function cloudSidebar(t: any) {
  const registrations = getRouteRegistrations(t);

  registrations.forEach(({ sidebar, routes }) => {
    if (sidebar) {
      registerSidebarEntry(sidebar);
    }

    routes.forEach(route => {
      registerRoute(route);
    });
  });
}
