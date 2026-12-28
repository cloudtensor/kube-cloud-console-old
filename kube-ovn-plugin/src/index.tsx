/*
 * Copyright 2025 The Kubernetes Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {
  registerAppBarAction,
  registerRouteFilter,
  registerSidebarEntryFilter,
  useTranslation,
} from '@kinvolk/headlamp-plugin/lib';
import { useEffect, useState } from 'react';
// import cloudSidebar from './cloud';
import cloudSidebar from './cloud';

/*
/*
└── 云
    ├── 计算    Compute
    │   ├── 云服务器    Cloud Servers
    │   ├── 镜像        Images
    │   ├── SSH密钥     SSH Keys
    │   ├── 设备        Devices
    │   └── 网卡        Network Interfaces
    ├── 网络    Networking
    │   ├── VPC网络         VPC Network
    │   ├── 私有网络        Private Network
    │   ├── 路由表          Route Table
    │   ├── 公网IP          Public IPs
    │   ├── 负载均衡器      Load Balancer
    │   ├── NAT网关         NAT Gateway
    │   ├── 边界路由器      Edge Router
    │   ├── 网络流量镜像    Network Traffic Mirroring
    │   └── 内网域名别名    Intranet DNS Aliases
    ├── 存储    Storage
    │   ├── 硬盘    Disks
    │   ├── 备份    Backup
    │   └── 共享存储    Shared Storage
    └── 访问控制    Access Control
        ├── 安全组        Security Groups        
        └── 网络访问控制   Network Access Control
*/

function rmSidebar() {
  // frontend/src/components/Sidebar/useSidebarItems.ts
  const pathsToRemove = [
    'workloads',
    'namespaces',
    'storage',
    'map',
    'services',
    'gateways',
    'serviceaccounts',
    'configmaps',
    'gatewayclasses',
    'endpoints',
    'endpointslices',
    'ingresses',
    'ingressclasses',
    'networkpolicies',
    'portforwards',
    'network',
    'gatewayapi',
    'security',
    'config',
    'cluster',
  ];
  pathsToRemove.forEach(path => {
    const fullPath = `/${path}`;
    registerSidebarEntryFilter(entry => (entry.name === path ? null : entry));
    registerRouteFilter(route => (route.path === fullPath ? null : route));
  });
}

const CloudComponent = () => {
  const { t, ready } = useTranslation('kube-ovn-plugin');
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (ready && !initialized && t && typeof t === 'function') {
      try {
        console.log('Initializing cloud sidebar ');
        cloudSidebar(t);
        setInitialized(true);
      } catch (error) {
        console.error('Error registering sidebar entry:', error);
      }
    }
  }, [ready, initialized, t]);

  return null;
};

// rmSidebar()
registerAppBarAction(<CloudComponent />);
