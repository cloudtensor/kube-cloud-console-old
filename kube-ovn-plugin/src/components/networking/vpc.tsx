import { Icon } from '@iconify/react';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import Empty from '@kinvolk/headlamp-plugin/lib/CommonComponents/EmptyContent';
import { ResourceClasses } from '@kinvolk/headlamp-plugin/lib/k8s';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import React, { useCallback, useMemo, useState } from 'react';
import {
  BACKEND_GROUP_LABEL,
  CLOUD_LABEL_NAMESPACE,
  EIP_GREOUP_PROVIDER_KEY,
  IGNORED_VALUE,
  SUBANET_VPC_LABEL_KEY,
  VPC_LABEL,
  VPC_RES_LABEL_KEY,
} from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValue, getJsonPathValueStr } from '../../utils/jsonUtil';
import { InfoCard, resAge } from '../common/common';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { formatLocalDate } from '../common/Details';
import { createValidationRules, InputFieldConfig } from '../common/InputForm';
import ResourceListView from '../common/ResourceListView/ResourceListView';
import { RowAction } from '../common/ResourceListView/ResourceTable';
import {
  BatchDataExtractor,
  ConfigMapListProvider,
  CRIListProvider,
  CRIProvider,
  EIPGroupsProvider,
  ServiceListProvider,
} from '../common/ResourceProvider';
import {
  HeaderConfig,
  TabAreaActionsConfig,
  TabContentProps,
  TabDetails,
  TabItem,
} from '../common/TabDetails';
import { InstanceDisplayComponent } from '../compute/cloudServers';
import {
  backendGroupInputFields,
  BackendGroupPortsDetails,
} from './backendGroup';
import { LabelDetailDisplayComponent } from './cloudLabel';
import {
  DNATTableDisplayComponent,
  SNATTableDisplayComponent,
} from './natGateway';
import {
  DeleteSubnetButton,
  EditSubnetButton,
  subnetInputFields,
} from './privateNetwork';
import { RouteTableItems } from './routeTable';
import { SubnetVipDisplayComponent } from './subnetVip';

export function vpcActivityTitle(item: any, t: any) {
  return t('VPC Network') + ' ' + item.metadata.name;
}

// 验证 VPC 是否可以删除的通用函数
function validateVPCDeletion(item: KubeObject, t: any): string {
  // 1. 检查是否有关联的 subnet
  const subnets = getJsonPathValue(item, '.status.subnets');
  if (Array.isArray(subnets) && Array.isArray(subnets[0]) && subnets[0].length > 0) {
    return t('Referenced by {{count}} subnet(s)', {
      count: subnets[0].length,
    });
  }

  // 2. 检查是否接入外网
  const enableExternal = getJsonPathValue(item, '.spec.enableExternal');
  const extraExternalSubnet = getJsonPathValue(item, '.spec.extraExternalSubnets[0]');
  const hasExternalSubnet =
    Array.isArray(enableExternal) &&
    enableExternal[0] === true &&
    Array.isArray(extraExternalSubnet) &&
    typeof extraExternalSubnet[0] === 'string' &&
    extraExternalSubnet[0].length > 0;

  if (hasExternalSubnet) {
    return t('Has joined external network. Please leave external network first.');
  }

  return '';
}

export function vpcActivityID(item: any) {
  return 'detail-vpc-' + item.metadata.name;
}

export function vpcDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    [
      'resID',
      '.metadata.name',
      'local-link',
      VpcTabDetails,
      '',
      { location: 'split-right', activityTitle: vpcActivityTitle },
    ], //cloud:vpcDetailsRoute:name vpcs.kubeovn.io
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    ['VpcNetCidrs', '.metadata.annotations.cloudVpcNetworkCidrs', 'stringList', ''],
    // ['VpcSubnets', '.status.subnets', 'list', 'subnets.kubeovn.io'], // subnets.kubeovn.io
    // ['VpcDefaultSubnet', '.spec.defaultSubnet', 'string', 'subnets.kubeovn.io'], //subnets.kubeovn.io
    // $.spec.extraExternalSubnets[0]
    ['VpcExtraExternalSubnets', '.spec.extraExternalSubnets[0]', 'string', 'subnets.kubeovn.io'],
    ['VpcPeerings', '.status.vpcPeerings', 'list', ''],
  ];
  pushClos(tupleList, cols, t);

  const age = resAge(t);
  return [...cols, age];
}

