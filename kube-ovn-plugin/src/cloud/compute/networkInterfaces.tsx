import { IPDisplayComponent } from '../../components/compute/networkInterfaces';

export const networkInterfacesRegistration = (t: any) => {
  return {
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
        name: 'networkInterfacesRoute',
        exact: true,
        component: () => IPDisplayComponent(t),
      },
    ],
  };
};
