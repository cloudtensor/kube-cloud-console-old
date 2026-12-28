import { SubnetVipDisplayComponent } from '../../components/networking';

export const subnetVipRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'networking',
      name: 'subnetVip',
      label: t('Subnet VIP'),
      url: '/cloud/networking/subnetVip',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/subnetVip',
        sidebar: 'subnetVip',
        name: 'subnetVipRoute',
        exact: true,
        component: () => <SubnetVipDisplayComponent t={t} />,
      },
    ],
  };
};