export function vpcInputFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  // 分割 VPC_LABEL 为 key: value 的格式
  const idx = VPC_LABEL.indexOf('=');
  const key = VPC_LABEL.substring(0, idx);
  const value = VPC_LABEL.substring(idx + 1);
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
      defaultValue: 'Vpc',
      disabled: true,
      hidden: true,
    },
    {
      id: label_key,
      label: 'vpc-labels',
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
      defaultValuePrefix: 'vpc-',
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
      id: '$.metadata.annotations.cloudVpcNetworkCidrs',
      label: t('VPC Network CIDR'),
      required: true,
      defaultValue: '192.168.0.0/16',
      type: 'text',
      multiline: true,
      validation: value => {
        // 验证是否为合规的网段地址的string格式
        const isValid = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(value as string);
        return {
          isValid,
          message: isValid ? undefined : '请输入有效的网段地址格式 (例如: 192.168.1.0/24)',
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
      id: '$.spec.extraExternalSubnets[0]',
      label: t('Access to Internet'),
      required: false,
      defaultValue: '',
      inputType: 'select',
      resKey: EIP_GREOUP_PROVIDER_KEY,
      type: 'text',
      inputWidth: '60%',
      withValues: {
        '$.spec.enableExternal': true,
        '$.metadata.labels.extraExternalSubnet': '$thisValue',
      },
    },
  ];
  return resFields;
}

export function vpcDisplayComponent(t: any) {
  const title = 'VPC Network';
  const [resRecord, setResRecord] = useState<Record<string, Record<string, string>>>({});

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: vpcInputFields(t),
      showPreview: true,
      resRecord: resRecord,
      maxWidth: 'md',
    });
  }, [t, title, resRecord]);

  // 批量删除 VPC 时的验证函数
  const deleteMultipleButtonProps = useMemo(() => {
    return {
      validateFunction: ({ items }: { items: KubeObject[] }) => {
        const validItems: KubeObject[] = [];
        const invalidItems: Array<{ item: KubeObject; reason: string }> = [];

        items.forEach(item => {
          const reason = validateVPCDeletion(item, t);
          if (reason) {
            invalidItems.push({ item, reason });
          } else {
            validItems.push(item);
          }
        });

        return { validItems, invalidItems };
      },
    };
  }, [t]);

  return (
    <EIPGroupsProvider setResRecord={setResRecord}>
      <CRIListProvider crdName={'vpcs.kubeovn.io'} labelSelector={VPC_LABEL}>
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
            deleteMultipleButtonProps={deleteMultipleButtonProps}
            columns={vpcDisplayCols(t)}
            actions={vpcActions(t)}
            noRowDefaultActions
          />
        )}
      </CRIListProvider>
    </EIPGroupsProvider>
  );
}

export const vpcActions = (t: any): RowAction[] => [
  {
    id: 'Access to Internet',
    action: ({ item, closeMenu }) => (
      <JoinExternalButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
  // LeaveExternalButton
  {
    id: 'Leave External',
    action: ({ item, closeMenu }) => (
      <LeaveExternalButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
  // EditVpcButton
  {
    id: 'Edit VPC',
    action: ({ item, closeMenu }) => (
      <EditVpcButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} key="edit vpc" />
    ),
  },
  // delete vpc
  {
    id: 'Delete VPC',
    action: ({ item, closeMenu }) => (
      <DeleteVpcButton
        t={t}
        item={item}
        buttonStyle="menu"
        afterConfirm={closeMenu}
        key="delete vpc"
      />
    ),
  },
];

// vpc 接入外网
interface ButtonProps {
  t?: any;
  item?: KubeObject;
  afterConfirm?: () => void;
  buttonStyle?: ButtonStyle;
}

export function JoinExternalButton(props: ButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = 'Access to Internet';
  const [resRecord, setResRecord] = useState<Record<string, Record<string, string>>>({});

  const vpcJoinExternalPath = (externalItem, clusterName) => {
    console.log(
      'JoinExternalButton extraExternalSubnets :',
      externalItem,
      externalItem?.spec?.extraExternalSubnets[0]
    );
    const patchData = {
      metadata: {
        labels: {
          extraExternalSubnet: externalItem?.spec?.extraExternalSubnets[0],
        },
      },
      spec: {
        enableExternal: true,
        extraExternalSubnets: [externalItem?.spec?.extraExternalSubnets[0]],
      },
    };
    console.log('JoinExternalButton patchData :', patchData);
    return item.patch(patchData);
  };

  const getMessageFn = () => {
    return {
      title: (data, data_t) => 'VPC ' + item.metadata.name + ' ' + t('Access to Internet'),
      titleIcon: (data, data_t) => 'mdi:link-variant',
      startMessage: (data, data_t) =>
        t('Vpc {{vpcName}} Joining External Network.', { vpcName: item.metadata.name }),
      cancelledMessage: (data, data_t) =>
        t('Vpc {{vpcName}} Cancelled Joining External Network.', { vpcName: item.metadata.name }),
      successMessage: (data, data_t) =>
        t('Vpc {{vpcName}} Join External Network Successfully.', {
          vpcName: item.metadata.name,
        }),
      errorMessage: (data, data_t) =>
        t('Vpc {{vpcName}} Join External Network Failed.', { vpcName: item.metadata.name }),
      failedMessage: (data, data_t) =>
        t('Vpc {{vpcName}} Failed to Join External Network.', { vpcName: item.metadata.name }),
      failedMessages: (data, data_t) =>
        t('Vpc {{vpcName}} Failed to Join External Network.', { vpcName: item.metadata.name }),
    };
  };

  const listS: InputFieldConfig[] = [
    {
      id: '$.spec.extraExternalSubnets[0]',
      label: t('Access to Internet'),
      required: false,
      defaultValue: '',
      inputType: 'select',
      resKey: EIP_GREOUP_PROVIDER_KEY,
      type: 'text',
      inputWidth: '60%',
      withValues: {
        '$.spec.enableExternal': true,
        '$.metadata.labels.extraExternalSubnet': '$thisValue',
      },
    },
  ];

  const validateFunction = useMemo(() => {
    return () => {
      const a = getJsonPathValue(item, '.spec.enableExternal');
      const b = getJsonPathValue(item, '.spec.extraExternalSubnets[0]');
      const hasExternalSubnet =
        Array.isArray(a) &&
        a[0] === true &&
        Array.isArray(b) &&
        typeof b[0] === 'string' &&
        b[0].length > 0;
      // 打印下 a b 的类型和值
      console.log('validateFunction a :', a, typeof a);
      console.log('validateFunction b :', b, typeof b);

      console.log('validateFunction hasExternalSubnet :', hasExternalSubnet, item);
      if (hasExternalSubnet) {
        return t('Vpc {{vpcName}} has already joined external network.', {
          vpcName: item.metadata.name,
        });
      }
      return null;
    };
  }, [item, t]);

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: listS,
      showPreview: true,
      resRecord: resRecord,
      afterConfirm: afterConfirm,
      applyFn: vpcJoinExternalPath,
      getMessageFn: getMessageFn,
      validateFunction: validateFunction,
    });
  }, [resRecord, validateFunction]);

  return (
    <EIPGroupsProvider setResRecord={setResRecord}>
      <CreateResourceButton
        resourceClass={null}
        resourceName={t(title)}
        description={t(title)}
        onClickFn={onClickFn}
        buttonStyle={buttonStyle}
        icon={'mdi:link-variant'}
      />
    </EIPGroupsProvider>
  );
}

