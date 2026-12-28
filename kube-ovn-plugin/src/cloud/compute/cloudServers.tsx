import { InstanceDisplayComponent } from '../../components/compute/cloudServers';

export const cloudServersRegistration = (t: any) => {
  return {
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
        name: 'cloudServersRoute',
        exact: true,
        component: () => <InstanceDisplayComponent t={t} />,
      },
    ],
  };
};
