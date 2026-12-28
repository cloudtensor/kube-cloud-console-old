import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import Grid from '@mui/material/Grid';
import React, { useMemo } from 'react';
import { IGNORED_VALUE, LB_LABEL, VPC_LABEL, VPC_RES_LABEL_KEY } from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValue, getJsonPathValueStr } from '../../utils/jsonUtil';
import { resAge } from '../common/common';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { createValidationRules, InputFieldConfig } from '../common/InputForm';
import { ItemsDialog } from '../common/ItemsDialog';
import { DetailComponentProps } from '../common/Link/Link';
import {
  BehaviorConfig,
  DuplicateConfig,
  MultiRowFormEditor,
  OutputConfig,
  RowFieldConfig,
} from '../common/MultiRowFormEditor';
import ResourceListView from '../common/ResourceListView/ResourceListView';
import { CRIListProvider, CRIProvider, DataExtractor } from '../common/ResourceProvider';
import { KubeStatusDisplay, KubeStatusInfo, KubeStatusType } from '../common/status';
import { LabelDataProvider } from '../compute/cloudServers';

// LB 状态常量
export const LB_STATUS_NEW = 'new';
export const LB_STATUS_AVAILABLE = 'available';
export const LB_STATUS_DELETED = 'deleted';
export const LB_STATUS_MODIFIED = 'modified';

// SwitchLBRule JSON 模板
const switchLBRuleJsonTemplate = {
  apiVersion: 'kubeovn.io/v1',
  kind: 'SwitchLBRule',
  metadata: {
    name: '',
    uuid: '',
    namespace: 'default',
    labels: {},
    annotations: {},
  },
  spec: {
    vip: '',
    sessionAffinity: '',
    namespace: 'default',
    selector: [] as string[],
    ports: [] as CloudPortInterface[],
    status: LB_STATUS_AVAILABLE,
  },
};

// CloudPort 接口
export interface CloudPortInterface {
  name: string;
  port: number;
  targetPort: number;
  protocol: 'TCP' | 'UDP';
}

// SwitchLBRule 接口
export interface SwitchLBRuleInterface extends KubeObjectInterface {
  spec: {
    vip: string;
    sessionAffinity?: string;
    namespace: string;
    selector: string[];
    ports: CloudPortInterface[];
    status?: string;
  };
}

// 虚拟的 Port kubeobj（用于 ItemsDialog 管理）
export interface VirtualPortInterface extends KubeObjectInterface {
  spec: CloudPortInterface & { status: string };
}

export class VirtualPort extends KubeObject<VirtualPortInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'ports';
  changeDataFn: any = null;

  async getAuthorization() {
    return Promise.resolve({});
  }

  changeStatus(status: string) {
    this.jsonData.spec.status = status;
  }

  isEqual(a: VirtualPort) {
    return (
      a.jsonData.spec.name === this.jsonData.spec.name &&
      a.jsonData.spec.port === this.jsonData.spec.port &&
      a.jsonData.spec.targetPort === this.jsonData.spec.targetPort &&
      a.jsonData.spec.protocol === this.jsonData.spec.protocol
    );
  }

  delete(): Promise<any> {
    this.changeStatus(LB_STATUS_DELETED);
    if (this.changeDataFn) {
      this.changeDataFn((prevData: any) =>
        prevData.map((item: any) => (this.isEqual(item) ? this : item))
      );
    }
    return Promise.resolve({});
  }
}

// 从 SwitchLBRule 获取 ports
export function getPorts(lbItem: any, changeDataFn: any) {
  const portObjList: VirtualPort[] = [];
  if (!lbItem) {
    return portObjList;
  }
  const portList = getJsonPathValue(lbItem, '.spec.ports');

  if (Array.isArray(portList) && portList.length > 0 && Array.isArray(portList[0])) {
    // 处理嵌套数组的情况
    const portListFlat = portList[0];
    portListFlat.forEach((portItem: any, index: number) => {
      const portObj = JSON.parse(JSON.stringify(switchLBRuleJsonTemplate));
      portObj.metadata.name = lbItem.metadata.name + '-port-' + index;
      portObj.spec = {
        ...portItem,
        status: LB_STATUS_AVAILABLE,
      };
      const portKubeObject = new VirtualPort(portObj);
      portKubeObject.changeDataFn = changeDataFn;
      portObjList.push(portKubeObject);
    });
  }

  return portObjList;
}

