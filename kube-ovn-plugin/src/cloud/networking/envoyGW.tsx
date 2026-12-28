import { gatewayDisplayComponent } from '../../components/networking/envoyGW';

export const envoyGWRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'networking',
      name: 'envoyGW',
      label: t('Envoy Gateway'),
      url: '/cloud/networking/envoyGW',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/envoyGW',
        sidebar: 'envoyGW',
        name: 'envoyGWRoute',
        exact: true,
        component: () => gatewayDisplayComponent(t),
      },
    ],
  };
};
