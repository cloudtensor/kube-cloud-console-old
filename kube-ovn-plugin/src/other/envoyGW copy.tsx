import { clusterAction, useTranslation } from '@kinvolk/headlamp-plugin/lib';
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
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ENVOY_GATEWAY_LABEL,
  ENVOY_ROUTE_GW_LABEL_KEY,
  IGNORED_VALUE,
} from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValue, getJsonPathValueStr } from '../../utils/jsonUtil';
import { resAge } from '../common/common';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { getSubnetDataProvider, getVPCDataProvider } from '../common/DataProvider'
import { formatLocalDate, ResDetailsRenderer } from '../common/Details';
import { createValidationRules, InputFieldConfig } from '../common/Form';
import { ItemsDialog } from '../common/ItemsDialog';
import { DetailComponentProps, Link } from '../common/Link/Link';
import { MultiRowFormEditor } from '../common/MultiRowFormEditor';
import ResourceListView from '../common/ResourceListView/ResourceListView';
import { RowAction } from '../common/ResourceListView/ResourceTable';
import { CRIListProvider, CRIProvider } from '../common/ResourceProvider';
import { CreateHttpRouteButton, getRule } from './gwRoute/HttpRoute';

// ============================================================================
// Gateway 列表展示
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
      GatewayListenersDetailsNew,
      '',
      {
        location: 'split-right',
        activityTitle: gatewayActivityTitle,
      },
    ],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    // GatewayListenersDetails
    ['listeners', '.metadata.name', 'local-link', GatewayListenersDetails, 'listeners-'],
  ];
  pushClos(tupleList, cols, t);

  const age = resAge(t);
  return [...cols, age];
}

// ============================================================================
// Gateway 创建表单
// ============================================================================

