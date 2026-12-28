import { eipPointDisplayComponent } from '../../components/boss';

/**
 * EIP接入口路由注册
 */
export const eipAccessPointRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'boss',
      name: 'eipAccessPoint',
      label: t('EIP Access Point'),
      url: '/cloud/boss/eipAccessPoint',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/boss/eipAccessPoint',
        sidebar: 'eipAccessPoint',
        name: 'eipAccessPointRoute',
        exact: true,
        component: () => eipPointDisplayComponent(t),
      },
    ],
  };
};
