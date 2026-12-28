import { NATTableDisplayComponent } from '../../components/networking/natGateway';

export const natGatewayRegistration = (t: any) => {
  return {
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
        name: 'natGatewayRoute',
        exact: true,
        component: () => NATTableDisplayComponent(t),
      },
    ],
  };
};
