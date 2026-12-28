import { routeTableDisplayComponent } from '../../components/networking';

export const routeTableRegistration = (t: any) => {
  return {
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
        name: 'routeTableRoute',
        exact: true,
        component: () => routeTableDisplayComponent(t),
      },
    ],
  };
};
