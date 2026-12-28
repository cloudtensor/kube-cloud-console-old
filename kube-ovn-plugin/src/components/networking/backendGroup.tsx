/*
apiVersion: v1
kind: Service
metadata:
  name: my-headless-svc
spec:
  clusterIP: None          # 关键配置：禁用 ClusterIP
  selector:
    app: my-app            # 关联 Pod 的标签
  ports:
    - port: 80             # Service 暴露的端口
      targetPort: 8080     # Pod 的实际端口
*/

import { clusterAction, useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { NameValueTable, SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { ResourceClasses } from '@kinvolk/headlamp-plugin/lib/k8s';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import React, { useCallback, useMemo, useState } from 'react';
import { BACKEND_GROUP_LABEL, IGNORED_VALUE, VPC_LABEL, VPC_RES_LABEL_KEY } from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValueStr } from '../../utils/jsonUtil';
import { resAge } from '../common/common';
import {
  CreateResourceButton,
  CreateResourceDialog,
  launchCreateResourceDialog,
} from '../common/CreateResourceDialog';
import { formatLocalDate } from '../common/Details';
import { createValidationRules, InputFieldConfig } from '../common/InputForm';
import { ItemsDialog } from '../common/ItemsDialog';
import { DetailComponentProps } from '../common/Link/Link';
import { Link } from '../common/Link/Link';
import { MultiRowFormEditor } from '../common/MultiRowFormEditor';
import ResourceListView from '../common/ResourceListView/ResourceListView';
import { RowAction } from '../common/ResourceListView/ResourceTable';
import {
  CRIListProvider,
  DataExtractor,
  ServiceListProvider,
  ServiceProvider,
} from '../common/ResourceProvider';
import { KubeStatusDisplay, KubeStatusInfo, KubeStatusType } from '../common/status';
import { LabelDataProvider } from '../compute/cloudServers';

export function backendGroupActivityTitle(item: any, t: any) {
  return t('Backend Group') + ' ' + item.metadata.name;
}

export function backendGroupActivityID(item: any) {
  return 'detail-backend-group-' + item.metadata.name;
}

export function backendGroupDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    [
      'resID',
      '.metadata.name',
      'local-link',
      BackendGroupDetails,
      '',
      { location: 'split-right', activityTitle: backendGroupActivityTitle },
    ], // Service in namespace=default, label cloud.res.type=backend-group
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    ['vpc', '.metadata.labels.[' + VPC_RES_LABEL_KEY + ']', 'string', ''], // cloud.res.vpc label
    ['selector', '.spec.selector', 'string', ''],
    // ['ports', '.spec.ports', 'string', ''],
    ['ports', '.metadata.name', 'local-link', BackendGroupPortsDetails, 'ports-'],
    // ['snatTable', '.metadata.name', 'local-link', SNATTableDisplayComponent, 'snat-'],
  ];
  pushClos(tupleList, cols, t);

  const age = resAge(t);
  return [...cols, age];
}

