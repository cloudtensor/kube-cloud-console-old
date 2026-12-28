import { createSectionComponent } from '../utils';

export const devicesRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'compute',
      name: 'devices',
      label: t('Devices'),
      url: '/cloud/compute/devices',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/compute/devices',
        sidebar: 'devices',
        name: 'devicesRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Compute')} / ${t('Devices')}`,
            'This is Devices'
          );
          return <Section />;
        },
      },
    ],
  };
};
