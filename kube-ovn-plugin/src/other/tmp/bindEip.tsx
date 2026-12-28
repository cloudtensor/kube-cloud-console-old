import { ResourceListView } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { ResourceTableColumn } from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/ResourceTable';
import { KubeCRD } from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import {
  EIP_IP_PROVIDER_KEY,
  EIP_PROVIDER_KEY,
  EIP_VPC_PROVIDER_KEY,
  VPC_LABEL,
} from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValueStr } from '../../utils/jsonUtil';
import { CreateResourceButton } from '../common/CreateResourceButton';
import { launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { createValidationRules, InputFieldConfig } from '../common/InputForm';
import { EIPGroupsProvider } from '../common/Provider';
import { CRIListProvider } from '../common/ResourceProvider';

export function BindEipDisplayCols(t: any) {
  const cols: ResourceTableColumn<KubeObject<KubeCRD>>[] = [];
  const tupleList = [
    ['resID', '.spec.ovnEip', 'string', 'ovn-eips.kubeovn.io'],
    ['eipVpc', '.spec.vpc', 'string', 'vpsc.kubeovn.io'],
    ['bindIP', '.spec.v4Ip', 'string', ''],
    ['bindIPType', '.spec.ipType', 'string', ''],
    ['bindIPName', '.spec.ipName', 'string', ''],
  ];
  pushClos(tupleList, cols, t);
  return cols;
}

export function BindEipInputFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    '$.apiVersion': 'kubeovn.io/v1',
    '$.kind': 'OvnFip',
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
    // name
    {
      id: '$.metadata.name',
      label: 'ovnName',
      required: true,
      multiline: true,
      disabled: true,
      defaultValue: '',
      defaultValuePrefix: 'beip-',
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
      id: '$.spec.ovnEip',
      label: EIP_PROVIDER_KEY,
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: EIP_PROVIDER_KEY,
    },
    {
      id: '$.spec.vpc',
      label: EIP_VPC_PROVIDER_KEY,
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: EIP_VPC_PROVIDER_KEY,
    },
    {
      id: '$.spec.v4Ip',
      label: EIP_IP_PROVIDER_KEY,
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: EIP_IP_PROVIDER_KEY,
    },
  ];
  return resFields;
}

/*
src/components/networking/bindEip.tsx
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

ovn-fips.kubeovn.io
*/

export function EipProvider({ resRecord, children }) {
  return (
    <CRIListProvider crdName={'ovn-eips.kubeovn.io'}>
      {subnetItems => {
        if (subnetItems && subnetItems.length > 0) {
          resRecord[EIP_PROVIDER_KEY] = subnetItems.reduce((acc, item) => {
            acc[item.metadata.name] =
              getJsonPathValueStr(item, '.metadata.annotations.cloudResName') +
              ' ' +
              getJsonPathValueStr(item, '.spec.v4Ip');
            return acc;
          }, {});
        }
        return typeof children === 'function' ? children() : children;
      }}
    </CRIListProvider>
  );
}

export function EipVpcProvider({ resRecord, children }) {
  return (
    <CRIListProvider crdName={'vpcs.kubeovn.io'} labelSelector={VPC_LABEL}>
      {items => {
        if (items && items.length > 0) {
          resRecord[EIP_PROVIDER_KEY] = items.reduce((acc, item) => {
            if (item)
              acc[item.metadata.name] =
                getJsonPathValueStr(item, '.metadata.annotations.cloudResName') +
                ' ' +
                getJsonPathValueStr(item, '.spec.v4Ip');
            return acc;
          }, {});
        }
        return typeof children === 'function' ? children() : children;
      }}
    </CRIListProvider>
  );
}

export function BindEipDisplayComponent(t: any) {
  console.log('BindEipDisplayComponent running...');
  const title = 'Bind EIP';
  const resRecord: Record<string, Record<string, string>> = {};

  const onClickFn = () =>
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: BindEipInputFields(t),
      showPreview: true,
      resRecord: resRecord,
    });

  const IPComponent = () => (
    <CRIListProvider crdName={'ovn-eips.kubeovn.io'}>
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
          data={items}
          columns={BindEipDisplayCols(t)}
          id="cloud-public-ips"
        />
      )}
    </CRIListProvider>
  );
  return <EIPGroupsProvider resRecord={resRecord}>{IPComponent()}</EIPGroupsProvider>;
}
