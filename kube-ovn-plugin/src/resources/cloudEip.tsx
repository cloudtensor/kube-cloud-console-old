import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { NameValueTable, SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import Empty from '@kinvolk/headlamp-plugin/lib/CommonComponents/EmptyContent';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import Paper from '@mui/material/Paper';
import { useMemo } from 'react';
import { CustomResourceDetails, formatLocalDate } from '../components/common/Details';
import { DetailComponentProps, Link as LocalLink } from '../components/common/Link/Link';
import { CRIListProvider, CRIProvider } from '../components/common/ResourceProvider';
import { KubeStatusDisplay, KubeStatusInfo, KubeStatusType } from '../components/common/status';
import { InstanceDetails } from '../components/compute/cloudServers';
import { VpcTabDetails } from '../components/networking/vpc';
import { pushClos } from '../utils/displayClos';
import { getJsonPathValueStr } from '../utils/jsonUtil';

/*
kind: OvnEip
apiVersion: kubeovn.io/v1
metadata:
  name: eip-static
spec:
  externalSubnet: external204
  type: nat  # type: lrp, lsp, nat
  v4Ip: '192.168.1.1' # 默认不指定
  macAddress: '00:00:00:00:00:00' # 默认不指定


kind: OvnFip
apiVersion: kubeovn.io/v1
metadata:
  name: eip-static
spec:
  ovnEip: eip-static
  ipName: vpc-1-busybox01.vpc1  # 注意这里是 ip crd 的名字，具有唯一性
  vpc: vpc1             # 与 ipName 对等
  v4Ip: 192.168.0.2     # 与 ipName 对等

  ipType: vip           # vip, ip， 默认ip，这里可以绑定给vip
  ipName: test-fip-vip  # vip name

  type: "centralized"           # centralized 或者 distributed ???
*/

/*
kind: CloudEip
apiVersion: cloud.io/v1
metadata:
  name: eip-static
spec:
  externalSubnet: external204
  type: nat
  v4Ip: '192.168.1.1'
  macAddress: '00:00:00:00:00:00'

  ipName: vpc-1-busybox01.vpc1
  vpc: vpc1
  bindV4Ip: 192.168.0.2
  ipType: vip
*/

export const EIP_STATUS_AVAILABLE = 'available';
export const EIP_STATUS_BINDED = 'binded';

const CloudEipJsonTemplate = {
  apiVersion: 'cloud.io/v1',
  kind: 'CloudEip',
  metadata: {
    name: '',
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
  return cols;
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