export function LeaveExternalButton(props: ButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = 'Leave External Network';

  const vpcLeaveExternalPath = (externalItem, clusterName) => {
    const patchData = {
      spec: {
        enableExternal: null,
        extraExternalSubnets: null,
      },
    };
    return item.patch(patchData);
  };

  const listS: InputFieldConfig[] = [
    {
      id: '$.spec.enableExternal',
      label: t('Leave External Network'),
      required: false,
      defaultValue: false,
      inputType: 'text',
      hidden: true,
    },
  ];

  const getMessageFn = () => {
    return {
      title: (data, data_t) => 'VPC ' + item.metadata.name + ' ' + t('Leave External Network'),
      titleIcon: (data, data_t) => 'mdi:link-variant-off',
      startMessage: (data, data_t) =>
        t('Vpc {{vpcName}} Leaving External Network.', { vpcName: item.metadata.name }),
      cancelledMessage: (data, data_t) =>
        t('Vpc {{vpcName}} Cancelled Leaving External Network.', { vpcName: item.metadata.name }),
      successMessage: (data, data_t) =>
        t('Vpc {{vpcName}} Leave External Network Successfully.', {
          vpcName: item.metadata.name,
        }),
      errorMessage: (data, data_t) =>
        t('Vpc {{vpcName}} Leave External Network Failed.', { vpcName: item.metadata.name }),
      failedMessage: (data, data_t) =>
        t('Vpc {{vpcName}} Failed to Leave External Network.', { vpcName: item.metadata.name }),
      failedMessages: (data, data_t) =>
        t('Vpc {{vpcName}} Failed to Leave External Network.', { vpcName: item.metadata.name }),
    };
  };

  const externalSubnet = useMemo(() => {
    const a = getJsonPathValue(item, '.spec.enableExternal');
    const b = getJsonPathValue(item, '.spec.extraExternalSubnets[0]');

    console.log('validateFunction a :', a, typeof a);
    console.log('validateFunction b :', b, typeof b);

    if (
      Array.isArray(a) &&
      a[0] === true &&
      Array.isArray(b) &&
      typeof b[0] === 'string' &&
      b[0].length > 0
    ) {
      return b[0];
    }
    return '';
  }, [item]);

  console.log('validateFunction externalSubnet :', externalSubnet, item);

  const validateFunction = useMemo(() => {
    return ({ checkResRecord }) => {
      if (!externalSubnet) {
        // 返回信息，vpc 没有加入外网
        return t('Vpc {{vpcName}} has not joined external network.', {
          vpcName: item.metadata.name,
        });
      }
      // 如果 resRecord 中有 vpc-eip-dnats, vpc-eip-snats, vpc-eips 的记录，则返回字符串，显示有多少条dnat snat 和eip 依赖vpc外网，不能离开
      // 计算eip 条目数时需要排除 vpc 本身的eip
      // 分别显示 dnat snat eip 条目数
      // 检查 resRecord 中是否有依赖 VPC 外网的资源
      const dnats = checkResRecord['vpc-eip-dnats'] || {};
      const snats = checkResRecord['vpc-eip-snats'] || {};
      const eips = checkResRecord['vpc-eips'] || {};

      const dnatCount = Object.keys(dnats).length;
      const snatCount = Object.keys(snats).length;

      // 计算 EIP 条目数时需要排除 vpc 本身的 eip
      // vpc 本身的 eip 名称格式为: ${item.metadata.name}-${externalSubnet}
      const vpcEipName = `${item.metadata.name}-${externalSubnet}`;
      const eipCount = Object.entries(eips).filter(
        ([eipName, bindIp]) => !eipName.includes(vpcEipName) && bindIp
      ).length;

      // 如果有依赖资源，返回错误信息
      if (dnatCount > 0 || snatCount > 0 || eipCount > 0) {
        // log 打印详细的依赖信息
        console.log('validateFunction dnats :', dnats);
        console.log('validateFunction snats :', snats);
        console.log('validateFunction eips :', eips);
        const parts: string[] = [];
        let index = 1;
        if (dnatCount > 0) {
          parts.push(t('{{index}}. DNAT rules {{count}}', { index: index++, count: dnatCount }));
        }
        if (snatCount > 0) {
          parts.push(t('{{index}}. SNAT rules {{count}}', { index: index++, count: snatCount }));
        }
        if (eipCount > 0) {
          parts.push(t('{{index}}. EIP {{count}}', { index: index++, count: eipCount }));
        }

        return t('Vpc {{vpcName}} external network has dependencies: \n{{dependencies}}', {
          vpcName: item.metadata.name,
          dependencies: parts.join('\n'),
        });
      }

      return '';
    };
  }, [externalSubnet, item, t]);

  function GetResRecord({ setCheckResRecord, children }) {
    const vpcEipName = `${item.metadata.name}-${externalSubnet}`;
    // 获取 vpcEipName 的 dnat snat
    // 获取 vpc 下的 eip
    const labelSelector = 'vpcLRPEip=' + vpcEipName;
    return (
      <CRIListProvider crdName={'ovn-dnat-rules.kubeovn.io'} labelSelector={labelSelector}>
        {dnatItems => (
          <CRIListProvider crdName={'ovn-snat-rules.kubeovn.io'} labelSelector={labelSelector}>
            {snatItems => (
              <CRIListProvider
                crdName={'ovn-eips.kubeovn.io'}
                labelSelector={'ovn.kubernetes.io/vpc=' + item.metadata.name}
              >
                {eipItems => (
                  <BatchDataExtractor
                    configs={[
                      {
                        items: dnatItems || [],
                        recordKey: 'vpc-eip-dnats',
                        getKeyValue: item => [item.metadata.name, ''],
                      },
                      {
                        items: snatItems || [],
                        recordKey: 'vpc-eip-snats',
                        getKeyValue: item => [item.metadata.name, ''],
                      },
                      {
                        items: eipItems || [],
                        recordKey: 'vpc-eips',
                        getKeyValue: item => [
                          item.metadata.name,
                          getJsonPathValueStr(item, '.spec.ipName') ||
                          getJsonPathValueStr(item, '.spec.v4Ip') ||
                          '',
                        ],
                      },
                    ]}
                    setResRecord={setCheckResRecord}
                  >
                    {children}
                  </BatchDataExtractor>
                )}
              </CRIListProvider>
            )}
          </CRIListProvider>
        )}
      </CRIListProvider>
    );
  }

  const onClickFn = useCallback(
    () =>
      launchCreateResourceDialog({
        resourceName: t(title),
        inputFields: listS,
        showPreview: false,
        maxWidth: { width: 'xs', height: '30vh' },
        afterConfirm: afterConfirm,
        applyFn: vpcLeaveExternalPath,
        getMessageFn: getMessageFn,
        validateFunction: validateFunction,
        GetResRecord: GetResRecord,
        // setResRecord: setResRecord,
      }),
    [vpcLeaveExternalPath, getMessageFn, validateFunction, t, item]
  );

  return (
    <CreateResourceButton
      resourceClass={null}
      resourceName={t(title)}
      description={t(title)}
      onClickFn={onClickFn}
      buttonStyle={buttonStyle}
      icon={'mdi:link-variant-off'}
    />
  );
}

