import { Icon } from '@iconify/react';
import { clusterAction, useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { remove } from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import {
  NameValueTable,
  SectionBox,
  SectionHeader,
  SimpleTable,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import Empty from '@kinvolk/headlamp-plugin/lib/CommonComponents/EmptyContent';
import { ResourceClasses } from '@kinvolk/headlamp-plugin/lib/k8s';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import { getCluster } from '@kinvolk/headlamp-plugin/lib/Utils';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import React, { useCallback, useMemo, useState } from 'react';
import { ENVOY_GATEWAY_LABEL, ENVOY_ROUTE_GW_LABEL_KEY } from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValueStr } from '../../utils/jsonUtil';
import { asyncAction, confirmAsyncAction, InfoCard, resAge } from '../common/common';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { getSubnetDataProvider, getVPCDataProvider } from '../common/DataProvider';
import { formatLocalDate, ResDetailsRenderer } from '../common/Details';
import { createValidationRules, InputFieldConfig } from '../common/Form';
import { ItemsDialog } from '../common/ItemsDialog';
import { DetailComponentProps } from '../common/Link/Link';
import { Link } from '../common/Link/Link';
import { MultiRowFormEditorV2 } from '../common/MultiRowFormEditorV2';
import ResourceListView from '../common/ResourceListView/ResourceListView';
import { RowAction } from '../common/ResourceListView/ResourceTable';
import { CRIListProvider, CRIProvider } from '../common/ResourceProvider';
import { TabContentProps, TabDetails, TabItem } from '../common/TabDetails';
import {
  CreateHttpRouteButton,
  getRule,
  HttpRouteDetails,
  HttpRouteDetailsNew,
} from './gwRoute/HttpRoute';

// ============================================================================
// Gateway 列表展示及创建
// 列中包含gw的监听器详情页链接
// ============================================================================

export function gatewayActivityTitle(item: any, t: any) {
  return t('Gateway') + ' ' + item.metadata.name;
}

export function gatewayActivityID(item: any) {
  return 'detail-gateway-' + item.metadata.name;
}

export function gatewayDisplayCols(t: any) {
  const cols = [];
  // GatewayDetails
  const tupleList = [
    [
      'resID',
      '.metadata.name',
      'local-link',
      GatewayListenersDetailsTab,
      '',
      {
        location: 'split-right',
        activityTitle: gatewayActivityTitle,
      },
    ],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    // GatewayListenersDetails GatewayListenersDetailsTab  GatewayListenersDetailsNew
    ['listeners', '.metadata.name', 'local-link', GatewayListenersDetails, 'listeners-'],
  ];
  pushClos(tupleList, cols, t);

  const age = resAge(t);
  return [...cols, age];
}

export function gatewayInputFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  const resFields: InputFieldConfig[] = [
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      multiline: true,
      disabled: true,
      defaultValuePrefix: 'egw-',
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
    {
      id: '$.tmp.vpc',
      label: t('VPC Network'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: getVPCDataProvider(),
      resKey: 'vpcs',
      type: 'text',
    },
    {
      id: '$.tmp.subnet',
      label: t('Subnet'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: getSubnetDataProvider(),
      resKey: 'subnets',
      type: 'text',
      dependsOn: '$.tmp.vpc',
    },
    /*
    listeners[0]:
    - name: ewl- + 8位uuid
      protocol: HTTP    select
      port: 8080
    */
    {
      id: '$.spec.listeners[0].name',
      label: t('Listener Res ID'),
      required: true,
      disabled: true,
      defaultValuePrefix: 'egwl-',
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
      id: '$.spec.listeners[0].protocol',
      label: t('Listener Protocol'),
      required: true,
      defaultValue: 'HTTP',
      inputWidth: '40%',
      inputType: 'select',
      resKey: 'listener-protocol',
    },
    {
      id: '$.spec.listeners[0].port',
      label: t('Listener Port'),
      required: true,
      defaultValue: 80,
      inputType: 'text',
      type: 'number',
      // 校验端口范围
      validation: value => {
        return validationRules.port(value as string);
      },
    },
    {
      id: '$.spec.listeners[0].hostname',
      label: t('Listener Hostname'),
      required: false,
      defaultValue: '',
      inputType: 'text',
      // 校验域名
      validation: value => {
        return validationRules.hostname(value as string);
      },
    },
  ];
  return resFields;
}

function inputPostProcessor(jsonData: Record<string, any>): Record<string, any> {
  jsonData.apiVersion = 'gateway.networking.k8s.io/v1';
  jsonData.kind = 'Gateway';

  // 如果不存在 metadata 创建， 不存在 labels 也创建
  if (!jsonData.metadata) jsonData.metadata = {};
  jsonData.metadata.namespace = 'default';

  if (!jsonData.metadata.labels) jsonData.metadata.labels = {};
  const idx = ENVOY_GATEWAY_LABEL.indexOf('=');
  const key = ENVOY_GATEWAY_LABEL.substring(0, idx);
  const value = ENVOY_GATEWAY_LABEL.substring(idx + 1);
  jsonData.metadata.labels[key] = value;

  // '$.spec.gatewayClassName': '{{$.spec.vpc.' + IGNORED_VALUE + '}}-{{$.spec.subnet.' + IGNORED_VALUE + '}}',
  // '$.tmp.vpc'
  const vpcName = jsonData?.tmp?.vpc;
  const subnetName = jsonData?.tmp?.subnet;
  if (vpcName && subnetName) {
    if (!jsonData.spec) jsonData.spec = {};
    jsonData.spec.gatewayClassName = vpcName + '-' + subnetName;
  } else {
    if (jsonData.spec?.gatewayClassName) {
      delete jsonData.spec.gatewayClassName;
    }
  }
  if (jsonData?.tmp) {
    delete jsonData.tmp;
  }

  return jsonData;
}

export function gatewayDisplayComponent(t: any) {
  const title = 'Gateway';
  const [resRecord] = useState<Record<string, Record<string, string>>>({
    'listener-protocol': { HTTP: 'http', HTTPS: 'https', TCP: 'tcp' },
  });

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      resRecord: resRecord,
      inputFields: gatewayInputFields(t),
      postProcessor: inputPostProcessor,
      showPreview: true,
      maxWidth: 'md',
    });
  }, [t, title, resRecord]);

  return (
    <CRIListProvider
      crdName="gateways.gateway.networking.k8s.io"
      labelSelector={ENVOY_GATEWAY_LABEL}
    >
      {items => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
            titleSideActions: [
              <CreateResourceButton
                resourceClass={ResourceClasses.Gateway}
                resourceName={t(title)}
                onClickFn={onClickFn}
              />,
            ],
          }}
          data={items}
          columns={gatewayDisplayCols(t)}
          actions={gatewayActions(t)}
        />
      )}
    </CRIListProvider>
  );
}

