import { createSectionComponent } from '../utils';

export const edgeRouterRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'networking',
      name: 'edgeRouter',
      label: t('Edge Router'),
      url: '/cloud/networking/edgeRouter',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/edgeRouter',
        sidebar: 'edgeRouter',
        name: 'edgeRouterRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Networking')} / ${t('Edge Router')}`,
            'This is Edge Router'
          );
          return <Section />;
        },
      },
    ],
  };
};
