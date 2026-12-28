import { createSectionComponent } from '../utils';

export const intranetDnsAliasesRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'networking',
      name: 'intranetDnsAliases',
      label: t('Intranet DNS Aliases'),
      url: '/cloud/networking/intranetDnsAliases',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/intranetDnsAliases',
        sidebar: 'intranetDnsAliases',
        name: 'intranetDnsAliasesRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Networking')} / ${t('Intranet DNS Aliases')}`,
            'This is Intranet DNS Aliases'
          );
          return <Section />;
        },
      },
    ],
  };
};