// 新加 ports
export function newPorts(lbItem: any, portList: any[], changeDataFn: any, startIndex: any) {
  const portObjList: VirtualPort[] = [];
  if (!portList || portList.length === 0) {
    return;
  }

  portList.forEach((portItem: any, index: number) => {
    const portObj = JSON.parse(JSON.stringify(switchLBRuleJsonTemplate));
    portObj.metadata.name = lbItem.metadata.name + '-port-' + (startIndex + index);
    portObj.spec = {
      ...portItem,
      status: LB_STATUS_NEW,
    };
    const portKubeObject = new VirtualPort(portObj);
    portKubeObject.changeDataFn = changeDataFn;
    portObjList.push(portKubeObject);
  });

  if (changeDataFn) {
    changeDataFn((prevData: any) => [...prevData, ...portObjList]);
  }
}

// 删除 port
export function deletePort(portItem: VirtualPort) {
  portItem.changeStatus(LB_STATUS_DELETED);
  if (portItem.changeDataFn) {
    portItem.changeDataFn((prevData: any) =>
      prevData.map((item: any) => (item.isEqual(portItem) ? portItem : item))
    );
  }
}

// 批量删除 ports
export function deletePorts(portItems: VirtualPort[]) {
  if (!portItems || portItems.length === 0) {
    return;
  }

  portItems.forEach(portItem => {
    portItem.changeStatus(LB_STATUS_DELETED);
  });

  const firstItem = portItems[0];
  if (firstItem && firstItem.changeDataFn) {
    firstItem.changeDataFn((prevData: any) =>
      prevData.map((item: any) => {
        const matchItem = portItems.find((deleteItem: any) => deleteItem.isEqual(item));
        return matchItem ? matchItem : item;
      })
    );
  }
}

// 更新 SwitchLBRule 的 ports
export function lbPortsPath(lbItem: any, portItems: any[]) {
  console.log('lbPortsPath lbItem: ', lbItem, portItems);
  const ports = portItems.reduce((acc: any[], portItem: any) => {
    if (portItem.jsonData.spec.status !== LB_STATUS_DELETED) {
      acc.push({
        name: portItem.jsonData.spec.name,
        port: portItem.jsonData.spec.port,
        targetPort: portItem.jsonData.spec.targetPort,
        protocol: portItem.jsonData.spec.protocol,
      });
    }
    return acc;
  }, []);
  console.log('lbPortsPath ports: ', ports);
  const patchData = { spec: { ports: ports } };
  return lbItem.patch(patchData);
}

// LB 活动标题
export function lbActivityTitle(item: any, t: any) {
  return t('Load Balancer') + ' ' + item.metadata.name;
}

// LB 活动ID
export function lbActivityID(item: any) {
  return 'detail-lb-' + item.metadata.name;
}

// LB 列表列定义
export function lbDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    [
      'resID',
      '.metadata.name',
      'local-link',
      LbDetails,
      '',
      { location: 'split-right', activityTitle: lbActivityTitle, activityID: lbActivityID },
    ],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    ['vip', '.spec.vip', 'string', ''],
    ['selector', '.spec.selector[0]', 'string', ''],
  ];
  pushClos(tupleList, cols, t);
  const age = resAge(t);
  return [...cols, age];
}

// LB 列表显示组件
export function lbDisplayComponent(t: any) {
  console.log('lbDisplayComponent running...');
  const title = 'Load Balancer';

  // 创建按钮点击处理
  const onClickFn = () => {
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: lbInputFields(t),
      showPreview: true,
    });
  };

  return (
    <CRIListProvider crdName={'switch-lb-rules.kubeovn.io'} labelSelector={LB_LABEL}>
      {items => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
            titleSideActions: [
              <CreateResourceButton
                resourceClass={undefined}
                resourceName={t(title)}
                onClickFn={onClickFn}
              />,
            ],
          }}
          data={items}
          columns={lbDisplayCols(t)}
          id="cloud-load-balancers"
          // enableRowActions={false}
          // enableRowSelection={false}
        />
      )}
    </CRIListProvider>
  );
}

// 获取 LB Port 状态信息
export function getLbPortStatus(resource: any): KubeStatusInfo {
  const statusStr = resource.jsonData.spec.status;
  let status: KubeStatusType = 'unknown';
  const reason = statusStr || 'Unknown';

  if (statusStr === LB_STATUS_AVAILABLE) {
    status = 'normal';
  } else if (statusStr === LB_STATUS_NEW) {
    status = 'success';
  } else if (statusStr === LB_STATUS_MODIFIED) {
    status = 'warning';
  } else if (statusStr === LB_STATUS_DELETED) {
    status = 'error';
  }

  return {
    status,
    reason,
  };
}

// LB Port 状态显示组件
export function LbPortStatusDisplay(resource: any) {
  return <KubeStatusDisplay resource={resource} getStatus={getLbPortStatus} />;
}

