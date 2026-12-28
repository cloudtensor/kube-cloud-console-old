import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import Grid from '@mui/material/Grid';
import React, { useMemo } from 'react';
import { VPC_LABEL } from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValue } from '../../utils/jsonUtil';
import { resAge } from '../common/common';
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
import { RowAction } from '../common/ResourceListView/ResourceTable';
import { CRIProvider } from '../common/ResourceProvider';
import { CRIListProvider } from '../common/ResourceProvider';
import { KubeStatusDisplay, KubeStatusInfo, KubeStatusType } from '../common/status';
import { vpcActivityID, vpcActivityTitle, VpcTabDetails } from './vpc';

export const ROUTE_STATUS_NEW = 'new';
export const ROUTE_STATUS_AVAILABLE = 'available';
export const ROUTE_STATUS_DELETED = 'deleted';
export const ROUTE_STATUS_MODIFIED = 'modified';
export const ROUTE_POLICY_SRC = 'policySrc';
export const ROUTE_POLICY_DST = 'policyDst';

// route json 模板
const routeJsonTemplate = {
  apiVersion: 'kubeovn.io/v1',
  kind: 'RouteRule',
  metadata: {
    name: '',
    uuid: '',
    namespace: 'default',
  },
  spec: {
    policy: '',
    cidr: '',
    nextHopIP: '',
    forVpc: '',
    status: ROUTE_STATUS_AVAILABLE,
  },
};

// 定义 route kube obj
export interface CloudRouteInterface extends KubeObjectInterface {
  spec: {
    policy: string;
    cidr: string;
    nextHopIP: string;
    forVpc: string;
    status: string;
  };
}

export class CloudRoute extends KubeObject<CloudRouteInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'vpcs';
  changeDataFn = null;

  async getAuthorization(verb: string, reqResourseAttrs?: any) {
    return Promise.resolve({});
  }

  changeSatatus(status: string) {
    this.jsonData.spec.status = status;
  }

  isEqual(a: CloudRoute) {
    return (
      a.metadata.name === this.metadata.name &&
      a.jsonData.spec.policy === this.jsonData.spec.policy &&
      a.jsonData.spec.cidr === this.jsonData.spec.cidr &&
      a.jsonData.spec.nextHopIP === this.jsonData.spec.nextHopIP &&
      a.jsonData.spec.forVpc === this.jsonData.spec.forVpc
    );
  }

  delete(force?: boolean): Promise<any> {
    this.changeSatatus(ROUTE_STATUS_DELETED);
    if (this.changeDataFn) {
      console.log('CloudRoute changeDataFn 001');
      this.changeDataFn(prevData => prevData.map(item => (this.isEqual(item) ? this : item)));
      console.log('CloudRoute changeDataFn 002');
    }
    console.log('CloudRoute delete :', this.jsonData.spec);
    return Promise.resolve({});
  }
}

export function getRouteList(
  vpcItem,
  routeList,
  changeDataFn,
  startIndex = 0,
  routeStatus = ROUTE_STATUS_AVAILABLE
) {
  const routeObjList: CloudRoute[] = [];

  if (!routeList || routeList.length < 1) {
    return routeObjList;
  }
  const vpcName = vpcItem.metadata.name;

  console.log('getRoutes routeList.length: ', routeList.length, routeList.length);
  routeList.forEach((routeItem, index) => {
    console.log('getRoutes routeItem: ', index + startIndex, routeItem, routeItem.length);
    const routeObj = JSON.parse(JSON.stringify(routeJsonTemplate));
    routeObj.metadata.name = vpcName + '-' + (index + startIndex);
    routeObj.metadata.uuid = vpcName + '-' + 'uuid' + '-' + (index + startIndex);
    routeObj.spec.policy = routeItem['policy'] || '';
    routeObj.spec.cidr = routeItem['cidr'] || '';
    routeObj.spec.nextHopIP = routeItem['nextHopIP'] || '';
    routeObj.spec.forVpc = vpcName;
    routeObj.spec.status = routeStatus;
    const routeKubeObject = new CloudRoute(routeObj);
    routeKubeObject.changeDataFn = changeDataFn;
    routeObjList.push(routeKubeObject);
  });

  return routeObjList;
}

// 从vpc获取route rule
export function getRoutes(vpcItem, changeDataFn) {
  const routeObjList: CloudRoute[] = [];
  if (!vpcItem) {
    return routeObjList;
  }
  const routeList = getJsonPathValue(vpcItem, '.spec.staticRoutes');
  const routeListFlat = routeList ? routeList.flat() : [];
  return getRouteList(vpcItem, routeListFlat, changeDataFn, 0);
}

