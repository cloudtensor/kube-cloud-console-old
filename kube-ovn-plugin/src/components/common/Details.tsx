import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { Router } from '@kinvolk/headlamp-plugin/lib';
import {
  NameValueTable,
  NameValueTableRow,
  SectionBox,
  SectionHeader,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Empty from '@kinvolk/headlamp-plugin/lib/CommonComponents/EmptyContent';
import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import {
  CopyButton,
  MetadataDisplayProps,
  PageGrid,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource';
import CRD, { KubeCRD } from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { Box } from '@mui/material';
import Paper from '@mui/material/Paper';
import { has } from 'lodash';
import React, { ReactElement, ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

type ExtraRowsFunc<T extends KubeObject> = (resource: T) => NameValueTableRow[] | null;
type HeaderStyle = 'main' | 'subsection' | 'normal' | 'label';
type HeaderActionType = ((...args: any[]) => ReactNode) | null | ReactElement | ReactNode;
type HeaderAction = {
  id: string;
  action?: HeaderActionType;
};
export type DetailsViewSectionType =
  | ((...args: any[]) => ReactNode)
  | null
  | ReactElement
  | ReactNode;

export type DetailsViewSection = {
  id: string;
  section?: DetailsViewSectionType;
};

/*
[
{
  name: t('Definition'),
  value: (
    <Link
      routeName="crd"
      params={{
        name: crd.metadata.name,
      }}
      activeCluster={crd.cluster}
    >
      {crd.metadata.name}
    </Link>
  ),
},
]
*/

export function formatLocalDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export interface CustomResourceDetailsProps {
  crd: string;
  crName: string;
  namespace: string;
  cluster?: string;
  extraInfo?: ((resource: any | null) => NameValueTableRow[] | null) | NameValueTableRow[] | null;
  extraSections?: (item: any) => boolean | DetailsViewSection[] | ReactNode[];
}

export function CustomResourceDetails({
  crd: crdName,
  crName,
  namespace: ns,
  cluster,
  extraInfo,
  extraSections,
}: CustomResourceDetailsProps) {
  const { t } = useTranslation('kube-ovn-plugin');
  const [crd, error] = CRD.useGet(crdName, undefined, { cluster });

  const namespace = ns === '-' ? undefined : ns;

  return !crd ? (
    !!error ? (
      <Empty color="error">
        {t('Error getting custom resource definition {{ crdName }}: {{ errorMessage }}', {
          crdName,
          errorMessage: error.message,
        })}
      </Empty>
    ) : (
      <Loader title={t('Loading custom resource details')} />
    )
  ) : (
    <CustomResourceDetailsRenderer
      crd={crd}
      crName={crName}
      namespace={namespace}
      cluster={cluster}
      extraInfo={extraInfo}
      extraSections={extraSections}
    />
  );
}

export interface CustomResourceDetailsRendererProps {
  crd: KubeCRD;
  crName: string;
  namespace?: string;
  cluster?: string;
  extraInfo?: ((resource: any | null) => NameValueTableRow[] | null) | NameValueTableRow[] | null;
  extraSections?: (item: any) => boolean | DetailsViewSection[] | ReactNode[];
}

function CustomResourceDetailsRenderer(props: CustomResourceDetailsRendererProps) {
  const { crd, crName, namespace, cluster, extraInfo, extraSections } = props;

  const { t } = useTranslation('kube-ovn-plugin');

  const CRClass = React.useMemo(() => crd.makeCRClass(), [crd]);
  const [item, error] = CRClass.useGet(crName, namespace, { cluster });

  // <MainInfoSection resource={item} extraInfo={extraInfo} backLink="" />
  return !item ? (
    !!error ? (
      <Empty color="error">
        {t('Error getting custom resource {{ crName }}: {{ errorMessage }}', {
          crName,
          errorMessage: error.message,
        })}
      </Empty>
    ) : (
      <Loader title={t('Loading custom resource details')} />
    )
  ) : (
    <ResDetailsRenderer
      item={item}
      cluster={cluster}
      extraInfo={extraInfo}
      extraSections={extraSections}
    />
  );
}

export interface KubeObjDetailsRendererProps {
  KubeObj: any;
  name: string;
  namespace?: string;
  cluster?: string;
  extraInfo?: ((resource: any | null) => NameValueTableRow[] | null) | NameValueTableRow[] | null;
  extraSections?: (item: any) => boolean | DetailsViewSection[] | ReactNode[];
}

export function KubeObjDetailsRenderer(props: KubeObjDetailsRendererProps) {
  const { KubeObj, name, namespace, cluster, extraInfo, extraSections } = props;

  const { t } = useTranslation('kube-ovn-plugin');

  const [item, error] = KubeObj.useGet(name, namespace || 'default', { cluster });

  // <MainInfoSection resource={item} extraInfo={extraInfo} backLink="" />
  return !item ? (
    !!error ? (
      <Empty color="error">
        {t('Error getting custom resource {{ crName }}: {{ errorMessage }}', {
          crName: name,
          errorMessage: error.message,
        })}
      </Empty>
    ) : (
      <Loader title={t('Loading custom resource details')} />
    )
  ) : (
    <ResDetailsRenderer
      item={item}
      cluster={cluster}
      extraInfo={extraInfo}
      extraSections={extraSections}
    />
  );
}

export interface ResDetailsRendererProps {
  item: KubeObject;
  cluster?: string;
  extraInfo?: ((resource: any | null) => NameValueTableRow[] | null) | NameValueTableRow[] | null;
  extraSections?: (item: any) => boolean | DetailsViewSection[] | ReactNode[];
}

export function ResDetailsRenderer(props: ResDetailsRendererProps) {
  const { item, extraSections, extraInfo } = props;

  let actualExtraSections: (DetailsViewSection | ReactNode)[] = [];
  if (!!extraSections && !!item) {
    actualExtraSections = extraSections(item) || [];
  }

  // <MainInfoSection resource={item} extraInfo={extraInfo} backLink="" />
  return (
    <PageGrid>
      <MainInfoSection resource={item} extraInfo={extraInfo} />
      {React.Children.toArray(
        actualExtraSections.map(section => {
          const Section = has(section, 'section')
            ? (section as DetailsViewSection).section
            : section;
          if (React.isValidElement(Section)) {
            return <>{Section}</>;
          } else if (Section === null) {
            return null;
          } else if (typeof Section === 'function') {
            return (
              <>
                <Section resource={item} />
              </>
            );
          }
        })
      )}
    </PageGrid>
  );
}

export interface MainInfoSectionProps<T extends KubeObject = KubeObject> {
  resource: T | null;
  headerSection?: ((resource: T | null) => React.ReactNode) | React.ReactNode;
  title?: string;
  extraInfo?: ((resource: T | null) => NameValueTableRow[] | null) | NameValueTableRow[] | null;
  actions?:
    | ((resource: T | null) => React.ReactNode[] | HeaderAction[] | null)
    | React.ReactNode[]
    | null
    | HeaderAction[];
  headerStyle?: HeaderStyle;
  noDefaultActions?: boolean;
  /** The route or location to go to. If it's an empty string, then the "browser back" function is used. If null, no back button will be shown. */
  backLink?: string | ReturnType<typeof useLocation> | null;
  error?: string | Error | null;
}

export function MainInfoSection<T extends KubeObject>(props: MainInfoSectionProps<T>) {
  const {
    resource,
    headerSection,
    title,
    extraInfo = [],
    actions = [],
    headerStyle = 'main',
    noDefaultActions = false,
    backLink,
    error = null,
  } = props;
  const { t } = useTranslation('kube-ovn-plugin');
  const header = typeof headerSection === 'function' ? headerSection(resource) : headerSection;

  function getBackLink() {
    if (backLink === null) {
      return false;
    }

    if (!!backLink || backLink === '') {
      return backLink;
    }

    if (!!resource) {
      return Router.createRouteURL(resource.listRoute);
    }
  }

  return (
    <SectionBox
      aria-busy={resource === null}
      aria-live="polite"
      title={<MainInfoHeader title={title} resource={resource} />}
      // backLink={getBackLink()}
    >
      {resource === null ? (
        !!error ? (
          <Paper variant="outlined">
            <Empty color="error">{error.toString()}</Empty>
          </Paper>
        ) : (
          <Loader title={t('Loading resource data')} />
        )
      ) : (
        <React.Fragment>
          {header}
          <MetadataDisplay resource={resource} extraRows={extraInfo} />
        </React.Fragment>
      )}
    </SectionBox>
  );
}

export interface MainInfoHeaderProps<T extends KubeObject> {
  resource: T | null;
  title?: string;
}

export function MainInfoHeader<T extends KubeObject>(props: MainInfoHeaderProps<T>) {
  const { resource, title } = props;
  return (
    <SectionHeader
      title={title || (resource ? `${resource.kind}: ${resource.getName()}` : '')}
      headerStyle={'main'}
      titleSideActions={resource ? [<CopyButton text={resource?.getName()} />] : []}
      actions={[]}
    />
  );
}

export function MetadataDisplay<T extends KubeObject>(props: MetadataDisplayProps<T>) {
  const { resource, extraRows } = props;
  const { t } = useTranslation('kube-ovn-plugin');

  let makeExtraRows: ExtraRowsFunc<T>;

  if (typeof extraRows === 'function') {
    makeExtraRows = extraRows;
  } else if (!extraRows) {
    makeExtraRows = () => null;
  } else {
    makeExtraRows = () => extraRows as NameValueTableRow[];
  }

  const mainRows = ([].filter(Boolean) as NameValueTableRow[]).concat(
    makeExtraRows(resource) || []
  );

  return (
    <Box>
      <NameValueTable rows={mainRows} />
    </Box>
  );
}
