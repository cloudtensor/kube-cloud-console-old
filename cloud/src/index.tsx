// 云资源管理插件 - 入口文件

import React from 'react';
import {
  registerRoute,
  registerSidebarEntry,
} from '@kinvolk/headlamp-plugin/lib';
import { ROUTES } from './constants';

// 导入各模块组件
import { VPCList } from './components/networking/vpc/VPCList';
import { SubnetList } from './components/networking/subnet/SubnetList';
import { EIPList } from './components/networking/eip/EIPList';
import { EIPGroupList } from './components/networking/eipGroup/EIPGroupList';
import { SecurityGroupList } from './components/accessControl/securityGroup/SecurityGroupList';
import { ServerList } from './components/compute/server/ServerList';
import { DiskList } from './components/storage/disk/DiskList';

// 云平台首页组件
const CloudPortalHome: React.FC = () => {
  return React.createElement('div', { style: { padding: '24px' } },
    React.createElement('h1', null, '云资源管理门户'),
    React.createElement('p', null, '欢迎使用 Kube-OVN 云资源管理插件')
  );
};

// 模块首页组件
const ModuleHomeComponent: React.FC<{ title: string; description: string }> = ({ title, description }) => {
  return React.createElement('div', { style: { padding: '24px' } },
    React.createElement('h2', null, title),
    React.createElement('p', null, description)
  );
};

// ============================================
// 直接注册所有侧边栏菜单和路由
// ============================================

console.log('[Cloud Portal] Starting registration...');

// 1. 云平台一级菜单
registerSidebarEntry({
  parent: null,
  name: 'cloud-portal',
  label: '云平台',
  url: ROUTES.ROOT,
  icon: 'mdi:cloud',
});

registerRoute({
  path: ROUTES.ROOT,
  sidebar: 'cloud-portal',
  name: 'cloudPortal',
  exact: true,
  component: () => React.createElement(CloudPortalHome),
});

// 2. 网络模块（二级菜单）
registerSidebarEntry({
  parent: 'cloud-portal',
  name: 'networking',
  label: '网络',
  url: '/cloud-portal/networking',
  icon: 'mdi:lan',
});

registerRoute({
  path: '/cloud-portal/networking',
  sidebar: 'networking',
  name: 'networkingRoute',
  exact: true,
  component: () => React.createElement(ModuleHomeComponent, { title: '网络', description: '网络模块首页' }),
});

// 3. VPC 网络（三级菜单）
registerSidebarEntry({
  parent: 'networking',
  name: 'vpc',
  label: 'VPC 网络',
  url: ROUTES.VPC,
  icon: 'mdi:cloud-outline',
});

registerRoute({
  path: ROUTES.VPC,
  sidebar: 'vpc',
  name: 'vpcRoute',
  exact: true,
  component: () => React.createElement(VPCList),
});

// 4. 私有网络（三级菜单）
registerSidebarEntry({
  parent: 'networking',
  name: 'subnet',
  label: '私有网络',
  url: ROUTES.SUBNET,
  icon: 'mdi:lan-connect',
});

registerRoute({
  path: ROUTES.SUBNET,
  sidebar: 'subnet',
  name: 'subnetRoute',
  exact: true,
  component: () => React.createElement(SubnetList),
});

// 5. 公网 IP（三级菜单）
registerSidebarEntry({
  parent: 'networking',
  name: 'eip',
  label: '公网 IP',
  url: ROUTES.EIP,
  icon: 'mdi:ip-network',
});

registerRoute({
  path: ROUTES.EIP,
  sidebar: 'eip',
  name: 'eipRoute',
  exact: true,
  component: () => React.createElement(EIPList),
});

// 6. 计算模块（二级菜单）
registerSidebarEntry({
  parent: 'cloud-portal',
  name: 'compute',
  label: '计算',
  url: '/cloud-portal/compute',
  icon: 'mdi:desktop-classic',
});

registerRoute({
  path: '/cloud-portal/compute',
  sidebar: 'compute',
  name: 'computeRoute',
  exact: true,
  component: () => React.createElement(ModuleHomeComponent, { title: '计算', description: '计算模块首页' }),
});

// 7. 云服务器（三级菜单）
registerSidebarEntry({
  parent: 'compute',
  name: 'servers',
  label: '云服务器',
  url: ROUTES.SERVER,
  icon: 'mdi:server',
});

registerRoute({
  path: ROUTES.SERVER,
  sidebar: 'servers',
  name: 'serversRoute',
  exact: true,
  component: () => React.createElement(ServerList),
});

// 8. 存储模块（二级菜单）
registerSidebarEntry({
  parent: 'cloud-portal',
  name: 'storage',
  label: '存储',
  url: '/cloud-portal/storage',
  icon: 'mdi:harddisk',
});

registerRoute({
  path: '/cloud-portal/storage',
  sidebar: 'storage',
  name: 'storageRoute',
  exact: true,
  component: () => React.createElement(ModuleHomeComponent, { title: '存储', description: '存储模块首页' }),
});

// 9. 硬盘（三级菜单）
registerSidebarEntry({
  parent: 'storage',
  name: 'disks',
  label: '硬盘',
  url: ROUTES.DISK,
  icon: 'mdi:harddisk-plus',
});

registerRoute({
  path: ROUTES.DISK,
  sidebar: 'disks',
  name: 'disksRoute',
  exact: true,
  component: () => React.createElement(DiskList),
});

// 10. 访问控制模块（二级菜单）
registerSidebarEntry({
  parent: 'cloud-portal',
  name: 'accessControl',
  label: '访问控制',
  url: '/cloud-portal/accessControl',
  icon: 'mdi:shield-account',
});

registerRoute({
  path: '/cloud-portal/accessControl',
  sidebar: 'accessControl',
  name: 'accessControlRoute',
  exact: true,
  component: () => React.createElement(ModuleHomeComponent, { title: '访问控制', description: '访问控制模块首页' }),
});

// 11. 安全组（三级菜单）
registerSidebarEntry({
  parent: 'accessControl',
  name: 'securityGroups',
  label: '安全组',
  url: ROUTES.SECURITY_GROUP,
  icon: 'mdi:shield',
});

registerRoute({
  path: ROUTES.SECURITY_GROUP,
  sidebar: 'securityGroups',
  name: 'securityGroupsRoute',
  exact: true,
  component: () => React.createElement(SecurityGroupList),
});

// 12. BOSS 管理模块（二级菜单）
registerSidebarEntry({
  parent: 'cloud-portal',
  name: 'boss',
  label: 'BOSS 管理',
  url: '/cloud-portal/boss',
  icon: 'mdi:cloud-tags',
});

registerRoute({
  path: '/cloud-portal/boss',
  sidebar: 'boss',
  name: 'bossRoute',
  exact: true,
  component: () => React.createElement(ModuleHomeComponent, { title: 'BOSS 管理', description: 'BOSS 管理模块首页' }),
});

// 13. EIP 组（三级菜单）
registerSidebarEntry({
  parent: 'boss',
  name: 'eipGroups',
  label: 'EIP 组',
  url: ROUTES.EIP_GROUP,
  icon: 'mdi:ip-network-outline',
});

registerRoute({
  path: ROUTES.EIP_GROUP,
  sidebar: 'eipGroups',
  name: 'eipGroupsRoute',
  exact: true,
  component: () => React.createElement(EIPGroupList),
});

console.log('[Cloud Portal] Registration completed!');