// 新加route rule
export function newRoutes(vpcItem, routeList, changeDataFn, startIndex) {
  const routeObjList = getRouteList(vpcItem, routeList, changeDataFn, startIndex, ROUTE_STATUS_NEW);
  if (changeDataFn) {
    console.log('newRoutes: ', routeObjList);
    changeDataFn(prevData => [...prevData, ...routeObjList]);
  }
}
// 删除 route rule
export function deleteRoute(routeItem) {
  routeItem.changeSatatus(ROUTE_STATUS_DELETED);
  if (routeItem.changeDataFn) {
    console.log('CloudRoute changeDataFn 001');
    routeItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(routeItem) ? routeItem : item))
    );
    console.log('CloudRoute changeDataFn 002');
  }
}

// 批量删除路由
export function deleteRoutes(routeItems) {
  if (!routeItems || routeItems.length === 0) {
    return;
  }

  // 改变所有路由项的状态为已删除
  routeItems.forEach(routeItem => {
    routeItem.changeSatatus(ROUTE_STATUS_DELETED);
  });

  // 一次性更新数据
  const firstItem = routeItems[0];
  if (firstItem && firstItem.changeDataFn) {
    console.log('CloudRoute batch delete changeDataFn 001');
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        // 在要删除的列表中找到与当前项相等的项
        const matchItem = routeItems.find(deleteItem => deleteItem.isEqual(item));
        // 如果找到了（需要删除），返回已标记为删除状态的 matchItem
        // 如果没找到，保持原样返回 item
        return matchItem ? matchItem : item;
      })
    );
    console.log('CloudRoute batch delete changeDataFn 002');
  }
}

// 更新 vpc route
export function vpcRoutesPath(vpcItem, routeItems) {
  console.log('vpcRoutesPath vpcItem: ', vpcItem, routeItems);
  const staticRoutes = routeItems.reduce((acc, routeItem) => {
    if (routeItem.jsonData.spec.status !== ROUTE_STATUS_DELETED) {
      acc.push({
        cidr: routeItem.jsonData.spec.cidr,
        nextHopIP: routeItem.jsonData.spec.nextHopIP,
        policy: routeItem.jsonData.spec.policy,
      });
    }
    return acc;
  }, []);
  console.log('vpcRoutesPath vpcItem 002 : ', staticRoutes);
  const patchData = { spec: { staticRoutes: staticRoutes } };
  return vpcItem.patch(patchData);
}

// route 状态渲染
export function getRouteStatus(resource: any): KubeStatusInfo {
  const statusStr = resource.jsonData.spec.status;
  console.log('CloudEipStatusDisplay statusStr :', statusStr);
  let status: KubeStatusType = 'unknown';
  const reason = statusStr || 'Unknown';
  if (statusStr === ROUTE_STATUS_NEW) {
    status = 'success';
  } else if (statusStr === ROUTE_STATUS_AVAILABLE) {
    status = 'normal';
  } else if (statusStr === ROUTE_STATUS_MODIFIED) {
    status = 'warning';
  } else if (statusStr === ROUTE_STATUS_DELETED) {
    status = 'error';
  }
  return {
    status,
    reason,
  };
}

export function RouteStatusDisplay(resource) {
  return <KubeStatusDisplay resource={resource} getStatus={getRouteStatus} />;
}

export function routeTableActivityTitle(item: any, t: any) {
  return t('VPC Route Table') + ' rt-' + item.metadata.name;
}

export function routeTableActivityID(item: any) {
  return 'detail-route-table-' + item.metadata.name;
}

export function routeTableDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    [
      'forVpc',
      '.metadata.name',
      'local-link',
      VpcTabDetails,
      '',
      { location: 'split-right', activityTitle: vpcActivityTitle, activityID: vpcActivityID },
    ],
    [
      'Vpc Route ID',
      '.metadata.name',
      'local-link',
      RouteTableDetailDisplayComponent,
      'rt-',
      {
        location: 'split-right',
        activityTitle: routeTableActivityTitle,
        activityID: routeTableActivityID,
      },
    ],
  ];
  pushClos(tupleList, cols, t);
  const age = resAge(t);
  return [...cols, age];
}

export function routeTableDisplayComponent(t: any) {
  console.log('routeTableDisplayComponent running...');
  const title = 'Route Table';
  return (
    <CRIListProvider crdName={'vpcs.kubeovn.io'} labelSelector={VPC_LABEL}>
      {items => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
          }}
          data={items}
          columns={routeTableDisplayCols(t)}
          id="cloud-route-tables"
          enableRowActions={false}
          enableRowSelection={false}
        />
      )}
    </CRIListProvider>
  );
}

export function routeTableDetailDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['routeCidr', '.spec.cidr', 'string', ''],
    ['routeNextHopIP', '.spec.nextHopIP', 'string', ''],
    ['routePolicy', '.spec.policy', 'string', ''],
    ['routeStatus', '.spec.status', 'function', RouteStatusDisplay],
  ];
  pushClos(tupleList, cols, t);
  return cols;
}