export function backendGroupInputFields(t: any, vpcName?: string): InputFieldConfig[] {
  const validationRules = createValidationRules(t);

  const idx = BACKEND_GROUP_LABEL.indexOf('=');
  const key = BACKEND_GROUP_LABEL.substring(0, idx);
  const value = BACKEND_GROUP_LABEL.substring(idx + 1);
  const label_key = '$.metadata.labels.[' + key + ']';

  const VPCDataProvider: React.FC<{
    setResRecord: (data: Record<string, any>) => void;
    children?: React.ReactNode;
  }> = ({ setResRecord, children }) => {
    return (
      <CRIListProvider crdName="vpcs.kubeovn.io" labelSelector={VPC_LABEL} noLoader>
        {vpcs => {
          console.log('BackendGroup VPCDataProvider vpcs : ', vpcs);
          return (
            <DataExtractor
              items={vpcs || []}
              setResRecord={setResRecord}
              recordKey="vpcs"
              getKeyValue={item => [
                item.metadata.name,
                getJsonPathValueStr(item, '.metadata.annotations.cloudResName') +
                ' | ' +
                getJsonPathValueStr(item, '.metadata.annotations.cloudVpcNetworkCidrs'),
              ]}
            >
              {children}
            </DataExtractor>
          );
        }}
      </CRIListProvider>
    );
  };

  const vpcField: InputFieldConfig = vpcName
    ? {
      id: '$.spec.vpc.' + IGNORED_VALUE,
      label: t('VPC Network'),
      required: true,
      defaultValue: vpcName,
      disabled: true,
      type: 'text',
    }
    : {
      id: '$.spec.vpc.' + IGNORED_VALUE,
      label: t('VPC Network'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: VPCDataProvider,
      resKey: 'vpcs',
      type: 'text',
      withValues: {
        ['$.metadata.labels.[' + VPC_RES_LABEL_KEY + ']']: '$thisValue',
      },
    };

  const vpcLabelField: InputFieldConfig = vpcName
    ? {
      id: '$.metadata.labels.[' + VPC_RES_LABEL_KEY + ']',
      label: 'vpc-label',
      defaultValue: vpcName,
      disabled: true,
      hidden: true,
    }
    : {
      id: '$.metadata.labels.[' + VPC_RES_LABEL_KEY + ']',
      label: 'vpc-label',
      disabled: true,
      hidden: true,
    };

  const resFields: InputFieldConfig[] = [
    {
      id: '$.apiVersion',
      label: 'apiVersion',
      defaultValue: 'v1',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.kind',
      label: 'kind',
      defaultValue: 'Service',
      disabled: true,
      hidden: true,
    },
    {
      id: label_key,
      label: 'backend-group-label',
      defaultValue: value,
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.namespace',
      label: 'namespace',
      defaultValue: 'default',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      multiline: true,
      disabled: true,
      defaultValuePrefix: 'bendg-',
      inputWidth: '40%',
      validation: value => {
        const minLength = validationRules.minLength(10)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) return maxLength;

        return {
          isValid: /^[a-zA-Z0-9-]+$/.test(value as string),
          message: '只能包含字母、数字和中划线',
        };
      },
      helperText: '10-20个字符，只能包含字母、数字和中划线',
    },
    {
      id: '$.metadata.annotations.cloudResName',
      label: t('Res Name'),
      required: true,
      defaultValue: '',
      multiline: true,
      validation: value => {
        const minLength = validationRules.minLength(3)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) return maxLength;

        return { isValid: true };
      },
      helperText: '3-20个字符，只能包含字母、数字和中划线',
    },
    {
      id: '$.metadata.annotations.cloudResDesc',
      label: t('Res Description'),
      required: false,
      defaultValue: '',
      type: 'text',
      multiline: true,
      rows: 3,
      validation: value => {
        if ((value as string).trim().length === 0) return { isValid: true };
        const maxLength = validationRules.maxLength(500)(value);
        if (!maxLength.isValid) return maxLength;
        return { isValid: true };
      },
    },
    vpcField,
    vpcLabelField,
    /*
    {
      id: '$.spec.selector',
      label: t('Selector Label'),
      placeholder: t('Select label from VPC'),
      required: true,
      inputType: 'selectFetch',
      FetchDataProvider: LabelDataProvider,
      resKey: 'labels',
      type: 'text',
      dependsOn: '$.spec.vpc.' + IGNORED_VALUE,
      getMenuItemContent: (key: string) => {
        const idx = key.indexOf('=');
        if (idx !== -1) {
          return key;
        }
        return key;
      },
      valueType: 'keyValueObject',
      keyValueObjectConfig: {
        keyValueSeparator: '=',
        jsonPath: '$.spec.selector',
      },
    },
    */
    {
      id: '$.spec.selector',
      label: t('Selector Label'),
      placeholder: t('Select label from VPC'),
      required: true,
      inputType: 'selectFetch',
      FetchDataProvider: LabelDataProvider,
      resKey: 'labels',
      type: 'text',
      dependsOn: '$.spec.vpc.' + IGNORED_VALUE,
      getMenuItemContent: (key: string) => {
        if (key.startsWith('cloud.label.vpc')) {
          const parts = key.split('.');
          if (parts.length > 3) {
            return parts.slice(3).join('.');
          }
        }
        return key;
      },
      multiSelect: true,
      maxSelectCount: 5,
      multiValueFormat: 'object',
      valueType: 'keyValueObject',
    },
    {
      id: '$.spec.clusterIP',
      label: 'clusterIP',
      defaultValue: 'None',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.ports[0].port',
      label: t('Port'),
      required: true,
      defaultValue: '80',
      type: 'number',
      multiline: true,
      validation: value => {
        const port = Number(value);
        if (isNaN(port) || port < 1 || port > 65535) {
          return {
            isValid: false,
            message: '请输入有效的端口号 (1-65535)',
          };
        }
        return { isValid: true };
      },
      helperText: '端口号范围: 1-65535',
      withValues: {
        '$.spec.ports[0].targetPort': '$thisValue',
      },
    },
    {
      id: '$.spec.ports[0].targetPort',
      label: 'targetPort',
      disabled: true,
      hidden: true,
    },
  ];
  return resFields;
}

