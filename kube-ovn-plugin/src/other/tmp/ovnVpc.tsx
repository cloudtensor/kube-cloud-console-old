import { ResourceTableColumn } from '@kinvolk/headlamp-plugin/lib/CommonComponents/Resource/ResourceTable';
import { KubeCRD } from '@kinvolk/headlamp-plugin/lib/k8s/crd';
import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { pushClos } from '../cloudCR';
import { InputFieldConfig, validationRules } from '../inputeJson';

export function resDisplayCols(t: any, tupleList: string[][]) {
  const cols: ResourceTableColumn<KubeObject<KubeCRD>>[] = [];
  pushClos(tupleList, cols, t);
  return cols;
}

export function vpcDisplayCols(t: any) {
  // kubectl annotate vpc vpc2 vpc-gw-net="192.160.0.0/16,192.161.0.0/16"
  const tupleList = [
    ['resID', '.metadata.name', 'string', 'vpcs.kubeovn.io'],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    ['VpcNetCidrs', '.metadata.annotations.cloudVpcNetworkCidrs', 'stringList', ''],
    ['VpcSubnets', '.status.subnets', 'list', 'subnets.kubeovn.io'],
    ['VpcDefaultSubnet', '.spec.defaultSubnet', 'string', 'subnets.kubeovn.io'],
    ['VpcPeerings', '.status.vpcPeerings', 'list', ''],
  ];
  return resDisplayCols(t, tupleList);
}

export function vpcInputFields(t: any): InputFieldConfig[] {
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
      defaultValue: 'Vpc',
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
      defaultValuePrefix: 'vpc-',
      validation: value => {
        const minLength = validationRules.minLength(10)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) return maxLength;

        return { isValid: /^[a-zA-Z0-9-]+$/.test(value), message: '只能包含字母、数字和中划线' };
      },
      helperText: '10-20个字符，只能包含字母、数字和中划线',
    },
    {
      id: '$.metadata.annotations.cloudResName',
      label: 'vpc-name',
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
      id: '$.metadata.annotations.cloudVpcNetworkCidrs',
      label: 'vpc-net',
      required: true,
      defaultValue: '192.168.0.0/16',
      type: 'text',
      multiline: true,
      validation: value => {
        // 验证是否为合规的网段地址的string格式
        const isValid = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(value);
        return {
          isValid,
          message: isValid ? undefined : '请输入有效的网段地址格式 (例如: 192.168.1.0/24)',
        };
      },
    },
    {
      id: '$.metadata.annotations.cloudResDesc',
      label: 'description',
      required: false,
      defaultValue: '',
      type: 'text',
      multiline: true,
      rows: 3,
      validation: value => {
        if (value.trim().length === 0) return { isValid: true };
        const maxLength = validationRules.maxLength(500)(value);
        if (!maxLength.isValid) return maxLength;
        return { isValid: true };
      },
    },
  ];
  return resFields;
}

export function subnetDisplayCols(t: any) {
  const tupleList = [
    ['resID', '.metadata.name', 'string', 'subnets.kubeovn.io'],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    ['forVpc', '.spec.vpc', 'string', 'vpcs.kubeovn.io'],
    ['subnetCidr', '.spec.cidrBlock', 'string', ''],
    ['subnetGateway', '.spec.gateway', 'string', ''],
  ];

  return resDisplayCols(t, tupleList);
}

export function subnetInputFields(t: any): InputFieldConfig[] {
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
    // name
    {
      id: '$.metadata.name',
      label: 'ovnName',
      required: true,
      multiline: true,
      disabled: true,
      defaultValue: '',
      defaultValuePrefix: 'subnet-',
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
      label: 'subnet-name',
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
      label: 'subnet-net',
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
      label: 'subnet-gw',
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
      label: 'description',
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
      id: '$.spec.vpc',
      label: 'forVpc',
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: 'vpcs.kubeovn.io',
      // selectFn: getVpcList,
      type: 'text',
      multiline: true,
      rows: 3,
      // 校验 value 的值 在 getVpcList() 返回的 string list 中， 如果没返回则提示错误
      // validation: value => {
      //   return getVpcList().includes(value) ? { isValid: true } : { isValid: false, message: '请选择正确的vpc' };
      // },
    },
  ];
  return resFields;
}

// 路由表 Route Table
export function routeTableDisplayCols(t: any) {
  const tupleList = [
    ['resID', '.metadata.name', 'string', 'cloud:/cloud/networking/routeTable/:name', 'rt-'],
    ['forVpc', '.metadata.name', 'string', 'vpcs.kubeovn.io'],
  ];
  return resDisplayCols(t, tupleList);
}