export function gatewayInputFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);

  // 分割 ENVOY_GATEWAY_LABEL 为 key: value 的格式
  const idx = ENVOY_GATEWAY_LABEL.indexOf('=');
  const key = ENVOY_GATEWAY_LABEL.substring(0, idx);
  const value = ENVOY_GATEWAY_LABEL.substring(idx + 1);
  const label_key = '$.metadata.labels.[' + key + ']';

  const resFields: InputFieldConfig[] = [
    {
      id: '$.apiVersion',
      label: 'apiVersion',
      defaultValue: 'gateway.networking.k8s.io/v1',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.kind',
      label: 'kind',
      defaultValue: 'Gateway',
      disabled: true,
      hidden: true,
    },
    {
      id: label_key,
      label: 'envoy-gateway-label',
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
      id: '$.spec.vpc.' + IGNORED_VALUE,
      label: t('VPC Network'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: getVPCDataProvider(),
      resKey: 'vpcs',
      type: 'text',
    },
    {
      id: '$.spec.subnet.' + IGNORED_VALUE,
      label: t('Subnet'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: getSubnetDataProvider(),
      resKey: 'subnets',
      type: 'text',
      dependsOn: '$.spec.vpc.' + IGNORED_VALUE,
      // 将 VPC 和 Subnet 名称拼接为 gatewayClassName
      withValues: {
        '$.spec.gatewayClassName':
          '{{$.spec.vpc.' + IGNORED_VALUE + '}}-{{$.spec.subnet.' + IGNORED_VALUE + '}}',
      },
    },
    {
      id: '$.spec.listeners[0].name',
      label: t('Listener Res ID'),
      required: true,
      disabled: true,
      defaultValuePrefix: 'egl-',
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
  ];
  return resFields;
}

export function gatewayDisplayComponent(t: any) {
  const title = 'Gateway';
  const [resRecord, setResRecord] = useState<Record<string, Record<string, string>>>({
    'listener-protocol': { HTTP: 'HTTP', HTTPS: 'HTTPS' },
  });

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      resRecord: resRecord,
      inputFields: gatewayInputFields(t),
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

// ============================================================================
// Gateway 详情页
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
// Delete Gateway Button
// ============================================================================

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
// Listeners 管理
// ============================================================================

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
    status: '',
  },
};

export interface ListenerInterface extends KubeObjectInterface {
  spec: {
    name: string;
    protocol: string;
    port: number;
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
    return (
      a.jsonData.spec.protocol === this.jsonData.spec.protocol &&
      a.jsonData.spec.port === this.jsonData.spec.port
    );
  }

  delete(): Promise<any> {
    // 标记为删除状态
    this.jsonData.spec.status = 'deleted';
    if (this.changeDataFn) {
      this.changeDataFn((prevData: Listener[]) => {
        return prevData.map((item: Listener) => {
          if (item.jsonData.spec.name === this.jsonData.spec.name) {
            return this;
          }
          return item;
        });
      });
    }
    return Promise.resolve();
  }
}

// 获取 listener 列表
function getListenerList(
  gatewayItem,
  listenerList,
  changeDataFn,
  startIndex = 0,
  status = 'available'
) {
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
    listenerObj.spec.status = status;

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
  let listenerList = getJsonPathValue(gatewayItem, '.spec.listeners');
  console.log('getListeners listenerList: ', listenerList);
  if (Array.isArray(listenerList) && listenerList.length > 0) {
    listenerList = listenerList[0];
  } else {
    listenerList = [];
  }
  return getListenerList(gatewayItem, listenerList, changeDataFn, 0);
}

// 批量添加新 listener
export function newListeners(gatewayItem, listenerList, changeDataFn, startIndex) {
  // listenerList 格式: [{ name: 'gwl-xxx', protocol: 'HTTP', port: 9090 }, ...]
  const listenerObjList = getListenerList(
    gatewayItem,
    listenerList,
    changeDataFn,
    startIndex,
    'new'
  );
  if (changeDataFn) {
    changeDataFn((prevData: Listener[]) => [...prevData, ...listenerObjList]);
  }
}

// 删除 listener
export function deleteListener(listenerItem) {
  listenerItem.jsonData.spec.status = 'deleted';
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
    listenerItem.jsonData.spec.status = 'deleted';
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
  console.log('listenersPatch gatewayItem: ', gatewayItem);
  console.log('listenersPatch listenerItems: ', listenerItems);

  const listeners = listenerItems.reduce((acc, listenerItem) => {
    if (listenerItem.jsonData.spec.status !== 'deleted') {
      acc.push({
        name: listenerItem.jsonData.spec.name,
        protocol: listenerItem.jsonData.spec.protocol,
        port: listenerItem.jsonData.spec.port,
      });
    }
    return acc;
  }, []);

  console.log('listenersPatch listeners: ', listeners);
  const patchData = { spec: { listeners: listeners } };
  console.log('listenersPatch patchData: ', patchData);
  return gatewayItem.patch(patchData);
}

export function gatewayListenersPath(gatewayItem, listenerItems) {
  return listenersPatch(gatewayItem, listenerItems);
}

// 添加 Listener 按钮组件
export function AddListenerButton({ afterConfirm, resName }: any) {
  const { t } = useTranslation('kube-ovn-plugin');

  // 字段配置
  const fields: any = [
    {
      key: 'name',
      type: 'text',
      label: t('Name'),
      gridXs: 6,
      defaultValue: '',
      required: true,
      hidden: true,
      validation: (value: any) => {
        if (!value || value.trim().length === 0) {
          return t('Name is required');
        }
        // 检查是否以 gwl- 开头
        if (!value.startsWith('gwl-')) {
          return t('Name must start with gwl-');
        }
        return null;
      },
      helperText: t('Format: gwl-xxxxxxxx (8 chars after gwl-)'),
    },
    {
      key: 'protocol',
      type: 'select',
      label: t('Protocol'),
      gridXs: 3,
      defaultValue: 'HTTP',
      required: true,
      options: ['HTTP', 'HTTPS', 'TCP'],
    },
    {
      key: 'port',
      type: 'number',
      label: t('Port'),
      gridXs: 3,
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

  // 自定义输出转换 - 生成 name (gwl- + 8位uuid)
  const transformOutput = (records: any[]) => {
    const generateUUID = (length: number) => {
      return Math.random()
        .toString(36)
        .substring(2, 2 + length);
    };

    return records.map(record => ({
      name: 'gwl-' + generateUUID(8),
      protocol: record.protocol,
      port: Number(record.port),
    }));
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      title={t('Add {{resName}}', { resName: resName })}
      description={t('Add listeners to Gateway.')}
      buttonLabel={resName}
      buttonIcon="mdi:plus-circle"
      buttonDescription={t('Add {{resName}}', { resName: resName })}
      dialogSize="small"
      behavior={{
        minRows: 1,
        maxRows: 20,
        addButtonText: t('Add Listener'),
      }}
      outputConfig={{
        transform: transformOutput,
        excludeFields: ['id', 'name'], // 排除 name，因为会自动生成
      }}
      onConfirm={data => {
        console.log('Listeners:', data);
        afterConfirm(data);
      }}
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
    // status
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
        // if (!item) {
        //   return null;
        // }
        return (
          <ItemsDialog
            noDialog
            item={item}
            open
            saveLabel={t('Apply')}
            title={t('Listeners')}
            aria-label={t('Listeners')}
            getTableListData={getListeners}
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
    </CRIProvider>
  );
}

// 行操作：删除 listener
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
  // CreateHttpRouteButton  <JoinExternalButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
  {
    id: 'Create Http Route',
    action: ({ item, closeMenu }: any) => (
      <CreateHttpRouteButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
];

// ============================================================================
// Gateway 创建表单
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
