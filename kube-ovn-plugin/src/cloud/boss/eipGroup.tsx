import { eipGroupDisplayComponent } from '../../components/boss';

/**
 * EIP组路由注册
 */
export const eipGroupRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'boss',
      name: 'eipGroup',
      label: t('EIP Group'),
      url: '/cloud/boss/eipGroup',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/boss/eipGroup',
        sidebar: 'eipGroup',
        name: 'eipGroupRoute',
        exact: true,
        component: () => eipGroupDisplayComponent(t),
      },
    ],
  };
};