export function backendGroupDisplayComponent(t: any) {
  const title = 'Backend Group';

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: backendGroupInputFields(t),
      showPreview: true,
      maxWidth: 'md',
    });
  }, [t, title]);

  return (
    <ServiceListProvider namespace="default" labelSelector={BACKEND_GROUP_LABEL}>
      {items => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
            titleSideActions: [
              <CreateResourceButton
                resourceClass={ResourceClasses.Service}
                resourceName={t(title)}
                onClickFn={onClickFn}
              />,
            ],
          }}
          data={items}
          columns={backendGroupDisplayCols(t)}
          actions={backendGroupActions(t)}
        />
      )}
    </ServiceListProvider>
  );
}

// Edit Selector Button
interface EditSelectorButtonProps {
  t?: any;
  item?: any;
  afterConfirm?: () => void;
  buttonStyle?: any;
}

export function EditSelectorButton(props: EditSelectorButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const [open, setOpen] = useState(false);
  const [resRecord, setResRecord] = useState<Record<string, Record<string, string>>>({});

  const vpcLabel = item?.metadata?.labels?.[VPC_RES_LABEL_KEY];

  const inputFields: InputFieldConfig[] = useMemo(() => {
    if (!vpcLabel) return [];

    const existingSelector = item?.spec?.selector || {};
    const defaultSelectorValues = Object.entries(existingSelector).map(
      ([key, value]) => `${key}=${value}`
    );

    return [
      {
        id: '$.spec.selector',
        label: t('Selector Label'),
        placeholder: t('Select label from VPC'),
        required: true,
        inputType: 'selectFetch',
        FetchDataProvider: (props: any) => <LabelDataProvider dependValue={vpcLabel} {...props} />,
        resKey: vpcLabel,
        type: 'text',
        getMenuItemContent: (key: string) => {
          if (key.startsWith('cloud.label.vpc')) {
            const parts = key.split('.');
            if (parts.length > 3) {
              return parts.slice(3).join('.');
            }
          }
          return key;
        },
        multiSelect: true,
        maxSelectCount: 5,
        multiValueFormat: 'object',
        valueType: 'keyValueObject',
        defaultValue: defaultSelectorValues,
      },
    ];
  }, [t, item, vpcLabel]);

  const handleOpen = useCallback(() => {
    if (!vpcLabel) {
      alert(t('Backend Group does not have VPC label'));
      if (afterConfirm) {
        afterConfirm();
      }
      return;
    }
    setOpen(true);
  }, [vpcLabel, t, afterConfirm]);

  const handleClose = useCallback(() => {
    setOpen(false);
    if (afterConfirm) {
      afterConfirm();
    }
  }, [afterConfirm]);

  const applyFn = useCallback(
    (data: any) => {
      const newSelector = data?.spec?.selector || {};
      return item.patch({ spec: { selector: newSelector } });
    },
    [item]
  );

  const getMessageFn = useCallback(
    () => ({
      title: () => t('Edit Selector'),
      startMessage: () => t('Updating selector…'),
      successMessage: () => t('Selector updated.'),
      errorMessage: () => t('Error updating selector.'),
    }),
    [t]
  );

  return (
    <LabelDataProvider dependValue={vpcLabel} setResRecord={setResRecord}>
      <ActionButton
        buttonStyle={buttonStyle}
        description={t('Edit Selector')}
        icon="mdi:tag-edit"
        onClick={handleOpen}
      />
      {open && (
        <CreateResourceDialog
          resourceName={t('Edit Selector')}
          inputFields={inputFields}
          showPreview={false}
          maxWidth={{ width: 'sm', height: 'auto' }}
          resRecord={resRecord}
          onClose={handleClose}
          applyFn={applyFn}
          getMessageFn={getMessageFn}
          useClusterAction={false}
        />
      )}
    </LabelDataProvider>
  );
}

export const backendGroupActions = (t: any): RowAction[] => [
  {
    id: 'Edit Selector',
    action: ({ item, closeMenu }) => (
      <EditSelectorButton
        t={t}
        item={item}
        buttonStyle="menu"
        afterConfirm={closeMenu}
        key="edit-selector"
      />
    ),
  },
  {
    id: 'Delete Backend Group',
    action: ({ item, closeMenu }) => (
      <DeleteBackendGroupButton
        t={t}
        item={item}
        buttonStyle="menu"
        afterConfirm={closeMenu}
        key="delete-backend-group"
      />
    ),
  },
];