/*
type StaticRoute struct {
	Policy     RoutePolicy `json:"policy,omitempty"`
	CIDR       string      `json:"cidr"`
	NextHopIP  string      `json:"nextHopIP"`
	ECMPMode   string      `json:"ecmpMode"`
	BfdID      string      `json:"bfdId"`
	RouteTable string      `json:"routeTable"`
}
*/
export function routeTableDetailDisplayCols(t: any) {
  const tupleList = [
    ['routeCidr', '.spec.cidr', 'string', ''],
    ['routeNextHopIP', '.spec.nextHopIP', 'string', ''],
    ['routePolicy', '.spec.policy', 'string', ''],
    ['routeStatus', '.spec.status', 'string', ''],
    // ['routeTable', '.routeTable', 'string', ''],
    // ['bfdId', '.bfdId', 'string', ''],
    // ['ecmpMode', '.ecmpMode', 'string', ''],
  ];
  return resDisplayCols(t, tupleList);
}

export function cloudInstanceCols(t: any) {
  const cloudInstanceList = [
    ['resID', '.metadata.name', 'string', 'pod'],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    ['resStatus', '.status.phase', 'string', ''],
    ['instanceImg', '.spec.containers[0].image', 'string', ''],
    [
      'instanceSubnet',
      '.metadata.annotations.[ovn.kubernetes.io/logical_switch]',
      'string',
      'subnets.kubeovn.io',
    ],
    ['instanceIPAddr', '.metadata.annotations.[ovn.kubernetes.io/ip_address]', 'string', ''],
    // ['VpcNetCidrs', '.metadata.annotations.cloudVpcNetworkCidrs', 'stringList', ''],
    // ['VpcSubnets', '.status.subnets', 'list', 'subnets.kubeovn.io'],
    // ['VpcDefaultSubnet', '.spec.defaultSubnet', 'string', 'subnets.kubeovn.io'],
    // ['VpcPeerings', '.status.vpcPeerings', 'list', ''],
  ];
  const clos: any[] = [];
  pushClos(cloudInstanceList, clos, t);

  return clos;
}

export function cloudInstanceInputFields(t: any): InputFieldConfig[] {
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    '$.apiVersion': 'v1',
    '$.kind': 'Pod',
    '$.metadata.namespace': 'default',
    */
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
      defaultValue: 'Pod',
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
    // .metadata.annotations?.podType === 'cloudInstance'
    {
      id: '$.metadata.annotations.podType',
      label: 'cloudInstanceType',
      defaultValue: 'cloudInstance',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.labels.[cloud.res.type]',
      label: 'label-res-type',
      defaultValue: 'cloud-instance',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.containers[0].name',
      label: 'instanceContainerName',
      defaultValue: 'cloud-instance-container',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.spec.containers[0].securityContext.privileged',
      label: 'instancePrivileged',
      required: true,
      defaultValue: true,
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
      defaultValuePrefix: 'i-',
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
      label: 'instance-name',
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
      label: 'description',
      required: false,
      defaultValue: '',
      type: 'text',
      multiline: true,
      rows: 3,
      validation: value => {
        const valueString = value as string;
        if (valueString.trim().length === 0) return { isValid: true };
        const maxLength = validationRules.maxLength(500)(valueString);
        if (!maxLength.isValid) return maxLength;
        return { isValid: true };
      },
    },
    {
      id: '$.metadata.annotations.[ovn.kubernetes.io/logical_switch]',
      label: 'forSubnet',
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: 'subnets.kubeovn.io',
      type: 'text',
      multiline: false,
      rows: 1,
    },
    {
      id: '$.spec.containers[0].image',
      label: 'instanceImage',
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: 'cloudInstanceImages',
      type: 'text',
      multiline: false,
      rows: 1,
    },
    {
      id: '$.spec.volumes[0].configMap.name',
      label: 'instanceSSHKey',
      required: false,
      defaultValue: '',
      inputType: 'select',
      resKey: 'cloudSSHKeys',
      type: 'text',
      multiline: false,
      rows: 1,
      withValues: {
        '$.spec.volumes[0].name': 'authorized-keys-conf',
        '$.spec.volumes[0].configMap.namespace': 'cloud-ssh-keys',
        '$.spec.volumes[0].configMap.defaultMode': 420,
        '$.spec.containers[0].volumeMounts[0].name': 'authorized-keys-conf',
        '$.spec.containers[0].volumeMounts[0].mountPath': '/root/.ssh/authorized_keys',
        '$.spec.containers[0].volumeMounts[0].subPath': 'ssh-pub',
      },
    },
  ];
  return resFields;
}