const routeActions = (t: any): RowAction[] => [
  {
    id: 'Delete Vpc Route',
    action: ({ item, closeMenu }) => (
      <DeleteRouteButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
];

interface ButtonProps {
  t?: any;
  item?: KubeObject;
  afterConfirm?: () => void;
  buttonStyle?: ButtonStyle;
}

export function DeleteRouteButton(props: ButtonProps) {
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
          deleteRoute(item);
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );
}

export function RouteTableItems(props: { vpcItem: any; t: (key: string) => string }) {
  const { vpcItem, t } = props;
  const deleteMultipleButtonProps = useMemo(() => {
    return {
      batchDeleteFn: deleteRoutes,
    };
  }, []);

  return (
    <ItemsDialog
      noDialog
      item={vpcItem}
      open
      saveLabel={t('Apply')}
      title={t('Create')}
      aria-label={t('Create')}
      getTableListData={getRoutes}
      onSave={vpcRoutesPath}
      newTableItems={newRoutes}
      itemsColumns={routeTableDetailDisplayCols(t)}
      addButton={AddRouteButton}
      resName={t('Route Table')}
      enableRowActions
      enableRowSelection
      noRowDefaultActions
      deleteMultipleButtonProps={deleteMultipleButtonProps}
      actions={routeActions(t)}
    />
  );
}


export function RouteTableDetailDisplayComponent(props: DetailComponentProps) {
  const { name } = props;
  const realName = name;
  const { t } = useTranslation('kube-ovn-plugin');

  console.log('routeTableDetailDisplayComponent running...', props, realName);
  return (
    <CRIProvider crdName={'vpcs.kubeovn.io'} criName={realName}>
      {item => {
        console.log('routeTableDetailDisplayComponent item: ', item);
        return (
          <RouteTableItems
            vpcItem={item}
            t={t}
          />
        );
      }}
    </CRIProvider>
  );
}

export function AddRouteButton(props: any) {
  const { afterConfirm, resName } = props;
  const { t } = useTranslation('kube-ovn-plugin');

  // CIDR 验证函数
  const isValidCidr = (cidr: string): boolean => {
    const cidrRegex =
      /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)(\/([0-9]|[1-2][0-9]|3[0-2]))$/;
    return cidrRegex.test(cidr);
  };

  // IP 验证函数
  const isValidIP = (ip: string): boolean => {
    const ipRegex =
      /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    return ipRegex.test(ip);
  };

  // 字段配置
  const fields: RowFieldConfig[] = [
    {
      key: 'policy',
      type: 'select',
      label: t('Route Policy'),
      gridXs: 3,
      options: ['policyDst', 'policySrc'],
      defaultValue: 'policyDst',
      required: true,
    },
    {
      key: 'cidr',
      type: 'text',
      label: t('Route CIDR'),
      gridXs: 3.5,
      placeholder: '192.168.1.0/24',
      required: true,
      validation: (value: string) => {
        if (!isValidCidr(value)) {
          return t('Invalid CIDR format (e.g., 192.168.1.0/24)');
        }
        return null;
      },
    },
    {
      key: 'nextHopIP',
      type: 'text',
      label: t('Route Next Hop IP'),
      gridXs: 3.5,
      placeholder: '192.168.1.1',
      required: true,
      validation: (value: string) => {
        if (!isValidIP(value)) {
          return t('Invalid IP format (e.g., 192.168.1.1)');
        }
        return null;
      },
    },
    // 示例：隐藏字段，组装数据时需要其值
    {
      key: 'hiddenField',
      type: 'hidden',
      defaultValue: 'fixedValue',
    },
  ];

  // 重复检测配置
  const duplicateConfig: DuplicateConfig = {
    enabled: true,
    fields: ['policy', 'cidr', 'nextHopIP'],
  };

  // 输出配置
  const outputConfig: OutputConfig = {
    transform: rows => {
      return rows.map(row => ({
        policy: row.policy,
        cidr: row.cidr,
        nextHopIP: row.nextHopIP,
        // hiddenField 不在输出中，因为设置了 type: 'hidden'
      }));
    },
    excludeFields: ['id'],
  };

  // 行为配置
  const behavior: BehaviorConfig = {
    minRows: 1,
    addButtonText: t('Add Route Rule'),
    confirmButtonText: t('Add'),
    cancelButtonText: t('Cancel'),
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      duplicateConfig={duplicateConfig}
      outputConfig={outputConfig}
      behavior={behavior}
      title={t('Add Route Rule')}
      description={<>{t('Add Route Rule')}</>}
      buttonLabel={resName}
      buttonDescription={t('Add Route Rule')}
      buttonIcon="mdi:plus-circle"
      dialogSize="small"
      onConfirm={data => {
        console.log('Routes to add:', data);
        if (afterConfirm) {
          afterConfirm(data);
        }
      }}
    />
  );
}