export function BackendGroupDetails({ resource }: DetailComponentProps) {
  const { t } = useTranslation();

  return (
    <Paper sx={{ padding: 2 }}>
      <SectionBox title={t('Backend Group Details')}>
        <NameValueTable
          rows={[
            {
              name: t('Res ID'),
              value: resource?.metadata?.name || '-',
            },
            {
              name: t('Res Name'),
              value: resource?.metadata?.annotations?.cloudResName || '-',
            },
            {
              name: t('Res Description'),
              value: resource?.metadata?.annotations?.cloudResDesc || '-',
            },
            {
              name: t('VPC Network'),
              value: resource?.metadata?.labels?.[VPC_RES_LABEL_KEY] || '-',
            },
            {
              name: t('Selector'),
              value:
                resource?.spec?.selector && Object.keys(resource.spec.selector).length > 0
                  ? JSON.stringify(resource.spec.selector)
                  : '-',
            },
            {
              name: t('Ports'),
              value:
                resource?.spec?.ports && resource.spec.ports.length > 0 ? (
                  <Link
                    detailComponent={BackendGroupPortsDetails}
                    name={resource.metadata.name}
                    namespace={resource.metadata.namespace}
                    resource={resource}
                    activityID={'backend-group-ports-' + resource.metadata.name}
                    activityTitle={t('Backend Group Ports: {{name}}', {
                      name: resource.metadata.name,
                    })}
                    location="split-right"
                  >
                    {resource.spec.ports
                      .map((port: any) => `${port.port}:${port.targetPort}`)
                      .join(', ')}
                  </Link>
                ) : (
                  '-'
                ),
            },
            {
              name: t('Cluster IP'),
              value: resource?.spec?.clusterIP || '-',
            },
            {
              name: t('Namespace'),
              value: resource?.metadata?.namespace || '-',
            },
            {
              name: t('Created At'),
              value: resource?.metadata?.creationTimestamp
                ? formatLocalDate(resource.metadata.creationTimestamp)
                : '-',
            },
          ]}
        />
      </SectionBox>
    </Paper>
  );
}

// Delete Backend Group Button
interface DeleteBackendGroupButtonProps {
  t?: any;
  item?: KubeObject;
  afterConfirm?: () => void;
  buttonStyle?: any;
}