export function EditVpcButton(props: ButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = 'Edit VPC';

  const EditVpcPath = (externalItem, clusterName) => {
    console.log('EditVpcButton :', externalItem);
    const patchData = {
      metadata: {
        annotations: {
          cloudResName:
            externalItem?.metadata?.annotations?.cloudResName ||
            item?.metadata?.annotations?.cloudResName,
          cloudResDesc: externalItem?.metadata?.annotations?.cloudResDesc || null,
        },
      },
    };
    console.log('EditVpcPath patchData :', patchData);
    return item.patch(patchData);
  };

  const getMessageFn = () => {
    return {
      title: (data, data_t) =>
        'VPC ' +
        item.metadata.name +
        ' ' +
        t('Edit: {{ itemName }}', { itemName: t('Properties') }),
      titleIcon: (data, data_t) => 'mdi:pencil',
      startMessage: (data, data_t) =>
        t('Editing Vpc {{vpcName}} properties...', { vpcName: item.metadata.name }),
      cancelledMessage: (data, data_t) =>
        t('Cancelled editing Vpc {{vpcName}} properties.', { vpcName: item.metadata.name }),
      successMessage: (data, data_t) =>
        t('Vpc {{vpcName}} properties updated successfully.', { vpcName: item.metadata.name }),
      errorMessage: (data, data_t) =>
        t('Error updating Vpc {{vpcName}} properties.', { vpcName: item.metadata.name }),
      failedMessage: (data, data_t) =>
        t('Failed to update Vpc {{vpcName}} properties.', { vpcName: item.metadata.name }),
      failedMessages: (data, data_t) =>
        t('Failed to update Vpc {{vpcName}} properties.', { vpcName: item.metadata.name }),
    };
  };

  const validationRules = createValidationRules(t);

  const listS: InputFieldConfig[] = [
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      disabled: true,
      defaultValue: item.metadata.name,
      inputWidth: '40%',
    },
    {
      id: '$.metadata.annotations.cloudResName',
      label: t('Res Name'),
      required: true,
      defaultValue: item?.metadata?.annotations?.cloudResName || '',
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
      defaultValue: item?.metadata?.annotations?.cloudResDesc || '',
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
  ];

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: listS,
      showPreview: true,
      afterConfirm: afterConfirm,
      applyFn: EditVpcPath,
      getMessageFn: getMessageFn,
    });
  }, [t, item]);

  // return (
  //   <CreateResourceButton
  //     resourceClass={null}
  //     resourceName={t(title)}
  //     description={t(title)}
  //     onClickFn={onClickFn}
  //     buttonStyle={buttonStyle}
  //     icon={'mdi:pencil-outline'}
  //   />
  // );
  return (
    <ActionButton
      color="primary"
      description={t(title) || '编辑VPC'}
      icon={'mdi:pencil-outline'}
      onClick={onClickFn}
      buttonStyle={buttonStyle}
      edge="end"
    />
  );
}

