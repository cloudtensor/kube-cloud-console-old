import { SSHKeyList } from '../../components/compute/sshKeys';

export const sshKeysRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'compute',
      name: 'sshKeys',
      label: t('SSH Keys'),
      url: '/cloud/compute/sshKeys',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/compute/sshKeys',
        sidebar: 'sshKeys',
        name: 'sshKeysRoute',
        exact: true,
        component: () => SSHKeyList(t),
      },
    ],
  };
};