// LB 详情页面的 ports 列定义
export function lbPortsDetailCols(t: any) {
  const cols = [];
  const tupleList = [
    ['portName', '.spec.name', 'string', ''],
    ['port', '.spec.port', 'string', ''],
    ['targetPort', '.spec.targetPort', 'string', ''],
    ['protocol', '.spec.protocol', 'string', ''],
    ['portStatus', '.spec.status', 'function', LbPortStatusDisplay],
  ];
  pushClos(tupleList, cols, t);
  return cols;
}

// Port 操作
const portActions = (t: any): any[] => [
  {
    id: 'Delte Port Rule',
    action: ({ item, closeMenu }) => (
      <DeletePortButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
];

interface ButtonProps {
  t?: any;
  item?: KubeObject;
  afterConfirm?: () => void;
  buttonStyle?: ButtonStyle;
}

// 删除 Port 按钮组件
export function DeletePortButton(props: ButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = 'Delete Route Rule';
  const [openAlert, setOpenAlert] = React.useState(false);

  return (
    <>
      <ActionButton
        description={t('Delete')}
        buttonStyle={buttonStyle}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon="mdi:delete-variant"
      />

      <ConfirmDialog
        open={openAlert}
        title={t(title)}
        description={
          <Grid container direction="column">
            <Grid item>{t('Are you sure you want to delete this item?')}</Grid>
          </Grid>
        }
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Delete')}
        onConfirm={() => {
          deletePort(item as VirtualPort);
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );
}

export function DeletePortButtonOLD(props: any) {
  const { item } = props;

  return (
    <ActionButton
      description="Delete"
      icon="mdi:delete"
      onClick={() => {
        console.log('DeletePortButton clicked, item:', item);
        deletePort(item);
      }}
    />
  );
}

// 添加 Port 按钮
export function AddPortButton(props: any) {
  const { afterConfirm, resName } = props;
  const { t } = useTranslation('kube-ovn-plugin');

  // 生成随机 8 位 UUID
  const generatePortName = () => {
    const randomPart = Math.random().toString(36).substring(2, 10);
    return 'port-' + randomPart;
  };

  // 端口验证函数
  const isValidPort = (port: string): boolean => {
    const portNum = parseInt(port, 10);
    return !isNaN(portNum) && portNum >= 1 && portNum <= 65535;
  };

  // 字段配置
  const fields: RowFieldConfig[] = [
    {
      key: 'port',
      type: 'text',
      label: t('Port'),
      gridXs: 3,
      placeholder: '1-65535',
      required: true,
      validation: (value: string) => {
        if (!isValidPort(value)) {
          return t('Invalid port number (1-65535)');
        }
        return null;
      },
    },
    {
      key: 'targetPort',
      type: 'text',
      label: t('Target Port'),
      gridXs: 3,
      placeholder: '1-65535',
      required: true,
      validation: (value: string) => {
        if (!isValidPort(value)) {
          return t('Invalid target port number (1-65535)');
        }
        return null;
      },
    },
    {
      key: 'protocol',
      type: 'select',
      label: t('Protocol'),
      gridXs: 3,
      options: ['TCP', 'UDP'],
      defaultValue: 'TCP',
      required: true,
    },
    {
      key: 'name',
      type: 'hidden',
      defaultValue: '',
    },
  ];

  // 重复检测配置
  const duplicateConfig: DuplicateConfig = {
    enabled: true,
    fields: ['port', 'protocol'],
  };

  // 输出配置
  const outputConfig: OutputConfig = {
    transform: rows => {
      return rows.map((row: any) => ({
        name: row.name || generatePortName(),
        port: parseInt(row.port, 10),
        targetPort: parseInt(row.targetPort, 10),
        protocol: row.protocol,
      }));
    },
    excludeFields: ['id'],
  };

  // 行为配置
  const behavior: BehaviorConfig = {
    minRows: 1,
    addButtonText: t('Add Port'),
    confirmButtonText: t('Add'),
    cancelButtonText: t('Cancel'),
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      duplicateConfig={duplicateConfig}
      outputConfig={outputConfig}
      behavior={behavior}
      title={t('Add Port')}
      description={<>{t('Add Port')}</>}
      buttonLabel={resName}
      buttonDescription={t('Add Port')}
      buttonIcon="mdi:plus-circle"
      dialogSize="small"
      onConfirm={data => {
        console.log('AddPortButton confirm data:', data);
        if (afterConfirm) {
          afterConfirm(data);
        }
      }}
    />
  );
}

// LB 详情组件
export function LbDetails(props: DetailComponentProps) {
  const { name } = props;
  const realName = name;
  const { t } = useTranslation('kube-ovn-plugin');

  // 批量删除 ports
  const deleteMultipleButtonProps = useMemo(() => {
    return {
      batchDeleteFn: deletePorts,
    };
  }, []);

  return (
    <CRIProvider crdName={'switch-lb-rules.kubeovn.io'} criName={realName}>
      {item => {
        console.log('LbDetails item: ', item);
        return (
          <ItemsDialog
            noDialog
            item={item}
            open
            saveLabel={t('Apply')}
            title={t('Load Balancer Ports')}
            aria-label={t('Load Balancer Ports')}
            getTableListData={getPorts}
            onSave={lbPortsPath}
            newTableItems={newPorts}
            itemsColumns={lbPortsDetailCols(t)}
            addButton={AddPortButton}
            resName={t('Port')}
            enableRowActions
            enableRowSelection
            noRowDefaultActions
            deleteMultipleButtonProps={deleteMultipleButtonProps}
            actions={portActions(t)}
          />
        );
      }}
    </CRIProvider>
  );
}

// LB 创建表单字段
export function lbInputFields(t: any): InputFieldConfig[] {
  const VPCDataProvider: React.FC<{
    setResRecord: (data: Record<string, any>) => void;
    children?: React.ReactNode;
  }> = ({ setResRecord, children }) => {
    return (
      <CRIListProvider crdName="vpcs.kubeovn.io" labelSelector={VPC_LABEL} noLoader>
        {vpcs => {
          console.log('FetchDataProvider vpcs : ', vpcs);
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

  const VipDataProvider: React.FC<{
    setResRecord: (data: Record<string, any>) => void;
    dependValue?: string;
    children?: React.ReactNode;
  }> = ({ setResRecord, dependValue, children }) => {
    const labelSelector = VPC_RES_LABEL_KEY + '=' + dependValue;
    return (
      <CRIListProvider crdName={'vips.kubeovn.io'} labelSelector={labelSelector} noLoader>
        {items => (
          <DataExtractor
            items={items || []}
            setResRecord={setResRecord}
            recordKey={dependValue + 'vips'}
            getKeyValue={item => [getJsonPathValueStr(item, '.spec.v4ip'), item.metadata.name]}
          >
            {children}
          </DataExtractor>
        )}
      </CRIListProvider>
    );
  };

  const validationRules = createValidationRules(t);
  const idx = LB_LABEL.indexOf('=');
  const key = LB_LABEL.substring(0, idx);
  const value = LB_LABEL.substring(idx + 1);
  const label_key = '$.metadata.labels.[' + key + ']';

  // apiVersion: kubeovn.io/v1
  // kind: SwitchLBRule
  const resFields: InputFieldConfig[] = [
    {
      id: '$.apiVersion',
      label: 'apiVersion',
      defaultValue: 'kubeovn.io/v1',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.kind',
      label: 'kind',
      defaultValue: 'SwitchLBRule',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      multiline: true,
      disabled: true,
      defaultValue: '',
      defaultValuePrefix: 'lb-',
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
      id: '$.spec.sessionAffinity',
      label: t('Session Affinity'),
      defaultValue: 'ClientIP',
      required: false,
      hidden: true,
    },
    {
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
    },
    {
      id: '$.spec.selector[0]',
      label: t('Selector Label'),
      placeholder: t('Select label from VPC'),
      required: true,
      inputType: 'selectFetch',
      FetchDataProvider: LabelDataProvider,
      resKey: 'labels',
      type: 'text',
      dependsOn: '$.spec.vpc.' + IGNORED_VALUE,
      getMenuItemContent: (key: string, _value: any) => {
        if (key.startsWith('cloud.label.vpc')) {
          // 按. 分割， 去除前4部分
          const labelKey = key.split('.');
          return labelKey.slice(3).join('.');
        }
        return key;
      },
    },
    // {
    //   id: '$.spec.vip',
    //   label: t('VIP'),
    //   placeholder: t('e.g. 192.168.1.100'),
    //   required: true,
    //   validation: value => validationRules.ipv4(value as string),
    // },
    {
      id: '$.spec.vip',
      label: t('VIP'),
      required: true,
      inputType: 'selectFetch',
      FetchDataProvider: VipDataProvider,
      fetchDataKey: 'vips',
      type: 'text',
      dependsOn: '$.spec.vpc.' + IGNORED_VALUE,
    },
    {
      id: label_key,
      label: 'VPC Label',
      defaultValue: value,
      disabled: true,
      hidden: true,
    },
  ];

  return resFields;
}