// ============================================================================
// Gateway 行操作
// ============================================================================

export const gatewayActions = (t: any): RowAction[] => [
  {
    id: 'Delete Gateway',
    action: ({ item, closeMenu }) => (
      <DeleteGatewayButton
        t={t}
        item={item}
        buttonStyle="menu"
        afterConfirm={closeMenu}
        key="delete-gateway"
      />
    ),
  },
];

interface DeleteGatewayButtonProps {
  t?: any;
  item?: KubeObject;
  afterConfirm?: () => void;
  buttonStyle?: any;
}

export function DeleteGatewayButton(props: DeleteGatewayButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const [openAlert, setOpenAlert] = useState(false);

  const deleteGatewayFunc = useCallback(() => {
    if (!item) {
      return;
    }

    const callback = item.delete;
    const itemName = item.metadata.name;

    callback &&
      clusterAction(callback.bind(item), {
        startMessage: t('Deleting Gateway {{ itemName }}…', { itemName }),
        cancelledMessage: t('Cancelled deleting of {{ itemName }}.', { itemName }),
        successMessage: t('Deleted Gateway {{ itemName }}.', { itemName }),
        errorMessage: t('Error deleting Gateway {{ itemName }}.', { itemName }),
      });
  }, [item, t]);

  if (!item) {
    return null;
  }

  return (
    <>
      <ActionButton
        description={t('Delete Gateway')}
        buttonStyle={buttonStyle}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon="mdi:delete-variant"
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Delete Gateway')}
        description={
          <Grid container direction="column">
            <Grid item>
              {t('Are you sure you want to delete Gateway {{ itemName }}?', {
                itemName: item.metadata.name,
              })}
            </Grid>
          </Grid>
        }
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Delete')}
        onConfirm={() => {
          deleteGatewayFunc();
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );
}

// ============================================================================
// Gateway 详情页 tmp
// ============================================================================

export function GatewayDetails({ resource }: DetailComponentProps) {
  const { t } = useTranslation();

  return (
    <Paper sx={{ padding: 2 }}>
      <SectionBox title={t('Gateway Details')}>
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
              name: t('Gateway Class Name'),
              value: resource?.spec?.gatewayClassName || '-',
            },
            {
              name: t('Listeners'),
              value:
                resource?.spec?.listeners && resource.spec.listeners.length > 0 ? (
                  <Link
                    detailComponent={GatewayListenersDetails}
                    name={resource.metadata.name}
                    namespace={resource.metadata.namespace}
                    resource={resource}
                    activityID={'gateway-listeners-' + resource.metadata.name}
                    activityTitle={t('Gateway Listeners: {{name}}', {
                      name: resource.metadata.name,
                    })}
                    location="split-right"
                  >
                    {resource.spec.listeners.map((l: any) => l.name).join(', ')}
                  </Link>
                ) : (
                  '-'
                ),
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

// ============================================================================
// Listeners kubeobj in gw
// ============================================================================
const LISTENER_STATUS = {
  AVAILABLE: 'available',
  NEW: 'new',
  DELETED: 'deleted',
} as const;

const ListenerJsonTemplate = {
  apiVersion: 'gateway.networking.k8s.io/v1',
  kind: 'Listener',
  metadata: {
    name: '',
  },
  spec: {
    name: '',
    protocol: '',
    port: 0,
    hostname: '',
    routename: '',
    status: '',
  },
};

export interface ListenerInterface extends KubeObjectInterface {
  spec: {
    name: string;
    protocol: string;
    port: number;
    hostname: string;
    routename: string;
    status: string;
  };
}

export class Listener extends KubeObject<ListenerInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'listeners';
  changeDataFn = null;
  gatewayItem: any;

  async getAuthorization() {
    return Promise.resolve({});
  }

  isEqual(a: Listener) {
    return a.jsonData.spec.name === this.jsonData.spec.name;
  }
}

// Listener 配置接口
interface ListenerConfig {
  gatewayItem: any;
  listenerList: any[];
  changeDataFn?: any;
  startIndex?: number;
  status?: string;
  routeItems?: any[];
}

// 获取 listener 列表
function getListenerList(config: ListenerConfig) {
  const {
    gatewayItem,
    listenerList,
    changeDataFn,
    startIndex = 0,
    status = LISTENER_STATUS.AVAILABLE,
    routeItems = [],
  } = config;
  const listenerObjList: Listener[] = [];

  if (!listenerList || listenerList.length < 1) {
    return listenerObjList;
  }
  const gatewayName = gatewayItem.metadata.name;

  listenerList.forEach((listenerItem, index) => {
    const listenerObj = JSON.parse(JSON.stringify(ListenerJsonTemplate));
    listenerObj.metadata.name = gatewayName + '-listener-' + (index + startIndex);
    listenerObj.spec.name = listenerItem.name;
    listenerObj.spec.protocol = listenerItem.protocol;
    listenerObj.spec.port = Number(listenerItem.port) || 0;
    listenerObj.spec.hostname = listenerItem.hostname;
    listenerObj.spec.status = status;
    if (routeItems) {
      const routeItem = routeItems.find(
        item =>
          getJsonPathValueStr(item, '.spec.parentRefs[0].name') === gatewayName &&
          getJsonPathValueStr(item, '.spec.parentRefs[0].sectionName') === listenerItem.name
      );
      listenerObj.spec.routename = routeItem?.metadata.name || '';
    }

    const listenerObject = new Listener(listenerObj);
    listenerObject.gatewayItem = gatewayItem;
    listenerObject.changeDataFn = changeDataFn;
    listenerObjList.push(listenerObject);
  });

  return listenerObjList;
}

// 获取 Gateway 的 listener 列表
export function getListeners(gatewayItem, changeDataFn) {
  if (!gatewayItem) {
    return [];
  }
  const jsonData = gatewayItem.jsonData || gatewayItem;
  const listenerList = jsonData?.spec?.listeners || [];
  return getListenerList({ gatewayItem, listenerList, changeDataFn, startIndex: 0 });
}

export function getListenersWithrouteItems(routeItems) {
  return (gatewayItem, changeDataFn) => {
    if (!gatewayItem) {
      return [];
    }
    const jsonData = gatewayItem.jsonData || gatewayItem;
    const listenerList = jsonData?.spec?.listeners || [];
    return getListenerList({ gatewayItem, listenerList, changeDataFn, startIndex: 0, routeItems });
  };
}

// 批量添加新 listener
export function newListeners(gatewayItem, listenerList, changeDataFn, startIndex) {
  // listenerList 格式: [{ name: 'gwl-xxx', protocol: 'HTTP', port: 9090 }, ...]
  const listenerObjList = getListenerList({
    gatewayItem,
    listenerList,
    changeDataFn,
    startIndex,
    status: LISTENER_STATUS.NEW,
  });
  if (changeDataFn) {
    changeDataFn((prevData: Listener[]) => [...prevData, ...listenerObjList]);
  }
}

// 删除 listener
export function deleteListener(listenerItem) {
  listenerItem.jsonData.spec.status = LISTENER_STATUS.DELETED;
  if (listenerItem.changeDataFn) {
    listenerItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(listenerItem) ? listenerItem : item))
    );
  }
}

