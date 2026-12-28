import { createSectionComponent } from '../utils';

/**
 * 基础网络路由注册
 */
export const baseNetworkRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'boss',
      name: 'baseNetwork',
      label: t('Base Network'),
      url: '/cloud/boss/baseNetwork',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/boss/baseNetwork',
        sidebar: 'baseNetwork',
        name: 'baseNetworkRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('BOSS')} / ${t('Base Network')}`,
            'This is Base Network'
          );
          return <Section />;
        },
      },
    ],
  };
};