export function DeleteVpcButton(props: ButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = 'Delete VPC';

  // applyFn - 直接删除
  const vpcDeletePath = (item, clusterName) => {
    return item.delete();
  };

  // getMessageFn - 删除相关的消息
  const getMessageFn = () => {
    return {
      title: (data, data_t) => 'VPC ' + item.metadata.name + ' ' + t('Delete VPC'),
      titleIcon: (data, data_t) => 'mdi:delete-variant',
      startMessage: (data, data_t) =>
        t('Deleting VPC {{vpcName}}.', { vpcName: item.metadata.name }),
      cancelledMessage: (data, data_t) =>
        t('Cancelled deleting VPC {{vpcName}}.', { vpcName: item.metadata.name }),
      successMessage: (data, data_t) =>
        t('VPC {{vpcName}} deleted successfully.', { vpcName: item.metadata.name }),
      errorMessage: (data, data_t) =>
        t('Failed to delete VPC {{vpcName}}.', { vpcName: item.metadata.name }),
      failedMessage: (data, data_t) =>
        t('Failed to delete VPC {{vpcName}}.', { vpcName: item.metadata.name }),
      failedMessages: (data, data_t) =>
        t('Failed to delete VPC {{vpcName}}.', { vpcName: item.metadata.name }),
    };
  };

  // validateFunction - 校验逻辑
  const validateFunction = useMemo(() => {
    return () => {
      return validateVPCDeletion(item, t);
    };
  }, [item, t]);

  const onClickFn = useCallback(
    () =>
      launchCreateResourceDialog({
        resourceName: t(title),
        inputFields: [],
        showPreview: false,
        maxWidth: { width: 'xs', height: '30vh' },
        afterConfirm: afterConfirm,
        applyFn: vpcDeletePath,
        getMessageFn: getMessageFn,
        validateFunction: validateFunction,
      }),
    [vpcDeletePath, getMessageFn, validateFunction, t, item]
  );

  return (
    <CreateResourceButton
      resourceClass={null}
      resourceName={t(title)}
      description={t(title)}
      onClickFn={onClickFn}
      buttonStyle={buttonStyle}
      icon={'mdi:delete-variant'}
    />
  );
}

// ============================================================
// VpcTabDetails - 使用 TabDetails 组件实现的 VPC 详情页
// ============================================================
const vpcExtraInfo = t => {
  return (resource: any) => [
    {
      name: t('Res ID'),
      value: resource.metadata.name,
    },
    {
      name: t('Res Name'),
      value: resource.metadata.annotations.cloudResName,
    },
    {
      name: t('Creation'),
      value: formatLocalDate(resource.metadata.creationTimestamp),
    },
    {
      name: t('VPC Network CIDR'),
      value: resource.metadata.annotations.cloudVpcNetworkCidrs,
    },
    {
      name: t('Res Description'),
      value: resource.metadata.annotations.cloudResDesc,
    },
  ];
};

interface VpcTabDetailsProps {
  name: string;
}

