import { EIPDisplayComponent } from '../../components/networking';

export const publicIPRegistration = (t: any) => {
  return {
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
        name: 'publicIPRoute',
        exact: true,
        component: () => EIPDisplayComponent(t),
      },
    ],
  };
};
