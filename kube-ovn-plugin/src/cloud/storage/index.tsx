import { createSectionComponent } from '../utils';

export * from './disks';
export * from './backup';
export * from './sharedStorage';

/**
 * 存储模块二级导航注册
 */
export const storageRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'cloud',
      name: 'storage',
      label: t('Storage'),
      url: '/cloud/storage',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/storage',
        sidebar: 'storage',
        name: 'storageRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Storage')}`,
            'This is Storage'
          );
          return <Section />;
        },
      },
    ],
  };
};