function VpcTabSubnetsSection(props: TabContentProps & { t: (key: string) => string }) {
  const { resource, t } = props;
  const vpcName = resource?.metadata?.name;
  const VpcNetCidrs = getJsonPathValueStr(
    resource as any,
    '.metadata.annotations.cloudVpcNetworkCidrs'
  );
  const VpcResName = getJsonPathValueStr(resource as any, '.metadata.annotations.cloudResName');
  const vpcSubnets = getJsonPathValueStr(resource as any, '.status.subnets');

  const vpcFields = useMemo(
    () => [
      {
        id: '$.spec.vpc',
        label: t('For Vpc'),
        required: true,
        defaultValue: vpcName,
        inputType: 'text',
        type: 'text',
        disabled: true,
        hidden: true,
      },
      // IGNORED_VALUE vpcName
      {
        id: '$.vpc.display.' + IGNORED_VALUE,
        label: t('For Vpc'),
        required: true,
        defaultValue: `${vpcName} (${VpcResName} | ${VpcNetCidrs})`,
        inputType: 'text',
        type: 'text',
        disabled: true,
      },
      {
        id: '$.metadata.labels.' + SUBANET_VPC_LABEL_KEY,
        label: 'forVpc',
        required: true,
        defaultValue: vpcName,
        inputType: 'text',
        type: 'text',
        disabled: true,
        hidden: true,
      },
    ],
    [t, vpcName, resource]
  );

  const inputFields = useMemo(() => {
    const allInputFields = JSON.parse(JSON.stringify(subnetInputFields(t)));
    const filteredInputFields = allInputFields.filter(item => item.id !== '$.spec.vpc');
    return [...filteredInputFields.slice(0, 3), ...vpcFields, ...filteredInputFields.slice(3)];
  }, [t, vpcFields]);

  const [resRecord] = useState<Record<string, Record<string, string>>>({});

  const onCreateSubnet = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t('Vpc Subnets'),
      inputFields: inputFields,
      resRecord: resRecord,
      showPreview: true,
    });
  }, [t, inputFields, resRecord]);

  if (!vpcSubnets || vpcSubnets.length === 0) {
    return (
      <SectionBox title={t('Vpc Subnets')}>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Empty>{t('No vpc subnets found')}</Empty>
        </Paper>
        <Paper variant="outlined" sx={{ mt: 2, p: 1 }}>
          <ActionButton
            color="primary"
            description={t('Create Subnet')}
            icon="mdi:plus"
            onClick={onCreateSubnet}
          // buttonStyle="icon"
          />
        </Paper>
      </SectionBox>
    );
  }

  const subnetNames = vpcSubnets.split(',');
  const tabs: TabItem[] = subnetNames.map((subnetName: string) => ({
    id: subnetName.trim(),
    label: subnetName.trim(),
    contentRenderer: SubnetDetailTabContent,
    contentProps: {
      subnetName: subnetName.trim(),
    },
  }));

  const tabAreaActions: TabAreaActionsConfig = {
    position: 'top',
    actions: [
      <Button
        key="create-subnet"
        variant="contained"
        color="primary"
        size="small"
        startIcon={<Icon icon="mdi:plus" />}
        fullWidth
        onClick={onCreateSubnet}
      >
        {t('Create Subnet')}
      </Button>,
    ],
  };

  return (
    <TabDetails
      position="left"
      resource={resource}
      sharedProps={{ t }}
      tabAreaActions={tabAreaActions}
      tabs={tabs}
      defaultTab={subnetNames[0]?.trim()}
    />
  );
}

interface SubnetDetailTabContentProps extends TabContentProps {
  t: (key: string) => string;
  subnetName: string;
}

function SubnetDetailTabContent(props: SubnetDetailTabContentProps) {
  const { t, subnetName } = props;

  return (
    <CRIProvider crdName="subnets.kubeovn.io" criName={subnetName}>
      {subnetItem => {
        const subnetResName =
          getJsonPathValueStr(subnetItem, '.metadata.annotations.cloudResName') || '';
        const cidrBlock = getJsonPathValueStr(subnetItem, '.spec.cidrBlock') || '-';
        const gateway = getJsonPathValueStr(subnetItem, '.spec.gateway') || '-';
        const v4usingIPs = getJsonPathValueStr(subnetItem, '.status.v4usingIPs') || 0;
        const v4availableIPs = getJsonPathValueStr(subnetItem, '.status.v4availableIPs') || 0;
        const totalIPs = Number(v4usingIPs) + Number(v4availableIPs);
        const ipUsageRatio = totalIPs > 0 ? (Number(v4usingIPs) / totalIPs) * 100 : 0;

        const tabs: TabItem[] = [
          {
            id: 'instances',
            label: t('Instances'),
            contentRenderer: InstanceTabContent,
            contentProps: { subnetName },
          },
          {
            id: 'vips',
            label: t('VIPs'),
            contentRenderer: VipTabContent,
            contentProps: { subnetName },
          },
        ];

        return (
          <>
            <InfoCard
              title={`${subnetItem.metadata.name} | ${subnetResName}`}
              subtitle={`${cidrBlock} | Gateway: ${gateway}`}
              statusRatio={ipUsageRatio}
              fields={[
                { label: t('Used'), value: v4usingIPs, chip: true },
                { label: t('Available'), value: v4availableIPs, chip: true, chipColor: 'success' },
                { label: t('Total'), value: totalIPs, chip: true },
              ]}
              actions={[
                <EditSubnetButton key="edit" t={t} item={subnetItem} buttonStyle="icon" />,
                <DeleteSubnetButton key="delete" t={t} item={subnetItem} buttonStyle="icon" />,
              ]}
            />
            <TabDetails
              position="top"
              resource={subnetItem}
              sharedProps={{ t }}
              tabs={tabs}
              defaultTab="instances"
            />
          </>
        );
      }}
    </CRIProvider>
  );
}

