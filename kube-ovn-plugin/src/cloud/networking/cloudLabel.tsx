import { CloudLabelList } from '../../components/networking/cloudLabel';

export const cloudLabelRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'networking',
      name: 'labels',
      label: t('Instance Label'),
      url: '/cloud/networking/labels',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/labels',
        sidebar: 'labels',
        name: 'labelsRoute',
        exact: true,
        component: () => CloudLabelList(t),
      },
    ],
  };
};
