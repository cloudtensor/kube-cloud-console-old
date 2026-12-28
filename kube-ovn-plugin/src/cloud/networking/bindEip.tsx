import { createSectionComponent } from '../utils';

export const bindEipRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'networking',
      name: 'bindEip',
      label: t('Bind EIP'),
      url: '/cloud/networking/bindEip',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/bindEip',
        sidebar: 'bindEip',
        name: 'bindEipRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Networking')} / ${t('Bind EIP')}`,
            'This is Bind EIP'
          );
          return <Section />;
        },
      },
    ],
  };
};
