import { InstanceImagesList } from '../../components/compute/images';

export const imagesRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'compute',
      name: 'images',
      label: t('Images'),
      url: '/cloud/compute/images',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/compute/images',
        sidebar: 'images',
        name: 'imagesRoute',
        exact: true,
        component: () => InstanceImagesList(t),
      },
    ],
  };
};
