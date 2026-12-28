import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { ResourceListView } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Empty from '@kinvolk/headlamp-plugin/lib/CommonComponents/EmptyContent';
import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import {
  ColumnType,
  ResourceTableColumn,
  ResourceTableProps,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/ResourceTable';
import { useSelectedClusters } from '@kinvolk/headlamp-plugin/lib/k8s';
import { KubeObject, KubeObjectClass } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import CRD, { KubeCRD } from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import React from 'react';
import { CreateResourceButton, launchCreateResourceDialog } from './CreateResourceDialog';
import { InputFieldConfig } from './InputForm';

export interface CustomResourceTableProps {
  crd: CRD;
  closParam: ResourceTableColumn<KubeObject<KubeCRD>>[];
  title?: string;
  onClickFn?: () => void;
  labelSelector?: string;
}

export function CustomResourceListTable(props: CustomResourceTableProps) {
  const { t } = useTranslation('kube-ovn-plugin');
  const { crd, closParam, title, onClickFn } = props;
  const realTitle = title ? t(title) : crd.spec.names.kind;

  const CRClass: typeof KubeObject<KubeCRD> = React.useMemo(() => {
    return crd.makeCRClass();
  }, [crd]);

  const clusters = useSelectedClusters();
  const isMultiCluster = clusters.length > 1;

  if (!CRClass) {
    console.log('CustomResourceListTable CRClass error:');
    return <Empty>'translation|No custom resources found'</Empty>;
  }

  const cols = React.useMemo(() => {
    const colsToDisplay: ResourceTableProps<KubeObject<KubeCRD>>['columns'] = [
      ...(isMultiCluster ? (['cluster'] as ColumnType[]) : ([] as ColumnType[])),
      ...closParam,
      'age',
    ];

    return colsToDisplay;
  }, [crd, isMultiCluster]);

  const tmpResourceClass = CRClass as KubeObjectClass;

  console.log('vpc test 001');

  const getTitleSideActions = () => {
    return onClickFn
      ? [
          <CreateResourceButton
            resourceClass={tmpResourceClass}
            resourceName={realTitle}
            onClickFn={onClickFn}
          />,
        ]
      : [];
  };

  return (
    <ResourceListView
      title={realTitle}
      headerProps={{
        noNamespaceFilter: !crd.isNamespacedScope,
        titleSideActions: getTitleSideActions(),
      }}
      resourceClass={CRClass}
      columns={cols}
    />
  );
}

export interface CustomResourceProps {
  crdName: string;
  clos?: ResourceTableColumn<KubeObject<KubeCRD>>[] | any[];
  title?: string;
  resInputFields?: InputFieldConfig[];
  resRecord?: Record<string, Record<string, string>>;
  labelSelector?: string;
}

export default function CustomResourceList(props: CustomResourceProps) {
  const { crdName, clos, title, resInputFields, resRecord, labelSelector } = props;
  const { t } = useTranslation('kube-ovn-plugin');

  const [crd, error] = CRD.useGet(crdName);

  if (!crd && !error) {
    console.log('CustomResourceList crd error : ', crdName);
    return <Loader title={'translation|Loading custom resource definition'} />;
  }

  if (!!error) {
    console.log('CustomResourceList error: ', error, crdName);
    return <Empty color="error">'translation|Error getting custom resource definition'</Empty>;
  }

  let onClickFn = null;
  if (resInputFields) {
    onClickFn = () =>
      launchCreateResourceDialog({
        resourceName: t(title),
        inputFields: resInputFields,
        resRecord: resRecord,
        showPreview: true,
      });
  }

  return (
    <CustomResourceListTable
      crd={crd!}
      closParam={clos!}
      title={title!}
      onClickFn={onClickFn}
      labelSelector={labelSelector}
    />
  );
}
