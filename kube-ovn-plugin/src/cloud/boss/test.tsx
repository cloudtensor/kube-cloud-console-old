import { TestDisplayComponent } from '../../components/boss';

export const testRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'boss',
      name: 'test',
      label: t('For Test'),
      url: '/cloud/boss/test',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/boss/test',
        sidebar: 'test',
        name: 'testRoute',
        exact: true,
        component: () => TestDisplayComponent(t),
      },
    ],
  };
};
