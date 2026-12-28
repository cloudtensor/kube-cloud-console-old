import { registerRoute, registerSidebarEntry } from '@kinvolk/headlamp-plugin/lib';
import { SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Typography from '@mui/material/Typography';
import CustomResourceList, {
  CloudInstanceImagesList,
  CloudInstanceList,
  CloudRoutesList2,
  CloudSSHKeyList,
} from '../crListTable';
import {
  cloudInstanceCols,
  cloudInstanceImgCols,
  cloudInstanceImgInputFields,
  cloudInstanceInputFields,
  cloudSSHKeyCols,
  cloudSSHKeyInputFields,
  routeTableDetailDisplayCols,
  routeTableDisplayCols,
  subnetDisplayCols,
  subnetInputFields,
  vpcDisplayCols,
  vpcInputFields,
} from '../resources/ovnVpc';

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
    │   ├── 公网IP          Public IPs
    │   ├── 负载均衡器      Load Balancer
    │   ├── NAT网关         NAT Gateway
    │   ├── 私有网络        Private Network
    │   ├── 路由表          Route Table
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

interface SidebarEntry {
  parent: string | null;
  name: string;
  label: string;
  url: string;
  icon?: string;
}

interface RouteConfig {
  path: string;
  sidebar: string;
  name: string;
  exact: boolean;
  component: () => React.ReactNode;
}

interface RouteRegistration {
  sidebar?: SidebarEntry;
  routes: RouteConfig[];
}

const createSectionComponent = (t: any, title: string, message: string) => () =>
  (
    <SectionBox title={title} textAlign="center" paddingTop={2}>
      <Typography>{t(message)}</Typography>
    </SectionBox>
  );

const getRouteRegistrations = (t: any): RouteRegistration[] => [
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
        component: createSectionComponent(t, t('Cloud'), 'This is cloud'),
      },
    ],
  },
  {
    sidebar: {
      parent: 'cloud',
      name: 'networking',
      label: t('Networking'),
      url: '/cloud/networking',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking',
        sidebar: 'networking',
        name: 'networking',
        exact: true,
        component: createSectionComponent(
          t,
          `${t('Cloud')} / ${t('Networking')}`,
          'This is networking'
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'networking',
      name: 'vpc',
      label: t('VPC Network'),
      url: '/cloud/networking/vpc',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/vpc',
        sidebar: 'vpc',
        name: 'vpc',
        exact: true,
        component: () => (
          <CustomResourceList
            crdName={'vpcs.kubeovn.io'}
            clos={vpcDisplayCols(t)}
            title={t('VPC Network')}
            resInputFields={vpcInputFields(t)}
          />
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'networking',
      name: 'privateNetwork',
      label: t('Private Network'),
      url: '/cloud/networking/privateNetwork',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/privateNetwork',
        sidebar: 'privateNetwork',
        name: 'privateNetwork',
        exact: true,
        component: () => (
          <CustomResourceList
            crdName={'subnets.kubeovn.io'}
            clos={subnetDisplayCols(t)}
            title={t('Private Network')}
            resInputFields={subnetInputFields(t)}
            withResNames={['vpcs.kubeovn.io']}
          />
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'networking',
      name: 'routeTable',
      label: t('Route Table'),
      url: '/cloud/networking/routeTable',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/routeTable',
        sidebar: 'routeTable',
        name: 'routeTable',
        exact: true,
        component: () => (
          <CustomResourceList
            crdName={'vpcs.kubeovn.io'}
            clos={routeTableDisplayCols(t)}
            title={t('Route Table')}
          />
        ),
      },
      {
        path: '/cloud/networking/routeTable/:name',
        sidebar: 'routeTableDetail',
        name: 'routeTableDetail',
        exact: true,
        component: () => (
          <CloudRoutesList2
            crdName={'vpc61'}
            title={t('Route Table')}
            clos={routeTableDetailDisplayCols(t)}
          />
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'networking',
      name: 'publicIP',
      label: t('Public IPs'),
      url: '/cloud/networking/publicIP',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/publicIP',
        sidebar: 'publicIP',
        name: 'publicIP',
        exact: true,
        component: createSectionComponent(
          t,
          `${t('Cloud')} / ${t('Networking')} / ${t('Public IPs')}`,
          'This is Public IPs'
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'networking',
      name: 'loadBalancer',
      label: t('Load Balancer'),
      url: '/cloud/networking/loadBalancer',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/loadBalancer',
        sidebar: 'loadBalancer',
        name: 'loadBalancer',
        exact: true,
        component: createSectionComponent(
          t,
          `${t('Cloud')} / ${t('Networking')} / ${t('Load Balancer')}`,
          'This is Load Balancer'
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'networking',
      name: 'natGateway',
      label: t('NAT Gateway'),
      url: '/cloud/networking/natGateway',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/natGateway',
        sidebar: 'natGateway',
        name: 'natGateway',
        exact: true,
        component: createSectionComponent(
          t,
          `${t('Cloud')} / ${t('Networking')} / ${t('NAT Gateway')}`,
          'This is NAT Gateway'
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'networking',
      name: 'edgeRouter',
      label: t('Edge Router'),
      url: '/cloud/networking/edgeRouter',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/edgeRouter',
        sidebar: 'edgeRouter',
        name: 'edgeRouter',
        exact: true,
        component: createSectionComponent(
          t,
          `${t('Cloud')} / ${t('Networking')} / ${t('Edge Router')}`,
          'This is Edge Router'
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'networking',
      name: 'networkTrafficMirroring',
      label: t('Network Traffic Mirroring'),
      url: '/cloud/networking/networkTrafficMirroring',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/networkTrafficMirroring',
        sidebar: 'networkTrafficMirroring',
        name: 'networkTrafficMirroring',
        exact: true,
        component: createSectionComponent(
          t,
          `${t('Cloud')} / ${t('Networking')} / ${t('Network Traffic Mirroring')}`,
          'This is Network Traffic Mirroring'
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'networking',
      name: 'intranetDnsAliases',
      label: t('Intranet DNS Aliases'),
      url: '/cloud/networking/intranetDnsAliases',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/intranetDnsAliases',
        sidebar: 'intranetDnsAliases',
        name: 'intranetDnsAliases',
        exact: true,
        component: createSectionComponent(
          t,
          `${t('Cloud')} / ${t('Networking')} / ${t('Intranet DNS Aliases')}`,
          'This is Intranet DNS Aliases'
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'cloud',
      name: 'compute',
      label: t('Compute'),
      url: '/cloud/compute',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/compute',
        sidebar: 'compute',
        name: 'compute',
        exact: true,
        component: createSectionComponent(t, `${t('Cloud')} / ${t('Compute')}`, 'This is Compute'),
      },
    ],
  },
  {
    sidebar: {
      parent: 'compute',
      name: 'cloudServers',
      label: t('Cloud Servers'),
      url: '/cloud/compute/cloudServers',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/compute/cloudServers',
        sidebar: 'cloudServers',
        name: 'cloudServers',
        exact: true,
        component: () => (
          <CloudInstanceList
            crdName={'pod'}
            title={t('Cloud Instance')}
            clos2={cloudInstanceCols(t)}
            resInputFields={cloudInstanceInputFields(t)}
          />
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'compute',
      name: 'images',
      label: t('Images'),
      url: '/cloud/compute/images',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/compute/images',
        sidebar: 'images',
        name: 'images',
        exact: true,
        component: () => (
          <CloudInstanceImagesList
            crdName={'ConfigMap'}
            title={t('Images')}
            clos2={cloudInstanceImgCols(t)}
            resInputFields={cloudInstanceImgInputFields(t)}
          />
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'compute',
      name: 'sshKeys',
      label: t('SSH Keys'),
      url: '/cloud/compute/sshKeys',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/compute/sshKeys',
        sidebar: 'sshKeys',
        name: 'sshKeys',
        exact: true,
        component: () => (
          <CloudSSHKeyList
            crdName={'ConfigMap'}
            title={t('SSH Keys')}
            clos2={cloudSSHKeyCols(t)}
            resInputFields={cloudSSHKeyInputFields(t)}
          />
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'compute',
      name: 'devices',
      label: t('Devices'),
      url: '/cloud/compute/devices',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/compute/devices',
        sidebar: 'devices',
        name: 'devices',
        exact: true,
        component: createSectionComponent(
          t,
          `${t('Cloud')} / ${t('Compute')} / ${t('Devices')}`,
          'This is Devices'
        ),
      },
    ],
  },
  {
    sidebar: {
      parent: 'compute',
      name: 'networkInterfaces',
      label: t('Network Interfaces'),
      url: '/cloud/compute/networkInterfaces',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/compute/networkInterfaces',
        sidebar: 'networkInterfaces',
        name: 'networkInterfaces',
        exact: true,
        component: createSectionComponent(
          t,
          `${t('Cloud')} / ${t('Compute')} / ${t('Network Interfaces')}`,
          'This is Network Interfaces'
        ),
      },
    ],
  },
];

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
