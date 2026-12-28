import { createSectionComponent } from '../utils';

export const networkTrafficMirroringRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'networking',
      name: 'networkTrafficMirroring',
      label: t('Network Traffic Mirroring'),
      url: '/cloud/networking/networkTrafficMirroring',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/networkTrafficMirroring',
        sidebar: 'networkTrafficMirroring',
        name: 'networkTrafficMirroringRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Networking')} / ${t('Network Traffic Mirroring')}`,
            'This is Network Traffic Mirroring'
          );
          return <Section />;
        },
      },
    ],
  };
};