// 批量删除 listener
export function deleteListeners(listenerItems) {
  if (!listenerItems || listenerItems.length === 0) {
    return;
  }

  // 改变所有 listener 项的状态为已删除
  listenerItems.forEach(listenerItem => {
    listenerItem.jsonData.spec.status = LISTENER_STATUS.DELETED;
  });

  // 一次性更新数据
  const firstItem = listenerItems[0];
  if (firstItem && firstItem.changeDataFn) {
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        // 在要删除的列表中找到与当前项相等的项
        const matchItem = listenerItems.find(deleteItem => deleteItem.isEqual(item));
        // 如果找到了（需要删除），返回已标记为删除状态的 matchItem
        // 如果没找到，保持原样返回 item
        return matchItem ? matchItem : item;
      })
    );
  }
}

// 保存 listener 变更
function listenersPatch(gatewayItem, listenerItems) {
  const jsonData = gatewayItem.jsonData || gatewayItem;
  const existingListeners = jsonData?.spec?.listeners || [];

  const processedListeners = existingListeners.map((existing: any) => {
    const modifiedItem = listenerItems.find(
      (item: any) => item.jsonData?.spec?.name === existing.name
    );
    if (modifiedItem) {
      if (modifiedItem.jsonData.spec.status === LISTENER_STATUS.DELETED) {
        return null;
      }
      const listener: any = {
        name: modifiedItem.jsonData.spec.name,
        protocol: modifiedItem.jsonData.spec.protocol,
        port: modifiedItem.jsonData.spec.port,
      };
      const hostname = modifiedItem.jsonData.spec.hostname || existing.hostname;
      if (hostname) {
        listener.hostname = hostname;
      }
      return listener;
    }
    return existing;
  }).filter(Boolean);

  const newListeners = listenerItems
    .filter((item: any) => item.jsonData.spec.status === LISTENER_STATUS.NEW)
    .map((item: any) => {
      const listener: any = {
        name: item.jsonData.spec.name,
        protocol: item.jsonData.spec.protocol,
        port: item.jsonData.spec.port,
      };
      if (item.jsonData.spec.hostname) {
        listener.hostname = item.jsonData.spec.hostname;
      }
      return listener;
    });

  const listeners = [...processedListeners, ...newListeners];

  const patchData = { spec: { listeners: listeners } };
  return gatewayItem.patch(patchData);
}

