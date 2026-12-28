import { backendGroupDisplayComponent } from '../../components/networking/backendGroup';

export const backendGroupRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'networking',
      name: 'backendGroup',
      label: t('Backend Group'),
      url: '/cloud/networking/backendGroup',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/backendGroup',
        sidebar: 'backendGroup',
        name: 'backendGroupRoute',
        exact: true,
        component: () => backendGroupDisplayComponent(t),
      },
    ],
  };
};