/*
apiVersion: v1
kind: ConfigMap
metadata:
  name: img-****
  namespace: cloud-instance-images
data:
  resName: 'nginx.alpine'
  image: "docker.io/library/nginx:alpine"
  resDesc: "nginx alpine"
*/
export function cloudInstanceImgCols(t: any) {
  const colList = [
    ['resID', '.metadata.name', 'string', 'ConfigMap'],
    ['resName', '.data.resName', 'string', ''],
    ['resDesc', '.data.resDesc', 'string', ''],
    ['cloudInstanceImg', '.data.image', 'string', ''],
  ];
  const clos: any[] = [];
  pushClos(colList, clos, t);
  return clos;
}

export function cloudInstanceImgInputFields(t: any): InputFieldConfig[] {
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    apiVersion: v1
    kind: ConfigMap
    metadata:
      name: img-****
      namespace: cloud-instance-images
    */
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
      defaultValue: 'ConfigMap',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.namespace',
      label: 'namespace',
      defaultValue: 'cloud-instance-images',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.name',
      label: 'ovnName',
      required: true,
      multiline: true,
      disabled: true,
      defaultValue: '',
      defaultValuePrefix: 'img-',
      validation: value => {
        const minLength = validationRules.minLength(10)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) return maxLength;

        return { isValid: /^[a-zA-Z0-9-]+$/.test(value), message: '只能包含字母、数字和中划线' };
      },
      helperText: '10-20个字符，只能包含字母、数字和中划线',
    },
    {
      id: '$.data.resName',
      label: 'instance-image-name',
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
      id: '$.data.resDesc',
      label: 'description',
      required: false,
      defaultValue: '',
      type: 'text',
      multiline: true,
      rows: 3,
      validation: value => {
        if (value.trim().length === 0) return { isValid: true };
        const maxLength = validationRules.maxLength(500)(value);
        if (!maxLength.isValid) return maxLength;
        return { isValid: true };
      },
    },
    {
      id: '$.data.image',
      label: 'instanceImage',
      required: true,
      defaultValue: '',
      inputType: 'select',
      type: 'text',
      rows: 1,
      validation: value => {
        const minLength = validationRules.minLength(1)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(500)(value);
        if (!maxLength.isValid) return maxLength;

        return { isValid: true };
      },
    },
  ];
  return resFields;
}

export function cloudSSHKeyCols(t: any) {
  const colList = [
    ['resID', '.metadata.name', 'string', 'ConfigMap'],
    ['resName', '.data.resName', 'string', ''],
    ['resDesc', '.data.resDesc', 'string', ''],
    // ['SSHKeyPub', '.data.ssh-pub', 'string', ''],
  ];
  const clos: any[] = [];
  pushClos(colList, clos, t);
  return clos;
}

export function cloudSSHKeyInputFields(t: any): InputFieldConfig[] {
  const resFields: InputFieldConfig[] = [
    // 默认不可配置的字段
    /*
    apiVersion: v1
    kind: ConfigMap
    metadata:
      name: img-****
      namespace: cloud-ssh-keys
    */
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
      defaultValue: 'ConfigMap',
      disabled: true,
      hidden: true,
    },
    // 'cloud-ssh-keys'
    {
      id: '$.metadata.namespace',
      label: 'namespace',
      defaultValue: 'default',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.labels.[cloud.res.type]',
      label: 'label-res-type',
      defaultValue: 'ssh-key',
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.name',
      label: 'ovnName',
      required: true,
      multiline: true,
      disabled: true,
      defaultValue: '',
      defaultValuePrefix: 'kp-',
      validation: value => {
        const minLength = validationRules.minLength(10)(value);
        if (!minLength.isValid) return minLength;

        const maxLength = validationRules.maxLength(20)(value);
        if (!maxLength.isValid) return maxLength;

        return { isValid: /^[a-zA-Z0-9-]+$/.test(value), message: '只能包含字母、数字和中划线' };
      },
      helperText: '10-20个字符，只能包含字母、数字和中划线',
    },
    {
      id: '$.data.resName',
      label: 'ssh-key-name',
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
      id: '$.data.resDesc',
      label: 'description',
      required: false,
      defaultValue: '',
      type: 'text',
      multiline: true,
      rows: 3,
      validation: value => {
        if (value.trim().length === 0) return { isValid: true };
        const maxLength = validationRules.maxLength(500)(value);
        if (!maxLength.isValid) return maxLength;
        return { isValid: true };
      },
    },
    {
      id: '$.data.ssh-pub',
      label: 'ssh-pub',
      required: false,
      defaultValue: '',
      type: 'text',
      multiline: true,
      rows: 10,
      validation: value => {
        if (value.trim().length === 0) return { isValid: true };
        const maxLength = validationRules.maxLength(8000)(value);
        if (!maxLength.isValid) return maxLength;
        return { isValid: true };
      },
    },
  ];
  return resFields;
}
