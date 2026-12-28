import { createSectionComponent } from '../utils';

export const backupRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'storage',
      name: 'backup',
      label: t('Backup'),
      url: '/cloud/storage/backup',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/storage/backup',
        sidebar: 'backup',
        name: 'backupRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Storage')} / ${t('Backup')}`,
            'This is Backup'
          );
          return <Section />;
        },
      },
    ],
  };
};
