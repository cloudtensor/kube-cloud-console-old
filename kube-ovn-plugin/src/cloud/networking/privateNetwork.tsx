import { SubnetDisplayComponent } from '../../components/networking';

export const privateNetworkRegistration = (t: any) => {
  return {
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
        name: 'privateNetworkRoute',
        exact: true,
        component: () => <SubnetDisplayComponent t={t} />,
      },
    ],
  };
};
