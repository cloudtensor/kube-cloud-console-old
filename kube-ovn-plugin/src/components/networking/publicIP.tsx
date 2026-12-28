import { clusterAction, useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { NameValueTable, SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import Empty from '@kinvolk/headlamp-plugin/lib/CommonComponents/EmptyContent';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import React, { useCallback, useMemo } from 'react';
import { EIP_GREOUP_PROVIDER_KEY, IGNORED_VALUE, SUBANET_VPC_LABEL_KEY } from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValueStr } from '../../utils/jsonUtil';
import { resAge } from '../common/common';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { CustomResourceDetails, formatLocalDate } from '../common/Details';
import { createValidationRules, InputFieldConfig } from '../common/InputForm';
import { DetailComponentProps, Link as LocalLink } from '../common/Link/Link';
import ResourceListView from '../common/ResourceListView/ResourceListView';
import { RowAction } from '../common/ResourceListView/ResourceTable';
import { DataExtractor, EIPGroupsProvider } from '../common/ResourceProvider';
import { CRIListProvider, CRIProvider } from '../common/ResourceProvider';
import { KubeStatusDisplay, KubeStatusInfo, KubeStatusType } from '../common/status';
import { InstanceDetails } from '../compute/cloudServers';
import { VpcTabDetails } from '../networking/vpc';

/////////////////////////////////////////////////////////////////////////
// eip 的定义
export const EIP_STATUS_AVAILABLE = 'available';
export const EIP_STATUS_BINDED = 'binded';

const CloudEipJsonTemplate = {
  apiVersion: 'cloud.io/v1',
  kind: 'CloudEip',
  metadata: {
    name: '',
    creationTimestamp: '',
    annotations: {
      cloudResName: '',
      cloudResDesc: '',
    },
  },
  spec: {
    externalSubnet: '',
    type: '',
    v4Ip: '',
    macAddress: '',
    status: '',

    ipName: '',
    vpc: '',
    bindV4Ip: '',
    ipType: '',
  },
  status: {
    nat: '',
    ready: '',
  },
};

export interface CloudEipInterface extends KubeObjectInterface {
  spec: {
    externalSubnet: string;
    type: string; // lrp, lsp, nat
    v4Ip: string;
    macAddress: string;
    status: string;

    ipType: string; // vip, ip
    ipName: string; // vip, ip crd name
    vpc: string;
    bindV4Ip: string;
  };
  status: {
    nat: string;
    ready: string;
  };
}

export class CloudEip extends KubeObject<CloudEipInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'cloudeips';
  changeDataFn = null;
  oeipItem: any;
  ofipItem: any;

  async getAuthorization(verb: string, reqResourseAttrs?: AuthRequestResourceAttrs) {
    return Promise.resolve({});
  }

  delete(force?: boolean, type?: string): Promise<any> {
    if (type && type === 'unBind' && this.ofipItem) return this.ofipItem.delete(force);
    if (this.oeipItem) return this.oeipItem.delete(force);
  }

  unBind(force?: boolean): Promise<any> {
    if (this.ofipItem) return this.ofipItem.delete(force);
  }
}

