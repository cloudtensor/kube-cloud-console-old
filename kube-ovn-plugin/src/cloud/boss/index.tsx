import { createSectionComponent } from '../utils';

export * from './baseNetwork';
export * from './eipAccessPoint';
export * from './eipGroup';
export * from './test';

/**
 * 云管BOSS模块二级导航注册
 */
export const bossRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'cloud',
      name: 'boss',
      label: t('BOSS'),
      url: '/cloud/boss',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/boss',
        sidebar: 'boss',
        name: 'bossRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(t, `${t('Cloud')} / ${t('BOSS')}`, 'This is BOSS');
          return <Section />;
        },
      },
    ],
  };
};
