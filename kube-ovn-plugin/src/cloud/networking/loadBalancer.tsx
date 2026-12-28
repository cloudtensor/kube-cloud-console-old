import { lbDisplayComponent } from '../../components/networking/loadBalancer';

export const loadBalancerRegistration = (t: any) => {
  return {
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
        name: 'loadBalancerRoute',
        exact: true,
        component: () => lbDisplayComponent(t),
      },
    ],
  };
};
