import { ResourceListView } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { ResourceTableColumn } from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/ResourceTable';
import { KubeCRD } from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { EIP_ACCESS_POINT_LABEL, EIP_GROUP_LABEL } from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValueStr } from '../../utils/jsonUtil';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { createValidationRules, InputFieldConfig } from '../common/InputForm';
import { CRIListProvider } from '../common/ResourceProvider';

/*
apiVersion: kubeovn.io/v1
kind: Subnet
metadata:
  name: extra
spec:
  protocol: IPv4
  cidrBlock: 10.10.204.0/24
  gateway: 10.10.204.254
  vlan: vlan0
  excludeIps:
  - 10.10.204.1..10.10.204.100
*/

export function eipGroupDisplayCols(t: any) {
  const cols: ResourceTableColumn<KubeObject<KubeCRD>>[] = [];
  const tupleList = [
    ['resID', '.metadata.name', 'string', 'subnets.kubeovn.io'],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    //['forVpc', '.spec.vpc', 'string', 'vpcs.kubeovn.io'],
    ['eipCidr', '.spec.cidrBlock', 'string', ''],
    ['eipGateway', '.spec.gateway', 'string', ''],
    ['eipAccessPoint', '.spec.vlan', 'string', 'provider-networks.kubeovn.io'],
  ];
  pushClos(tupleList, cols, t);
  return cols;
}

export function eipGroupInputFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  const idx = EIP_GROUP_LABEL.indexOf('=');
  const key = EIP_GROUP_LABEL.substring(0, idx);
  const value = EIP_GROUP_LABEL.substring(idx + 1);
  const label_key = '$.metadata.labels.[' + key + ']';
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    '$.apiVersion': 'kubeovn.io/v1',
    '$.kind': 'Vpc',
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
      defaultValue: 'Subnet',
      disabled: true,
      hidden: true,
    },
    {
      id: label_key,
      label: 'vpc-subnet-labels',
      defaultValue: value,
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
      defaultValuePrefix: 'eipg-',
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
      id: '$.spec.cidrBlock',
      label: t('Eip Cidr'),
      required: true,
      defaultValue: '',
      type: 'text',
      multiline: true,
      validation: value => {
        // 验证是否为合规的网段地址的string格式
        const valueString = value as string;
        const isValid = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(valueString);
        return {
          isValid,
          message: isValid ? undefined : '请输入有效的网段地址格式 (例如: 192.168.1.0/24)',
        };
      },
    },
    {
      id: '$.spec.gateway',
      label: t('Eip Gateway'),
      required: true,
      defaultValue: '',
      type: 'text',
      multiline: true,
      validation: value => {
        // 验证是否为合规的网段地址的string格式
        const isValid = /^(\d{1,3}\.){3}\d{1,3}$/.test(value as string);
        return {
          isValid,
          message: isValid ? undefined : '请输入有效的网段地址格式 (例如: 192.168.1.1)',
        };
      },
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
      id: '$.spec.vlan',
      label: t('EIP Access Point'),
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: 'vlans.kubeovn.io',
      type: 'text',
    },
  ];
  return resFields;
}

export function eipGroupDisplayComponent(t: any) {
  console.log('eipGroupDisplayComponent running...');
  const title = 'EIP Group';
  const resRecord: Record<string, Record<string, string>> = {};

  const onClickFn = () =>
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: eipGroupInputFields(t),
      resRecord: resRecord,
      showPreview: true,
    });

  const eipGroupComponent = () => (
    <CRIListProvider crdName={'subnets.kubeovn.io'} labelSelector={EIP_GROUP_LABEL}>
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
          columns={eipGroupDisplayCols(t)}
          id="cloud-veip-groups"
        />
      )}
    </CRIListProvider>
  );
  return (
    <CRIListProvider crdName={'vlans.kubeovn.io'} labelSelector={EIP_ACCESS_POINT_LABEL}>
      {items => {
        if (items && items.length > 0) {
          console.log('eipGroupDisplayComponent reduce items:', items);
          resRecord['vlans.kubeovn.io'] = items.reduce((acc, item) => {
            acc[item.metadata.name] =
              'vlan ' + getJsonPathValueStr(item, '.metadata.labels.[cloud.info.eip.vlan]');
            return acc;
          }, {});
        }
        return eipGroupComponent();
      }}
    </CRIListProvider>
  );
}