export function newCloudEips(EipItems, FipItems) {
  const cloudEips: CloudEip[] = [];

  if (!EipItems || EipItems.length === 0) {
    return cloudEips;
  }

  const fipRecord = {};
  if (FipItems && FipItems.length > 0) {
    FipItems.forEach(item => {
      fipRecord[item.metadata.name] = item;
    });
  }

  if (EipItems && EipItems.length > 0) {
    EipItems.forEach(item => {
      const cloudEipJson = JSON.parse(JSON.stringify(CloudEipJsonTemplate));
      cloudEipJson.metadata.name = item.metadata.name;
      cloudEipJson.metadata.creationTimestamp = item.metadata.creationTimestamp;
      cloudEipJson.metadata.annotations.cloudResName = item.metadata?.annotations?.cloudResName;
      cloudEipJson.metadata.annotations.cloudResDesc = item.metadata?.annotations?.cloudResDesc;
      cloudEipJson.spec.externalSubnet = item.jsonData.spec.externalSubnet;
      cloudEipJson.spec.type = item.jsonData.spec.type;
      cloudEipJson.spec.v4Ip = item.jsonData.spec.v4Ip;
      cloudEipJson.spec.macAddress = item.jsonData.spec.macAddress;
      // cloudEipJson.status.nat = item.jsonData.status.nat;
      // cloudEipJson.status.ready = item.jsonData.status.ready;
      cloudEipJson.spec.status = EIP_STATUS_AVAILABLE;

      const fip = fipRecord[item.metadata.name];
      if (fip) {
        cloudEipJson.spec.ipName = fip.jsonData.spec.ipName;
        cloudEipJson.spec.vpc = fip.jsonData.spec.vpc;
        cloudEipJson.spec.bindV4Ip = fip.jsonData.spec.v4Ip;
        cloudEipJson.spec.ipType = fip.jsonData.spec.ipType;

        if (cloudEipJson.spec.ipName || (cloudEipJson.spec.vpc && cloudEipJson.spec.bindV4Ip)) {
          cloudEipJson.spec.status = EIP_STATUS_BINDED;
        }
      }
      const cloudEip = new CloudEip(cloudEipJson);
      cloudEip.oeipItem = item;
      cloudEip.ofipItem = fip;
      cloudEips.push(cloudEip);
    });
  }
  return cloudEips;
}

export function CloudEipsComponent({ ovnEipItems, ovnFipItems, ovnEipClass, children }) {
  const cloudEips = useMemo(() => {
    return newCloudEips(ovnEipItems, ovnFipItems);
  }, [ovnEipItems, ovnFipItems]);
  console.log('CloudEipsComponent cloudEips :', cloudEips);

  return children(cloudEips, ovnEipClass);
}

export function CloudEipsProvider({ children }) {
  return (
    <CRIListProvider crdName={'ovn-eips.kubeovn.io'}>
      {(ovnEipItems, ovnEipClass) => (
        <CRIListProvider crdName={'ovn-fips.kubeovn.io'}>
          {ovnFipItems => (
            <CloudEipsComponent
              ovnEipItems={ovnEipItems}
              ovnFipItems={ovnFipItems}
              ovnEipClass={ovnEipClass}
            >
              {children}
            </CloudEipsComponent>
          )}
        </CRIListProvider>
      )}
    </CRIListProvider>
  );
}

export function EipActivityTitle(item: any, t: any) {
  return t('Public IPs') + ' ' + item.metadata.name;
}

export function EipActivityID(item: any) {
  return 'detail-eip-' + item.metadata.name;
}

export function CloudEipDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    // ['resID', '.metadata.name', 'string', 'ovn-eips.kubeovn.io'],
    [
      'resID',
      '.metadata.name',
      'local-link',
      EipDetails,
      '',
      { location: 'split-right', activityTitle: EipActivityTitle, activityID: EipActivityID },
    ],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    ['eipGroup', '.spec.externalSubnet', 'string', ''],
    ['eipAddress', '.spec.v4Ip', 'string', ''],
    // ['eipMacAddress', '.spec.macAddress', 'string', ''],
    ['eipType', '.spec.type', 'string', ''],
    // ['eipNatType', '.status.nat', 'string', ''],
    // ['eipReady', '.status.ready', 'string', ''],
    ['eipStatus', '.spec.status', 'function', CloudEipStatusDisplay],
    ['eipVpc', '.spec.vpc', 'string', ''],
    // ['eipBindIp', '.spec.bindV4Ip', 'string', ''],
    [
      'Cloud Servers',
      '.spec.ipName',
      'function',
      item => {
        const parts = getJsonPathValueStr(item, '.spec.ipName').split('.');
        return parts.length > 1
          ? parts.slice(0, -1).join('.')
          : getJsonPathValueStr(item, '.spec.ipName');
      },
    ],
  ];
  pushClos(tupleList, cols, t);
  const age = resAge(t);
  return [...cols, age];
}