export function DeleteBackendGroupButton(props: DeleteBackendGroupButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const [openAlert, setOpenAlert] = useState(false);

  const deleteBackendGroupFunc = useCallback(() => {
    if (!item) {
      return;
    }

    const callback = item.delete;
    const itemName = item.metadata.name;

    callback &&
      clusterAction(callback.bind(item), {
        startMessage: t('Deleting Backend Group {{ itemName }}…', { itemName }),
        cancelledMessage: t('Cancelled deleting of {{ itemName }}.', { itemName }),
        successMessage: t('Deleted Backend Group {{ itemName }}.', { itemName }),
        errorMessage: t('Error deleting Backend Group {{ itemName }}.', { itemName }),
        // startUrl: item.getListLink(),
        // errorUrl: item.getListLink(),
      });
  }, [item, t]);

  if (!item) {
    return null;
  }

  return (
    <>
      <ActionButton
        description={t('Delete Backend Group')}
        buttonStyle={buttonStyle}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon="mdi:delete-variant"
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Delete Backend Group')}
        description={
          <Grid container direction="column">
            <Grid item>
              {t('Are you sure you want to delete Backend Group {{ itemName }}?', {
                itemName: item.metadata.name,
              })}
            </Grid>
          </Grid>
        }
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Delete')}
        onConfirm={() => {
          deleteBackendGroupFunc();
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );
}

// ============================================================================
// Ports Management
// ============================================================================

// Port 资源操作函数
const PORT_STATUS_NEW = 'new';
const PORT_STATUS_AVAILABLE = 'available';
const PORT_STATUS_DELETED = 'deleted';

export function getBackendGroupPortStatus(resource: any): KubeStatusInfo {
  const statusStr = resource.jsonData?.spec?.status || resource.spec?.status;
  let status: KubeStatusType = 'unknown';
  const reason = statusStr || 'Unknown';
  if (statusStr === PORT_STATUS_AVAILABLE) status = 'success';
  else if (statusStr === PORT_STATUS_NEW) status = 'normal';
  else if (statusStr === PORT_STATUS_DELETED) status = 'error';
  return { status, reason };
}

export function BackendGroupPortStatusDisplay(resource: any) {
  return <KubeStatusDisplay resource={resource} getStatus={getBackendGroupPortStatus} />;
}

const PortJsonTemplate = {
  apiVersion: 'v1',
  kind: 'Port',
  metadata: {
    name: '',
  },
  spec: {
    port: 0,
    targetPort: 0,
    status: '',
  },
};

export interface PortInterface extends KubeObjectInterface {
  spec: {
    port: number;
    targetPort: number;
    status: string;
  };
}

export class Port extends KubeObject<PortInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'ports';
  changeDataFn = null;
  backendGroupItem: any;

  async getAuthorization() {
    return Promise.resolve({});
  }

  changeSatatus(status: string) {
    this.jsonData.spec.status = status;
  }

  isEqual(a: Port) {
    return (
      a.jsonData.spec.port === this.jsonData.spec.port &&
      a.jsonData.spec.targetPort === this.jsonData.spec.targetPort
    );
  }

  delete(): Promise<any> {
    // 标记为删除状态
    this.jsonData.spec.status = PORT_STATUS_DELETED;
    if (this.changeDataFn) {
      this.changeDataFn((prevData: Port[]) => {
        return prevData.map((item: Port) => {
          if (item.jsonData.metadata.name === this.jsonData.metadata.name) {
            return this;
          }
          return item;
        });
      });
    }
    return Promise.resolve();
  }
}

// 获取端口列表
function getPortList(
  backendGroupItem,
  portList,
  changeDataFn,
  startIndex = 0,
  status = PORT_STATUS_AVAILABLE
) {
  const portObjList: Port[] = [];

  if (!portList || portList.length < 1) {
    return portObjList;
  }
  const backendGroupName = backendGroupItem.metadata.name;

  portList.forEach((portItem, index) => {
    const portObj = JSON.parse(JSON.stringify(PortJsonTemplate));
    portObj.metadata.name = backendGroupName + '-port-' + (index + startIndex);
    portObj.spec.port = Number(portItem.port) || 0;
    portObj.spec.targetPort = Number(portItem.targetPort) || 0;
    portObj.spec.status = status;

    const portObject = new Port(portObj);
    portObject.backendGroupItem = backendGroupItem;
    portObject.changeDataFn = changeDataFn;
    portObjList.push(portObject);
  });

  return portObjList;
}

// 获取 Backend Group 的端口列表
export function getPorts(backendGroupItem, changeDataFn) {
  if (!backendGroupItem) {
    return [];
  }
  const portList = backendGroupItem.spec?.ports || [];
  return getPortList(backendGroupItem, portList, changeDataFn, 0);
}

// 批量添加新端口
export function newPorts(backendGroupItem, portList, changeDataFn, startIndex) {
  // portList 格式: [{ port: 80 }, { port: 443 }, ...]
  const portObjList = getPortList(
    backendGroupItem,
    portList,
    changeDataFn,
    startIndex,
    PORT_STATUS_NEW
  );
  if (changeDataFn) {
    changeDataFn((prevData: Port[]) => [...prevData, ...portObjList]);
  }
}

// 删除 route rule
export function deletePort(portItem) {
  portItem.changeSatatus(PORT_STATUS_DELETED);
  if (portItem.changeDataFn) {
    console.log('CloudRoute changeDataFn 001');
    portItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(portItem) ? portItem : item))
    );
  }
}

// 批量删除端口
export function deletePorts(portItems) {
  if (!portItems || portItems.length === 0) {
    return;
  }

  // 改变所有端口项的状态为已删除
  portItems.forEach(portItem => {
    portItem.changeSatatus(PORT_STATUS_DELETED);
  });

  // 一次性更新数据
  const firstItem = portItems[0];
  if (firstItem && firstItem.changeDataFn) {
    console.log('CloudPort batch delete changeDataFn 001');
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        // 在要删除的列表中找到与当前项相等的项
        const matchItem = portItems.find(deleteItem => deleteItem.isEqual(item));
        // 如果找到了（需要删除），返回已标记为删除状态的 matchItem
        // 如果没找到，保持原样返回 item
        return matchItem ? matchItem : item;
      })
    );
    console.log('CloudPort batch delete changeDataFn 002');
  }
}

