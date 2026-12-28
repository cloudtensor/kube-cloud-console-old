import { createSectionComponent } from '../utils';

export * from './cloudServers';
export * from './images';
export * from './sshKeys';
export * from './devices';
export * from './networkInterfaces';

/**
 * 计算模块二级导航注册
 */
export const computeRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'cloud',
      name: 'compute',
      label: t('Compute'),
      url: '/cloud/compute',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/compute',
        sidebar: 'compute',
        name: 'computeRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Compute')}`,
            'This is Compute'
          );
          return <Section />;
        },
      },
    ],
  };
};
