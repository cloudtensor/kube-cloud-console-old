import { createSectionComponent } from '../utils';

export * from './vpc';
export * from './privateNetwork';
export * from './routeTable';
export * from './publicIP';
export * from './loadBalancer';
export * from './natGateway';
export * from './edgeRouter';
export * from './networkTrafficMirroring';
export * from './intranetDnsAliases';
export * from './bindEip';
export * from './subnetVip';
export * from './envoyGW';
export * from './cloudLabel';
export * from './backendGroup';

/**
 * 网络模块二级导航注册
 */
export const networkingRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'cloud',
      name: 'networking',
      label: t('Networking'),
      url: '/cloud/networking',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking',
        sidebar: 'networking',
        name: 'networkingRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Networking')}`,
            'This is networking'
          );
          return <Section />;
        },
      },
    ],
  };
};