export function gatewayListenersPath(gatewayItem, listenerItems) {
  return listenersPatch(gatewayItem, listenerItems);
}

/////////////////////////////////////////////////////////////
// Listener 详情页
////////////////////////////////////////////////////////////

// Listener 详情页批量添加按钮
export function AddListenerButton({ afterConfirm, resName, gatewayItem }: any) {
  const { t } = useTranslation('kube-ovn-plugin');
  const validationRules = createValidationRules(t);
  const [resRecord] = useState<Record<string, Record<string, string>>>({
    'listener-protocol': { HTTP: 'http', HTTPS: 'https', TCP: 'tcp' },
  });

  // 字段配置 - 使用 useMemo 缓存
  const fields: InputFieldConfig[] = useMemo(() => {
    const vr = validationRules;
    return [
      {
        id: 'name',
        type: 'text',
        label: t('Name'),
        disabled: true,
        gridSm: 3,
        defaultValuePrefix: 'egwl-',
        required: true,
      },
      {
        id: 'protocol',
        inputType: 'select',
        label: t('Protocol'),
        gridSm: 2,
        defaultValue: 'HTTP',
        required: true,
        resKey: 'listener-protocol',
      },
      {
        id: 'port',
        type: 'number',
        label: t('Port'),
        gridSm: 2,
        defaultValue: 80,
        required: true,
        validation: value => {
          return vr.port(value as string);
        },
      },
      {
        id: 'hostname',
        label: 'hostname',
        required: false,
        defaultValue: '',
        inputType: 'text',
        gridSm: 5,
        validation: value => {
          return vr.hostname(value as string);
        },
      },
    ];
  }, [t, validationRules]);

  const handleConfirm = useCallback(
    (data: any) => {
      if (gatewayItem && data && data.length > 0) {
        const listenerItems = data.map((item: any) => {
          const listenerObj = JSON.parse(JSON.stringify(ListenerJsonTemplate));
          listenerObj.metadata.name = gatewayItem.metadata.name + '-listener-' + Date.now();
          listenerObj.spec.name = item.name;
          listenerObj.spec.protocol = item.protocol;
          listenerObj.spec.port = Number(item.port) || 0;
          listenerObj.spec.hostname = item.hostname || '';
          listenerObj.spec.status = LISTENER_STATUS.NEW;
          const listenerObject = new Listener(listenerObj);
          listenerObject.gatewayItem = gatewayItem;
          return listenerObject;
        });

        asyncAction(
          async () => {
            await listenersPatch(gatewayItem, listenerItems);
          },
          {
            startMessage: t('Creating listener…'),
            successMessage: t('Listener created successfully.'),
            errorMessage: t('Failed to create listener.'),
          }
        );
      }
      if (afterConfirm) {
        afterConfirm(data);
      }
    },
    [afterConfirm, gatewayItem, t]
  );

  console.log('test 321 MultiRowFormEditorV2 :', fields);

  return (
    <MultiRowFormEditorV2
      fields={fields}
      resRecord={resRecord}
      title={t('Add {{resName}}', { resName: resName })}
      description={t('Add listeners to Gateway.')}
      buttonLabel={resName}
      buttonIcon="mdi:plus"
      buttonDescription={t('Add {{resName}}', { resName: resName })}
      buttonStyle="contained"
      dialogSize="medium"
      behavior={{
        minRows: 1,
        maxRows: 20,
        addButtonText: t('Add Listener'),
      }}
      onConfirm={handleConfirm}
    />
  );
}