export function getCloudEipStatus(resource: any): KubeStatusInfo {
  const statusStr = resource.jsonData.spec.status;
  console.log('CloudEipStatusDisplay statusStr :', statusStr);
  let status: KubeStatusType = 'unknown';
  const reason = statusStr || 'Unknown';
  // export type KubeStatusType = 'success' | 'normal' | 'warning' | 'error' | 'unknown';
  if (statusStr === EIP_STATUS_AVAILABLE) {
    status = 'success';
  } else if (statusStr === EIP_STATUS_BINDED) {
    status = 'normal';
  }
  return {
    status,
    reason,
  };
}

// KubeStatusDisplay
export function CloudEipStatusDisplay(resource) {
  console.log('CloudEipStatusDisplay resource :', resource, getCloudEipStatus);
  return <KubeStatusDisplay resource={resource} getStatus={getCloudEipStatus} />;
}

const EipExtraInfo = t => {
  return (resource: any) => [
    {
      name: t('Res ID'),
      value: resource.metadata.name,
    },
    {
      name: t('Res Name'),
      value: resource.metadata?.annotations?.cloudResName,
    },
    {
      name: t('Creation'),
      value: formatLocalDate(resource.metadata.creationTimestamp),
    },
    {
      name: t('EIP Group'),
      value: getJsonPathValueStr(resource, '.spec.externalSubnet'),
    },
    {
      name: t('Eip V4 Address'),
      value: getJsonPathValueStr(resource, '.spec.v4Ip'),
    },
    {
      name: t('Eip Mac Address'),
      value: getJsonPathValueStr(resource, '.spec.macAddress'),
    },
  ];
};

export function EipDetails(props: DetailComponentProps) {
  const { name } = props;
  const { t } = useTranslation('kube-ovn-plugin');
  return (
    <CustomResourceDetails
      crd={'ovn-eips.kubeovn.io'}
      crName={name}
      namespace={'-'}
      extraInfo={EipExtraInfo(t)}
      extraSections={EipSections}
    />
  );
}

const EipSections = (item: KubeObjectInterface | null) =>
  item
    ? [
      {
        id: 'eip-bind-info-section',
        section: <EipFipSection resource={item} />,
      },
    ]
    : [];

function EipFipSection(props: { resource: KubeObjectInterface | null }) {
  const { resource } = props;
  const { t } = useTranslation('kube-ovn-plugin');

  const EipKubeObject = resource as KubeObject;
  const eipName = EipKubeObject.metadata.name;

  const getInstanceID = ipName => {
    // 将k按照.分割, 排除最后一个值，如果只有一个值则不排除
    const parts = ipName.split('.');
    return parts.length > 1 ? parts.slice(0, -1).join('.') : ipName;
  };

  const mainRows = item => [
    {
      name: t('Eip Bind Vpc'),
      value: (
        <LocalLink
          kubeObject={item as KubeObject}
          detailComponent={VpcTabDetails}
          activityID={item => 'detail-vpc-' + getJsonPathValueStr(item, '.spec.vpc')}
          activityTitle={(item, t) =>
            t('VPC Network') + ' ' + getJsonPathValueStr(item, '.spec.vpc')
          }
          detailComponentProps={{ name: getJsonPathValueStr(item, '.spec.vpc') }}
        >
          {getJsonPathValueStr(item, '.spec.vpc')}
        </LocalLink>
      ),
    },
    // getJsonPathValueStr(item, '.spec.ipName')
    {
      name: t('Eip Bind Instance'),
      value: (
        <LocalLink
          kubeObject={item as KubeObject}
          detailComponent={InstanceDetails}
          activityID={item =>
            'detail-instance-' + getInstanceID(getJsonPathValueStr(item, '.spec.ipName'))
          }
          activityTitle={(item, t) =>
            t('Cloud Instance') + ' ' + getInstanceID(getJsonPathValueStr(item, '.spec.ipName'))
          }
          detailComponentProps={{
            name: getInstanceID(getJsonPathValueStr(item, '.spec.ipName')),
            namespace: 'default',
          }}
        >
          {getInstanceID(getJsonPathValueStr(item, '.spec.ipName'))}
        </LocalLink>
      ),
    },
    // ip Bind Private IP
    // getJsonPathValueStr(item, '.spec.ipName')
    {
      name: t('Eip Bind Private IP'),
      value: (
        <CRIProvider
          crdName={'ips.kubeovn.io'}
          criName={getJsonPathValueStr(item, '.spec.ipName')}
          noLoader
        >
          {ipItem => getJsonPathValueStr(ipItem, '.spec.ipAddress')}
        </CRIProvider>
      ),
    },
  ];

  return (
    <SectionBox title={t('Eip Bind Info')}>
      <CRIProvider crdName={'ovn-fips.kubeovn.io'} criName={eipName} noLoader>
        {fipItem =>
          fipItem ? (
            <NameValueTable rows={mainRows(fipItem)} />
          ) : (
            <Paper variant="outlined">
              <Empty>{t('No Eip Bind Info')}</Empty>
            </Paper>
          )
        }
      </CRIProvider>
    </SectionBox>
  );
}

