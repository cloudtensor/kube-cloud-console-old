import { createSectionComponent } from '../utils';

export const networkAccessControlRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'accessControl',
      name: 'networkAccessControl',
      label: t('Network Access Control'),
      url: '/cloud/accessControl/networkAccessControl',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/accessControl/networkAccessControl',
        sidebar: 'networkAccessControl',
        name: 'networkAccessControlRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Access Control')} / ${t('Network Access Control')}`,
            'This is Network Access Control'
          );
          return <Section />;
        },
      },
    ],
  };
};
