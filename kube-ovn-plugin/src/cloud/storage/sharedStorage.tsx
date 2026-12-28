import { createSectionComponent } from '../utils';

export const sharedStorageRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'storage',
      name: 'sharedStorage',
      label: t('Shared Storage'),
      url: '/cloud/storage/sharedStorage',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/storage/sharedStorage',
        sidebar: 'sharedStorage',
        name: 'sharedStorageRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Storage')} / ${t('Shared Storage')}`,
            'This is Shared Storage'
          );
          return <Section />;
        },
      },
    ],
  };
};