// Listener 列表显示列
export function listenerDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['name', '.spec.name', 'string', ''],
    ['protocol', '.spec.protocol', 'string', ''],
    ['port', '.spec.port', 'number', ''],
    ['hostname', '.spec.hostname', 'string', ''],
    // ['routeInfo', '.spec.routename', 'string', ''],
    ['routeInfo', '.spec.routename', 'local-link', HttpRouteDetails, ''],
    // HttpRouteDetailsNew
    ['routeInfo2', '.spec.routename', 'local-link', HttpRouteDetailsNew, ''],
    ['status', '.spec.status', 'string', ''],
  ];
  pushClos(tupleList, cols, t);
  return cols;
}

// Listener 详情页组件
export function GatewayListenersDetails(props: DetailComponentProps) {
  const { resource } = props;
  const realName = resource.metadata.name;
  const { t } = useTranslation('kube-ovn-plugin');

  console.log('GatewayListenersDetails running...', props, realName);

  // 批量删除 listeners
  const deleteMultipleButtonProps = useMemo(() => {
    return {
      batchDeleteFn: deleteListeners,
    };
  }, []);

  return (
    <CRIProvider
      crdName="gateways.gateway.networking.k8s.io"
      criName={realName}
      namespace="default"
    >
      {item => {
        const labelSelector = ENVOY_ROUTE_GW_LABEL_KEY + realName + '=' + realName;
        console.log('GatewayListenersDetails labelSelector', labelSelector);
        // httproutes.gateway.networking.k8s.io
        return (
          <CRIListProvider
            crdName="httproutes.gateway.networking.k8s.io"
            labelSelector={labelSelector}
            namespace="default"
          >
            {routeItems => {
              console.log('GatewayListenersDetails', routeItems, labelSelector);
              const getListenersFn = getListenersWithrouteItems(routeItems);
              return (
                <ItemsDialog
                  noDialog
                  item={item}
                  open
                  saveLabel={t('Apply')}
                  title={t('Listeners')}
                  aria-label={t('Listeners')}
                  getTableListData={getListenersFn}
                  onSave={gatewayListenersPath}
                  newTableItems={newListeners}
                  itemsColumns={listenerDisplayCols(t)}
                  addButton={AddListenerButton}
                  resName={t('Listeners')}
                  actions={listenerActions(t)}
                  deleteMultipleButtonProps={deleteMultipleButtonProps}
                />
              );
            }}
          </CRIListProvider>
        );
      }}
    </CRIProvider>
  );
}

