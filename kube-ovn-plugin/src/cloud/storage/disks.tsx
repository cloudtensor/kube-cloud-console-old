import { createSectionComponent } from '../utils';

export const disksRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'storage',
      name: 'disks',
      label: t('Disks'),
      url: '/cloud/storage/disks',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/storage/disks',
        sidebar: 'disks',
        name: 'disksRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Storage')} / ${t('Disks')}`,
            'This is Disks'
          );
          return <Section />;
        },
      },
    ],
  };
};
