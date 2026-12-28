import { vpcDisplayComponent } from '../../components/networking';

/*
  customresource: {
    path: '/customresources/:crd/:namespace/:crName',
    exact: true,
    name: 'Custom Resource',
    sidebar: 'customresources',
    component: () => <CustomResourceDetails />,
  },
*/
export const vpcRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'networking',
      name: 'vpc',
      label: t('VPC Network'),
      url: '/cloud/networking/vpc',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/vpc',
        sidebar: 'vpc',
        name: 'vpcRoute',
        exact: true,
        component: () => vpcDisplayComponent(t),
      },
    ],
  };
};