interface InstanceTabContentProps extends TabContentProps {
  t: (key: string) => string;
  subnetName: string;
}

function InstanceTabContent(props: InstanceTabContentProps) {
  const { t, subnetName } = props;
  return <InstanceDisplayComponent t={t} subnet={subnetName} />;
}

interface VipTabContentProps extends TabContentProps {
  t: (key: string) => string;
  subnetName: string;
}

function VipTabContent(props: VipTabContentProps) {
  const { t, subnetName } = props;
  return <SubnetVipDisplayComponent t={t} subnetName={subnetName} />;
}

function VpcTabAccessToInternetSection(props: TabContentProps & { t: (key: string) => string }) {
  const { resource, t } = props;

  const vpcKubeObject = resource as KubeObject;
  const vpcName = resource.metadata.name;
  const enableExternal = getJsonPathValue(vpcKubeObject, '.spec.enableExternal');
  const extraExternalSubnet = getJsonPathValueStr(vpcKubeObject, '.spec.extraExternalSubnets[0]');
  const vpcEipName = vpcName + '-' + extraExternalSubnet;

  if (!enableExternal || !extraExternalSubnet) {
    return (
      <SectionBox title={t('VPC Access to Internet Info')}>
        <Paper variant="outlined">
          <Empty>{t('No VPC Access to Internet Info')}</Empty>
        </Paper>
      </SectionBox>
    );
  }

  return (
    <CRIProvider crdName={'ovn-eips.kubeovn.io'} criName={vpcEipName}>
      {eipItem => (
        <VpcAccessToInternetContent
          t={t}
          resource={resource}
          eipItem={eipItem}
        />
      )}
    </CRIProvider>
  );
}

interface VpcAccessToInternetContentProps {
  t: (key: string) => string;
  resource: KubeObjectInterface;
  eipItem: any;
}

function VpcAccessToInternetContent(props: VpcAccessToInternetContentProps) {
  const { t, resource, eipItem } = props;

  const infoCardFields = [
    { label: t('EIP Group'), value: getJsonPathValueStr(eipItem, '.spec.externalSubnet') || '-' },
    { label: t('eipAddress'), value: getJsonPathValueStr(eipItem, '.spec.v4Ip') || '-' },
  ];

  const tabs: TabItem[] = [
    {
      id: 'dnat',
      label: t('DNAT Table'),
      contentRenderer: DNATTableDisplayComponent,
    },
    {
      id: 'snat',
      label: t('SNAT Table'),
      contentRenderer: SNATTableDisplayComponent,
    },
    {
      id: 'eips',
      label: t('EIPs'),
      contentRenderer: EipsTabContent,
    },
  ];

  return (
    <>
      <InfoCard title={eipItem.metadata.name} subtitle={t('VPC External Network')} fields={infoCardFields} />
      <TabDetails position="left" resource={resource} sharedProps={{ t }} tabs={tabs} defaultTab="dnat" />
    </>
  );
}

interface EipsTabContentProps extends TabContentProps {
  t: (key: string) => string;
}

function EipsTabContent(props: EipsTabContentProps) {
  const { t } = props;

  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Empty>{t('EIPs content will be available soon')}</Empty>
    </Paper>
  );
}

function VpcTabRouteTableSection(props: TabContentProps & { t: any }) {
  const { resource, t } = props;

  return (
    <RouteTableItems vpcItem={resource} t={t} />
  );
}

