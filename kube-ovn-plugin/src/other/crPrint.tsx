import { ResourceListView } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Empty from '@kinvolk/headlamp-plugin/lib/CommonComponents/EmptyContent';
import Link from '@kinvolk/headlamp-plugin/lib/CommonComponents/Link';
import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import {
  ColumnType,
  ResourceTableColumn,
  ResourceTableProps,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/ResourceTable';
import { useSelectedClusters } from '@kinvolk/headlamp-plugin/lib/k8s';
import CRD, { KubeCRD } from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { localeDate } from '@kinvolk/headlamp-plugin/lib/util';
import { JSONPath } from 'jsonpath-plus';
import React from 'react';

export interface CustomResourceTableProps {
  crd: CRD;
  title?: string;
  includeCRDLink?: boolean;
}

function getValueWithJSONPath(item: { jsonData: object }, jsonPath: string): string {
  let value: string | undefined;
  try {
    // Extract the value from the json item
    value = JSONPath({ path: '$' + jsonPath, json: item.jsonData });
  } catch (err) {
    console.error(`Failed to get value from JSONPath ${jsonPath} on CR item ${item}`);
  }

  // Make sure the value will be represented in string form (to account for
  // e.g. cases where we may get an array).
  return value?.toString() || '';
}

function CustomResourceLink(props: {
  resource: KubeObject<KubeCRD>;
  crd: CRD;
  [otherProps: string]: any;
}) {
  const { resource, crd, ...otherProps } = props;

  return (
    <Link
      sx={{ cursor: 'pointer' }}
      routeName="customresource"
      params={{
        crName: resource.metadata.name,
        crd: crd.metadata.name,
        namespace: resource.metadata.namespace || '-',
      }}
      activeCluster={resource.cluster}
      {...otherProps}
    >
      {resource.metadata.name}
    </Link>
  );
}
export function CustomResourceListTable(props: CustomResourceTableProps) {
  const { crd, title = crd.spec.names.kind, includeCRDLink } = props;

  const apiGroup = React.useMemo(() => {
    return crd.getMainAPIGroup();
  }, [crd]);

  const CRClass: typeof KubeObject<KubeCRD> = React.useMemo(() => {
    return crd.makeCRClass();
  }, [crd]);

  const clusters = useSelectedClusters();
  const isMultiCluster = clusters.length > 1;

  if (!CRClass) {
    return <Empty>'translation|No custom resources found'</Empty>;
  }

  const additionalPrinterCols = React.useMemo(() => {
    const currentVersion = apiGroup[1];
    const colsFromSpec =
      crd.jsonData.spec.versions.find(
        (version: KubeCRD['spec']['versions'][number]) => version.name === currentVersion
      )?.additionalPrinterColumns || [];
    const cols: ResourceTableColumn<KubeObject<KubeCRD>>[] = [];
    for (let i = 0; i < colsFromSpec.length; i++) {
      const idx = i;
      const colSpec = colsFromSpec[idx];
      // Skip creation date because we already show it by default
      if (colSpec.jsonPath === '.metadata.creationTimestamp') {
        continue;
      }

      cols.push({
        label: colSpec.name,
        getValue: resource => {
          let value = getValueWithJSONPath(resource, colSpec.jsonPath);
          if (colSpec.type === 'date') {
            value = localeDate(new Date(value));
          }

          return value;
        },
      });
    }

    return cols;
  }, [crd, apiGroup]);

  const cols = React.useMemo(() => {
    const colsToDisplay: ResourceTableProps<KubeObject<KubeCRD>>['columns'] = [
      {
        label: 'translation|Name',
        getValue: resource => resource.metadata.name,
        render: resource => <CustomResourceLink resource={resource} crd={crd} />,
      },
      ...(isMultiCluster ? (['cluster'] as ColumnType[]) : ([] as ColumnType[])),
      ...additionalPrinterCols,
      'age',
    ];

    if (crd.isNamespacedScope) {
      colsToDisplay.splice(1, 0, 'namespace');
    }

    return colsToDisplay;
  }, [crd, additionalPrinterCols, isMultiCluster]);

  return (
    <ResourceListView
      title={title}
      headerProps={{
        noNamespaceFilter: !crd.isNamespacedScope,
        subtitle: (includeCRDLink ?? true) && (
          <Link routeName="crd" params={{ name: crd.metadata.name }} activeCluster={crd.cluster}>
            <span>CRD: {crd.metadata.name}</span>
          </Link>
        ),
      }}
      resourceClass={CRClass}
      columns={cols}
    />
  );
}

export interface CustomResourceProps {
  crdName: string;
}
export default function CustomResourceList(props: CustomResourceProps) {
  // const { t } = useTranslation();
  // const { crd: crdName } = useParams<{ crd: string }>();
  // let crdName: string = "vpcs.kubeovn.io";
  const { crdName } = props;
  const [crd, error] = CRD.useGet(crdName);

  if (!crd && !error) {
    return <Loader title={'translation|Loading custom resource definition'} />;
  }

  if (!!error) {
    return <Empty color="error">'translation|Error getting custom resource definition'</Empty>;
  }

  return <CustomResourceListTable crd={crd!} />;
}