//////////////////////////////////////////////////////////////////////////////////////
// 行 button 相关的
const defaultActions = (t: any): RowAction[] => [
  {
    id: 'BindEIP',
    action: ({ item, closeMenu }) => (
      <BindEipButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
  {
    id: 'UnBindEIP',
    action: ({ item, closeMenu }) => (
      <UnBindEipButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
  {
    id: 'DeleteBindEIP',
    action: ({ item, closeMenu }) => (
      <DeleteEipButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
];

// BindEipButtonProps
interface eipButtonProps {
  t?: any;
  item?: KubeObject;
  afterConfirm?: () => void;
  buttonStyle?: ButtonStyle;
}

export function BindEipInputFields(t: any, vpcLabelSelector: string): InputFieldConfig[] {
  const VPCDataProvider: React.FC<{
    setResRecord: (data: Record<string, any>) => void;
    children?: React.ReactNode;
  }> = ({ setResRecord, children }) => {
    console.log('FetchDataProvider vpcLabelSelector : ', vpcLabelSelector);
    return (
      <CRIListProvider crdName="vpcs.kubeovn.io" labelSelector={vpcLabelSelector} noLoader>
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

  const SubnetDataProvider: React.FC<{
    setResRecord: (data: Record<string, any>) => void;
    dependValue?: string;
    children?: React.ReactNode;
  }> = ({ setResRecord, dependValue, children }) => {
    const labelSelector = SUBANET_VPC_LABEL_KEY + '=' + dependValue;
    console.log('FetchDataProvider SubnetDataProvider : ', labelSelector);
    return (
      <CRIListProvider crdName="subnets.kubeovn.io" labelSelector={labelSelector} noLoader>
        {subnets => (
          <DataExtractor
            items={subnets || []}
            setResRecord={setResRecord}
            recordKey={dependValue}
            getKeyValue={item => [
              item.metadata.name,
              getJsonPathValueStr(item, '.metadata.annotations.cloudResName') +
              ' | ' +
              getJsonPathValueStr(item, '.spec.cidrBlock'),
            ]}
          >
            {children}
          </DataExtractor>
        )}
      </CRIListProvider>
    );
  };

  const IPDataProvider: React.FC<{
    setResRecord: (data: Record<string, any>) => void;
    dependValue?: string;
    children?: React.ReactNode;
  }> = ({ setResRecord, dependValue, children }) => {
    const labelSelector = `ovn.kubernetes.io/subnet in (${dependValue})`;
    return (
      <CRIListProvider crdName="ips.kubeovn.io" labelSelector={labelSelector} noLoader>
        {ips => (
          <DataExtractor
            items={ips || []}
            setResRecord={setResRecord}
            recordKey={dependValue}
            getKeyValue={item => [item.metadata.name, getJsonPathValueStr(item, '.spec.ipAddress')]}
          >
            {children}
          </DataExtractor>
        )}
      </CRIListProvider>
    );
  };

  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    '$.apiVersion': 'kubeovn.io/v1',
    '$.kind': 'OvnFip',
    spec:
      ovnEip: eip-static
      ipName: vpc-1-busybox01.vpc1  # 注意这里是 ip crd 的名字，具有唯一性
      vpc: vpc1             # 与 ipName 对等
      v4Ip: 192.168.0.2     # 与 ipName 对等
    */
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
      defaultValue: 'OvnFip',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.vpc',
      label: t('VPC Network'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: VPCDataProvider,
      resKey: 'vpcs',
      type: 'text',
    },
    {
      id: '$.subnet.' + IGNORED_VALUE,
      label: t('Private Network'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: SubnetDataProvider,
      resKey: 'subnets',
      type: 'text',
      dependsOn: '$.spec.vpc',
    },
    // {
    //   id: '$.spec.v4Ip',
    //   label: 'bind-eip-v4Ip',
    //   required: true,
    //   defaultValue: '',
    //   inputType: 'select',
    //   resKey: 'selected-subnet',
    //   type: 'text',
    //   dependsOn: '$.subnet.' + IGNORED_VALUE,
    // },
    {
      id: '$.spec.ipName',
      label: t('Cloud Servers'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: IPDataProvider,
      resKey: 'selected-subnet',
      type: 'text',
      dependsOn: '$.subnet.' + IGNORED_VALUE,
      getMenuItemContent: (k, v) => {
        // 将k按照.分割, 排除最后一个值，如果只有一个值则不排除
        const parts = k.split('.');
        return (parts.length > 1 ? parts.slice(0, -1).join('.') : k) + ' ( ' + v + ')';
      },
    },
  ];
  return resFields;
}

export function BindEipButton(props: eipButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = 'Bind EIP';

  const eipName = getJsonPathValueStr(item, '.metadata.name');
  // externalSubnet
  const eipExternalSubnet = getJsonPathValueStr(item, '.spec.externalSubnet');

  const listS: InputFieldConfig[] = [
    {
      id: '$.metadata.name',
      label: 'ovnName',
      defaultValue: eipName,
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.ovnEip',
      label: 'ovnEip',
      defaultValue: eipName,
      disabled: true,
      hidden: true,
    },
  ];

  const vpcLabelSelector = useMemo(() => {
    return `extraExternalSubnet=${eipExternalSubnet}`;
  }, [eipExternalSubnet]);

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: [...BindEipInputFields(t, vpcLabelSelector), ...listS],
      showPreview: true,
      afterConfirm: afterConfirm,
    });
  }, [vpcLabelSelector, t]);

  if (!item) return null;
  return (
    <CreateResourceButton
      resourceClass={null}
      resourceName={t(title)}
      description={t(title)}
      onClickFn={onClickFn}
      buttonStyle={buttonStyle}
      icon={'mdi:link-variant'}
    />
  );
}

export function UnBindEipButton(props: eipButtonProps) {
  const { t, item, buttonStyle, afterConfirm } = props;
  const [openAlert, setOpenAlert] = React.useState(false);

  const unBindFunc = React.useCallback(() => {
    console.log('UnBindEipButton deleteFunc called with data:', item);
    if (!item) {
      return;
    }

    const callback = item!.delete;
    const itemName = item!.metadata.name;

    callback &&
      clusterAction(callback.bind(item), {
        callbackArgs: [false, 'unBind'],
        startMessage: t('Unbinding EIP {{ itemName }}…', { itemName }),
        cancelledMessage: t('Cancelled unbinding of {{ itemName }}.', { itemName }),
        successMessage: t('Unbound EIP {{ itemName }}.', { itemName }),
        errorMessage: t('Error unbinding EIP {{ itemName }}.', { itemName }),
        startUrl: item!.getListLink(),
        errorUrl: item!.getListLink(),
      });
  }, [item]);

  if (!item) {
    return null;
  }

  const mainComponent = () => (
    <>
      <ActionButton
        description={t('Unbind EIP')}
        buttonStyle={buttonStyle}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon="mdi:link-variant-off"
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Unbind EIP')}
        description={
          <Grid container direction="column">
            <Grid item>
              {t('Are you sure you want to unbind EIP {{ itemName }}?', {
                itemName: item.metadata.name,
              })}
            </Grid>
          </Grid>
        }
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Unbind')}
        onConfirm={() => {
          unBindFunc();
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );

  return mainComponent();
}

export function DeleteEipButton(props: eipButtonProps) {
  const { t, item, buttonStyle, afterConfirm } = props;
  const [openAlert, setOpenAlert] = React.useState(false);

  const deleteEipFunc = React.useCallback(() => {
    console.log('DeleteEipButton deleteFunc called with data:', item);
    if (!item) {
      return;
    }

    const callback = item!.delete;
    const itemName = item!.metadata.name;

    callback &&
      clusterAction(callback.bind(item), {
        startMessage: t('Deleting EIP {{ itemName }}…', { itemName }),
        cancelledMessage: t('Cancelled deleting of {{ itemName }}.', { itemName }),
        successMessage: t('Deleted EIP {{ itemName }}.', { itemName }),
        errorMessage: t('Error deleting EIP {{ itemName }}.', { itemName }),
        startUrl: item!.getListLink(),
        errorUrl: item!.getListLink(),
      });
  }, [item]);

  // if (!item || !(item.jsonData.spec.vpc && item.jsonData.spec.v4Ip)) {
  if (!item) {
    return null;
  }

  const mainComponent = () => (
    <>
      <ActionButton
        description={t('Delete EIP')}
        buttonStyle={buttonStyle}
        onClick={() => {
          setOpenAlert(true);
        }}
        icon="mdi:delete-variant"
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Delete EIP')}
        description={
          <Grid container direction="column">
            <Grid item>
              {t('Are you sure you want to delete EIP {{ itemName }}?', {
                itemName: item.metadata.name,
              })}
            </Grid>
          </Grid>
        }
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Delete')}
        onConfirm={() => {
          deleteEipFunc();
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );

  return mainComponent();
}

////////////////////////////////////////////////////////////
// eip 显示
export function EipInputFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    '$.apiVersion': 'kubeovn.io/v1',
    '$.kind': 'OvnEip',
    */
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
      defaultValue: 'OvnEip',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.type',
      label: 'eip-type',
      defaultValue: 'nat',
      disabled: true,
      hidden: true,
    },
    // name
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      multiline: true,
      disabled: true,
      defaultValue: '',
      defaultValuePrefix: 'eip-',
      validation: value => {
        const minLength = validationRules.minLength(10)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) return maxLength;
        const valueString = value as string;
        return {
          isValid: /^[a-zA-Z0-9-]+$/.test(valueString),
          message: '只能包含字母、数字和中划线',
        };
      },
      helperText: '10-20个字符，只能包含字母、数字和中划线',
    },
    {
      id: '$.spec.externalSubnet',
      label: t('EIP Group'),
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: EIP_GREOUP_PROVIDER_KEY,
      type: 'text',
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
      id: '$.spec.v4Ip',
      label: t('Eip V4 Address'),
      required: false,
      defaultValue: '',
      inputType: 'text',
    },
    {
      id: '$.spec.macAddress',
      label: t('Eip Mac Address'),
      required: false,
      defaultValue: '',
      inputType: 'text',
    },
  ];
  return resFields;
}

export function EIPDisplayComponent(t: any) {
  console.log('EIPDisplayComponent running...');
  const title = 'Public IPs';
  const [resRecord, setResRecord] = React.useState<Record<string, Record<string, string>>>({});

  const onClickFn = React.useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: EipInputFields(t),
      showPreview: true,
      resRecord: resRecord,
    });
  }, [t, title, resRecord]);

  const IPComponent = () => (
    <CloudEipsProvider>
      {(items, CRClass) => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
            titleSideActions: [
              <CreateResourceButton
                resourceClass={CRClass}
                resourceName={t(title)}
                onClickFn={onClickFn}
              />,
            ],
          }}
          noRowDefaultActions
          data={items}
          columns={CloudEipDisplayCols(t)}
          id="cloud-public-ips"
          actions={defaultActions(t)}
        />
      )}
    </CloudEipsProvider>
  );

  return <EIPGroupsProvider setResRecord={setResRecord}>{IPComponent()}</EIPGroupsProvider>;
}