export function VpcTabDetails(props: VpcTabDetailsProps) {
  const { name } = props;
  const { t } = useTranslation('kube-ovn-plugin');

  const header: HeaderConfig = {
    title: resource => `${t('VPC Network')}: ${resource?.metadata?.name}`,
    extraInfo: vpcExtraInfo(t),
  };

  const tabs: TabItem[] = [
    {
      id: 'subnets',
      label: t('Vpc Subnets'),
      badge: resource => {
        const subnets = getJsonPathValueStr(resource as any, '.status.subnets');
        return subnets ? subnets.split(',').length : 0;
      },
      contentRenderer: VpcTabSubnetsSection,
    },
    {
      id: 'external',
      label: t('Access to Internet'),
      badge: resource => {
        const enableExternal = getJsonPathValue(resource as any, '.spec.enableExternal');
        const extraExternalSubnet = getJsonPathValueStr(resource as any, '.spec.extraExternalSubnets[0]');
        return enableExternal && extraExternalSubnet ? 1 : 0;
      },
      contentRenderer: VpcTabAccessToInternetSection,
    },
    {
      id: 'routes',
      label: t('VPC Route Table'),
      badge: resource => {
        const routeList = getJsonPathValue(resource as any, '.spec.staticRoutes');
        const routeListFlat = routeList ? routeList.flat() : [];
        return routeListFlat?.length || 0;
      },
      contentRenderer: VpcTabRouteTableSection,
    },
    {
      id: 'labels',
      label: t('Instance Labels'),
      contentRenderer: VpcTabLabelSection,
    },
    {
      id: 'backendGroups',
      label: t('Backend Groups'),
      contentRenderer: VpcTabBackendGroupSection,
    },
  ];

  return (
    <TabDetails
      resourceLoader={{
        crd: 'vpcs.kubeovn.io',
        name: name,
        namespace: '-',
      }}
      sharedProps={{ t }}
      header={header}
      tabs={tabs}
      defaultTab="subnets"
    />
  );
}

function VpcTabLabelSection(props: TabContentProps & { t: (key: string) => string }) {
  const { resource, t } = props;
  const vpcName = resource?.metadata?.name;
  const labelSelector = `cloud.res.label.vpc=${vpcName}`;

  return (
    <ConfigMapListProvider namespace={CLOUD_LABEL_NAMESPACE} labelSelector={labelSelector}>
      {configMapItems => {
        if (!configMapItems || configMapItems.length === 0) {
          return (
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Empty>{t('No instance labels found for this VPC')}</Empty>
            </Paper>
          );
        }

        if (configMapItems.length > 1) {
          return (
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Empty>{t('Error: Multiple label configmaps found for this VPC')}</Empty>
            </Paper>
          );
        }

        const configMap = configMapItems[0];
        return (
          <LabelDetailDisplayComponent
            name={configMap.metadata.name}
            namespace={CLOUD_LABEL_NAMESPACE}
          />
        );
      }}
    </ConfigMapListProvider>
  );
}

function VpcTabBackendGroupSection(props: TabContentProps & { t: (key: string) => string }) {
  const { resource, t } = props;
  const vpcName = resource?.metadata?.name;
  const labelSelector = `${BACKEND_GROUP_LABEL},${VPC_RES_LABEL_KEY}=${vpcName}`;

  return (
    <ServiceListProvider namespace="default" labelSelector={labelSelector}>
      {items => {
        if (!items || items.length === 0) {
          return (
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Empty>{t('No backend groups found for this VPC')}</Empty>
            </Paper>
          );
        }

        const tabs: TabItem[] = items.map((item: any) => ({
          id: item.metadata.name,
          label: item.metadata.annotations?.cloudResName || item.metadata.name,
          contentRenderer: BackendGroupDetailTabContent,
          contentProps: {
            backendGroupItem: item,
          },
        }));

        const tabAreaActions: TabAreaActionsConfig = {
          position: 'top',
          actions: [
            <CreateBackendGroupButton key="create" t={t} vpcName={vpcName} />,
          ],
        };

        return (
          <TabDetails
            position="left"
            resource={resource}
            sharedProps={{ t }}
            tabAreaActions={tabAreaActions}
            tabs={tabs}
            defaultTab={items[0]?.metadata.name}
          />
        );
      }}
    </ServiceListProvider>
  );
}

interface BackendGroupDetailTabContentProps extends TabContentProps {
  t: (key: string) => string;
  backendGroupItem: any;
}

function BackendGroupDetailTabContent(props: BackendGroupDetailTabContentProps) {
  const { t, backendGroupItem } = props;

  const selector = backendGroupItem?.spec?.selector || {};
  const selectorLabels = Object.entries(selector).map(([key, value]) => `${key}=${value}`);

  return (
    <>
      <InfoCard
        title={`${backendGroupItem.metadata.name} | ${backendGroupItem.metadata.annotations?.cloudResName || ''}`}
        subtitle={`ports: ${backendGroupItem?.spec?.ports?.length}`}
        statusRatio={45}
        fields={selectorLabels.map((label) => ({ label: label.split('=')[0], value: label.split('=')[1], chip: true, chipColor: 'success' }
        ))}
      />
      <BackendGroupPortsDetails name={backendGroupItem.metadata.name} resource={backendGroupItem} />
    </>
  );
}

function CreateBackendGroupButton(props: { t: (key: string) => string; vpcName: string }) {
  const { t, vpcName } = props;

  const onClickFn = useCallback(() => {
    const inputFields = backendGroupInputFields(t, vpcName);
    launchCreateResourceDialog({
      resourceName: t('Backend Group'),
      inputFields: inputFields,
      showPreview: true,
      maxWidth: 'md',
    });
  }, [t, vpcName]);

  return (
    <Button
      key="create-backend-group"
      variant="contained"
      color="primary"
      size="small"
      startIcon={<Icon icon="mdi:plus" />}
      fullWidth
      onClick={onClickFn}
    >
      {t('Create Backend Group')}
    </Button>
  );
}
