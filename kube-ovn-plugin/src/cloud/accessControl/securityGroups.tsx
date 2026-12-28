import { sgDisplayComponent } from '../../components/accessControl/securityGroups';

export const securityGroupsRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'accessControl',
      name: 'securityGroups',
      label: t('Security Groups'),
      url: '/cloud/accessControl/securityGroups',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/accessControl/securityGroups',
        sidebar: 'securityGroups',
        name: 'securityGroupsRoute',
        exact: true,
        component: () => sgDisplayComponent(t),
      },
    ],
  };
};