// listener行操作：1. 删除 2. 添加路由规则  3. 删除路由规则 <todo>
export const listenerActions = (t: any): any[] => [
  {
    id: 'Delete Listener',
    action: ({ item, closeMenu }: any) => (
      <ActionButton
        buttonStyle="menu"
        description={t('Delete')}
        icon="mdi:delete-variant"
        onClick={() => {
          const message = t('Are you sure you want to delete listener {{name}}?', {
            name: item.jsonData.spec.name,
          });
          if (confirm(message)) {
            deleteListener(item);
            if (closeMenu) {
              closeMenu();
            }
          }
        }}
      />
    ),
  },
  {
    id: 'Create Http Route',
    action: ({ item, closeMenu }: any) => (
      <CreateHttpRouteButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
];

// ============================================================================
// Gateway Listeners Details New
// ============================================================================
export function GatewayListenersDetailsNew(props: DetailComponentProps) {
  const { name, resource } = props;
  const { t } = useTranslation('kube-ovn-plugin');
  const RoutelabelSelector = ENVOY_ROUTE_GW_LABEL_KEY + name + '=' + name;

  // httproutes.gateway.networking.k8s.io
  // ENVOY_ROUTE_GW_LABEL_KEY   cloud.res.route.gw.{gwName}={gwName}
  // <ResDetailsRenderer item={resource} extraInfo={() => []} extraSections={VpcExtraSections} />
  return (
    <CRIListProvider
      namespace="default"
      crdName="httproutes.gateway.networking.k8s.io"
      labelSelector={RoutelabelSelector}
    >
      {routeItems => <GatewayListenerSections resource={resource} routeItems={routeItems} t={t} />}
    </CRIListProvider>
  );
}

function GatewayListenerSections({ resource, routeItems, t }) {
  console.log('GatewayListenerSections:', { resource, routeItems });

  const Sections = useMemo(
    () => getListenerSections(resource, routeItems, t),
    [resource, routeItems, t]
  );
  const sectionsFn = (item: KubeObjectInterface | null) => (item ? Sections : []);
  return <ResDetailsRenderer item={resource} extraInfo={() => []} extraSections={sectionsFn} />;
}

function getListenerSections(gwItem: any, routeItems: any[], t: any) {
  // 获取 listtener
  const ListerObj = getListeners(gwItem, null);
  if (ListerObj.length === 0) {
    return [
      {
        id: 'no-listeners-found',
        section: (
          <SectionBox title={t('Vpc Subnets')}>
            <Paper variant="outlined">
              <Empty>{t('No vpc subnets found')}</Empty>
            </Paper>
          </SectionBox>
        ),
      },
    ];
  }

  const gwName = gwItem.metadata.name;

  const Sections = [];

  ListerObj.forEach((item: any) => {
    const lName = getJsonPathValueStr(item, '.spec.name');
    // routeItems 中获取name 为 lName 的item
    let routeItem = null;
    if (Array.isArray(routeItems) && routeItems.length > 0) {
      //routeItem = routeItems.find(item => item.metadata.name === lName);
      routeItem = routeItems.find(
        item => getJsonPathValueStr(item, '.spec.parentRefs[0].sectionName') === lName
      );
    }
    const routeName = routeItem ? getJsonPathValueStr(routeItem, '.metadata.name') : '';
    const ruleObj = getRule(routeItem);
    console.log('GatewayListenerSections: routeItem', routeItem, ruleObj);
    const cc = (
      <SectionBox key={`gw-${gwName}-listener-${lName}-${routeName}`} outterBoxProps={{ pb: 3 }}>
        <SectionHeader noPadding title={`gw-${gwName}-listener-${lName}`} headerStyle="label" />
        {!ruleObj && <Empty>{t('No rules found')}</Empty>}
        {ruleObj && (
          <>
            <SectionHeader noPadding title={'matches'} headerStyle="label" />
            <SimpleTable
              data={ruleObj.matcheItems}
              columns={[
                {
                  label: 'path type',
                  getter: item => getJsonPathValueStr(item, '.spec.type'),
                },
                {
                  label: 'path value',
                  getter: item => getJsonPathValueStr(item, '.spec.value'),
                },
                {
                  label: 'path status',
                  getter: item => getJsonPathValueStr(item, '.spec.status'),
                },
              ]}
            />
            <SectionHeader noPadding title={'backendRefs'} headerStyle="label" />
            <SimpleTable
              data={ruleObj.backendRefItems}
              columns={[
                {
                  label: 'backend name',
                  getter: item => getJsonPathValueStr(item, '.spec.name'),
                },
                {
                  label: 'backend port',
                  getter: item => getJsonPathValueStr(item, '.spec.port'),
                },
                {
                  label: 'backend weight',
                  getter: item => getJsonPathValueStr(item, '.spec.weight'),
                },
                {
                  label: 'backend status',
                  getter: item => getJsonPathValueStr(item, '.spec.status'),
                },
              ]}
            />
          </>
        )}
      </SectionBox>
    );
    Sections.push({ id: `gw-${gwName}-listener-${lName}`, section: cc });
  });

  return Sections;
}

// ============================================================================
// Gateway Listeners Details Tab (使用 TabDetails 组件)
// ============================================================================

interface ListenerTabContentProps extends TabContentProps {
  t: any;
  routeItems: any[];
  gatewayName: string;
  listener: any;
  onHasChanges?: (listenerName: string, hasChanges: boolean) => void;
}

function ListenerTabContent(props: ListenerTabContentProps) {
  const { listener, t, onHasChanges } = props;
  const listenerName = getJsonPathValueStr(listener, '.spec.name');
  const listenerProtocol = getJsonPathValueStr(listener, '.spec.protocol');
  const listenerPort = getJsonPathValueStr(listener, '.spec.port');
  const listenerHostname = getJsonPathValueStr(listener, '.spec.hostname');
  const listenerStatus = getJsonPathValueStr(listener, '.spec.status');
  const routeName = getJsonPathValueStr(listener, '.spec.routename');

  const hasHttpRoute = !!routeName;

  const handleHttpRouteHasChanges = useCallback(
    (hasChanges: boolean) => {
      onHasChanges?.(listenerName, hasChanges);
    },
    [listenerName, onHasChanges]
  );

  const handleDeleteListener = useCallback(() => {
    if (hasHttpRoute) {
      alert(
        t('Cannot delete listener with associated HTTPRoute. Please delete the HTTPRoute first.')
      );
      return;
    }

    const gatewayJsonData = listener.gatewayItem?.jsonData || listener.gatewayItem;
    const totalListeners = gatewayJsonData?.spec?.listeners?.length || 0;
    if (totalListeners <= 1) {
      alert(
        t('Cannot delete the last listener. If you need to remove this Gateway, please delete the entire Gateway instead.')
      );
      return;
    }

    confirmAsyncAction(
      async () => {
        listener.jsonData.spec.status = LISTENER_STATUS.DELETED;
        await listenersPatch(listener.gatewayItem, [listener]);
      },
      {
        confirmMessage: t('Are you sure you want to delete listener {{name}}?', {
          name: listenerName,
        }),
        startMessage: t('Deleting listener {{name}}…', { name: listenerName }),
        successMessage: t('Listener {{name}} deleted successfully.', { name: listenerName }),
        errorMessage: t('Failed to delete listener {{name}}.', { name: listenerName }),
      }
    );
  }, [listener, listenerName, hasHttpRoute, t]);

  const handleDeleteHttpRoute = useCallback(() => {
    if (!routeName) return;

    confirmAsyncAction(
      async () => {
        const clusterName = getCluster();
        await remove(
          `/apis/gateway.networking.k8s.io/v1/namespaces/default/httproutes/${routeName}`,
          { cluster: clusterName }
        );
      },
      {
        confirmMessage: t('Are you sure you want to delete HTTPRoute {{name}}?', {
          name: routeName,
        }),
        startMessage: t('Deleting HTTPRoute {{name}}…', { name: routeName }),
        successMessage: t('HTTPRoute {{name}} deleted successfully.', { name: routeName }),
        errorMessage: t('Failed to delete HTTPRoute {{name}}.', { name: routeName }),
      }
    );
  }, [routeName, t]);

  return (
    <Box sx={{ py: 2 }}>
      <InfoCard
        title={listenerName}
        subtitle={`${listenerProtocol}:${listenerPort}`}
        fields={[
          { label: t('Protocol'), value: listenerProtocol },
          { label: t('Port'), value: listenerPort },
          { label: t('Hostname'), value: listenerHostname || '-' },
          { label: t('Status'), value: listenerStatus || '-' },
        ]}
        actions={[
          <Button
            key="delete"
            variant="outlined"
            color="error"
            size="small"
            startIcon={<Icon icon="mdi:delete-variant" />}
            onClick={handleDeleteListener}
            disabled={hasHttpRoute}
          >
            {t('Delete')}
          </Button>,
          hasHttpRoute && (
            <Button
              key="delete-route"
              variant="outlined"
              color="warning"
              size="small"
              startIcon={<Icon icon="mdi:delete" />}
              onClick={handleDeleteHttpRoute}
            >
              {t('Delete HTTPRoute')}
            </Button>
          ),
          <CreateHttpRouteButton
            key="create-route"
            t={t}
            item={listener}
            disabled={hasHttpRoute}
            afterConfirm={() => { }}
          />,
        ].filter(Boolean)}
      />

      <Box sx={{ mt: 3 }}>
        <SectionHeader noPadding title={t('HttpRoute')} headerStyle="subsection" />
        {hasHttpRoute ? (
          <Box sx={{ mt: 2 }}>
            <HttpRouteDetailsNew resource={listener} onHasChanges={handleHttpRouteHasChanges} />
          </Box>
        ) : (
          <Paper variant="outlined" sx={{ p: 4, mt: 2, textAlign: 'center' }}>
            <Empty>
              {t('No HttpRoute found. You can create one to associate with this Listener.')}
            </Empty>
          </Paper>
        )}
      </Box>
    </Box>
  );
}

export function GatewayListenersDetailsTab(props: DetailComponentProps) {
  const { name } = props;
  const { t } = useTranslation('kube-ovn-plugin');
  const routeLabelSelector = ENVOY_ROUTE_GW_LABEL_KEY + name + '=' + name;

  const [unsavedChanges, setUnsavedChanges] = useState<Record<string, boolean>>({});

  const handleHasChanges = useCallback((listenerName: string, hasChanges: boolean) => {
    setUnsavedChanges(prev => ({
      ...prev,
      [listenerName]: hasChanges,
    }));
  }, []);

  const handleTabChange = useCallback(
    async (newTabId: string, currentTabId: string) => {
      if (unsavedChanges[currentTabId]) {
        const confirmed = window.confirm(
          t('You have unsaved changes in the current tab. Are you sure you want to switch? Changes will be lost.')
        );
        return confirmed;
      }
      return true;
    },
    [unsavedChanges, t]
  );

  return (
    <CRIProvider
      crdName="gateways.gateway.networking.k8s.io"
      criName={name}
      namespace="default"
    >
      {(gatewayItem: any) => {
        if (!gatewayItem) {
          return (
            <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
              <Empty>{t('Loading...')}</Empty>
            </Paper>
          );
        }

        const baseListeners = getListeners(gatewayItem, null);
        if (baseListeners.length === 0) {
          return (
            <Paper variant="outlined" sx={{ p: 4, textAlign: 'center' }}>
              <Empty>{t('No Listeners found')}</Empty>
            </Paper>
          );
        }

        const defaultTabName = baseListeners.length > 0 ? getJsonPathValueStr(baseListeners[0], '.spec.name') : '';

        return (
          <CRIListProvider
            namespace="default"
            crdName="httproutes.gateway.networking.k8s.io"
            labelSelector={routeLabelSelector}
          >
            {routeItems => {
              const listenersWithRoutes = getListenersWithrouteItems(routeItems)(gatewayItem, null);

              const tabs: TabItem[] = listenersWithRoutes.map((listener: any) => {
                const listenerName = getJsonPathValueStr(listener, '.spec.name');
                return {
                  id: listenerName,
                  label: listenerName,
                  contentRenderer: ListenerTabContent,
                  contentProps: {
                    listener,
                    onHasChanges: handleHasChanges,
                  },
                };
              });

              return (
                <TabDetails
                  position="left"
                  resource={gatewayItem}
                  tabs={tabs}
                  defaultTab={defaultTabName}
                  sharedProps={{ t, routeItems, gatewayName: name }}
                  onTabChange={handleTabChange}
                  tabAreaActions={{
                    show: true,
                    position: 'top',
                    actions: [
                      <AddListenerButton key="add-listener" t={t} gatewayItem={gatewayItem} resName={t('Listener')} />,
                    ],
                  }}
                />
              );
            }}
          </CRIListProvider>
        );
      }}
    </CRIProvider>
  );
}
