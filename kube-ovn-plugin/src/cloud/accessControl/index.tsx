import { createSectionComponent } from '../utils';

export * from './securityGroups';
export * from './networkAccessControl';

/**
 * 访问控制模块二级导航注册
 */
export const accessControlRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'cloud',
      name: 'accessControl',
      label: t('Access Control'),
      url: '/cloud/accessControl',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/accessControl',
        sidebar: 'accessControl',
        name: 'accessControlRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Access Control')}`,
            'This is Access Control'
          );
          return <Section />;
        },
      },
    ],
  };
};