// 保存端口变更
function portsPatch(backendGroupItem, portItems) {
  console.log('portsPatch backendGroupItem: ', backendGroupItem);
  console.log('portsPatch portItems: ', portItems);

  const ports = portItems.reduce((acc, portItem) => {
    if (portItem.jsonData.spec.status !== PORT_STATUS_DELETED) {
      acc.push({
        name: portItem.jsonData.metadata.name,
        port: portItem.jsonData.spec.port,
        targetPort: portItem.jsonData.spec.targetPort,
        protocol: 'TCP',
      });
    }
    return acc;
  }, []);

  console.log('portsPatch ports: ', ports);
  const patchData = { spec: { ports: ports } };
  console.log('portsPatch patchData: ', patchData);
  return backendGroupItem.patch(patchData);
}

export function backendGroupPortsPath(backendGroupItem, portItems) {
  return portsPatch(backendGroupItem, portItems);
}

// 添加端口按钮组件
export function AddPortButton({ afterConfirm, resName }: any) {
  const { t } = useTranslation('kube-ovn-plugin');

  // 字段配置
  const fields: any = [
    {
      key: 'port',
      type: 'number',
      label: t('Port'),
      gridXs: 12,
      defaultValue: 80,
      required: true,
      validation: (value: any) => {
        const num = Number(value);
        if (num < 1 || num > 65535) {
          return t('Port must be between 1 and 65535');
        }
        return null;
      },
    },
  ];

  // 行级验证 - 检查端口是否重复
  const validateRow = (): Record<string, string> => {
    return {};
  };

  // 自定义输出转换 - 将 { port } 转换为 { port, targetPort }
  const transformOutput = (records: any[]) => {
    return records.map(record => ({
      port: Number(record.port),
      targetPort: Number(record.port),
    }));
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      title={t('Add {{resName}}', { resName: resName })}
      description={t('Add ports to Backend Group. Port and targetPort will be the same.')}
      buttonLabel={resName}
      buttonIcon="mdi:plus-circle"
      buttonDescription={t('Add {{resName}}', { resName: resName })}
      validateRow={validateRow}
      dialogSize="small"
      duplicateConfig={{
        enabled: true,
        fields: ['port'],
      }}
      behavior={{
        minRows: 1,
        maxRows: 20,
        addButtonText: t('Add Port'),
      }}
      outputConfig={{
        transform: transformOutput,
        excludeFields: ['id'],
      }}
      onConfirm={data => {
        console.log('Ports:', data);
        afterConfirm(data);
      }}
    />
  );
}

// 端口列表显示列
export function portDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['port', '.spec.port', 'number', ''],
    ['targetPort', '.spec.targetPort', 'number', ''],
    ['status', '.spec.status', 'function', BackendGroupPortStatusDisplay],
  ];
  pushClos(tupleList, cols, t);
  return cols;
}

// 端口详情页组件
export function BackendGroupPortsDetails(props: DetailComponentProps) {
  // const { name } = props;
  const { resource } = props;
  const realName = resource.metadata.name;
  const { t } = useTranslation('kube-ovn-plugin');

  console.log('BackendGroupPortsDetails running...', props, realName);

  // 批量删除 route rules
  const deleteMultipleButtonProps = useMemo(() => {
    return {
      batchDeleteFn: deletePorts,
    };
  }, []);

  return (
    <ServiceProvider namespace="default" name={realName}>
      {item => {
        return (
          <ItemsDialog
            noDialog
            item={item}
            open
            saveLabel={t('Apply')}
            title={t('Ports')}
            aria-label={t('Ports')}
            getTableListData={getPorts}
            onSave={backendGroupPortsPath}
            newTableItems={newPorts}
            itemsColumns={portDisplayCols(t)}
            addButton={AddPortButton}
            resName={t('Ports')}
            actions={portActions(t)}
            deleteMultipleButtonProps={deleteMultipleButtonProps}
          />
        );
      }}
    </ServiceProvider>
  );
}

// 行操作：删除端口
export const portActions = (t: any): any[] => [
  {
    id: 'Delete Port',
    action: ({ item, closeMenu }: any) => (
      <ActionButton
        buttonStyle="menu"
        description={t('Delete')}
        icon="mdi:delete-variant"
        onClick={() => {
          const message = t('Are you sure you want to delete port {{port}}?', {
            port: item.jsonData.spec.port,
          });
          if (confirm(message)) {
            // item.delete();
            deletePort(item);
            if (closeMenu) {
              closeMenu();
            }
          }
        }}
      />
    ),
  },
];
