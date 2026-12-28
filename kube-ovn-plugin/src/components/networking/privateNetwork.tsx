import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { remove } from '@kinvolk/headlamp-plugin/lib/ApiProxy';
import { SectionBox } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import Empty from '@kinvolk/headlamp-plugin/lib/CommonComponents/EmptyContent';
import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import { getCluster } from '@kinvolk/headlamp-plugin/lib/Utils';
import Paper from '@mui/material/Paper';
import React, { useCallback, useMemo, useState } from 'react';
import { IGNORED_VALUE, SUBANET_VPC_LABEL_KEY, VPC_LABEL, VPC_SUBNET_LABEL } from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValue, getJsonPathValueStr } from '../../utils/jsonUtil';
import { resAge } from '../common/common';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { CustomResourceDetails, formatLocalDate } from '../common/Details';
import { createValidationRules, InputFieldConfig } from '../common/Form';
import { DetailComponentProps } from '../common/Link/Link';
import ResourceListView from '../common/ResourceListView/ResourceListView';
import { RowAction } from '../common/ResourceListView/ResourceTable';
import { CRIListProvider, DataExtractor, InstanceListProvider } from '../common/ResourceProvider';
import { KubeStatusDisplay, KubeStatusInfo, KubeStatusType } from '../common/status';
import { InstanceCols } from '../compute/cloudServers';
import { VpcTabDetails } from './vpc';

export function subnetActivityTitle(item: any, t: any) {
  return t('Vpc Subnets') + ' ' + item.metadata.name;
}

// activityID?: string | ((item: any, t: any) => string);
export function subnetActivityID(item: any) {
  return 'detail-subnet-' + item.metadata.name;
}

export function getSubnetEnvoyGWStatus(resource: any): KubeStatusInfo {
  const statusStr = resource.jsonData.metadata?.annotations?.envoyGWStatus;
  let status: KubeStatusType = 'unknown';
  const reason = statusStr || 'Unknown';

  if (statusStr === 'available') {
    status = 'success';
  } else if (statusStr === 'disabled') {
    status = 'normal-1';
  } else if (statusStr === 'unhealthy') {
    status = 'error';
  }

  return {
    status,
    reason,
  };
}

export function SubnetEnvoyGWStatusDisplay(resource: any) {
  return <KubeStatusDisplay resource={resource} getStatus={getSubnetEnvoyGWStatus} />;
}

export function subnetDisplayCols(t: any, noIDs?: string[], addClos?: []) {
  // const cols: ResourceTableColumn<KubeObject<KubeCRD>>[] = [];
  const cols = [];
  let tupleList = [
    [
      'resID',
      '.metadata.name',
      'local-link',
      SubnetDetails,
      '',
      { location: 'split-right', activityID: subnetActivityID, activityTitle: subnetActivityTitle },
    ],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    [
      'forVpc',
      '.spec.vpc',
      'local-link',
      VpcTabDetails,
      '',
      {
        location: 'split-right',
        activityID: item => 'detail-vpc-' + getJsonPathValueStr(item, '.spec.vpc'),
        activityTitle: (item, t) => t('VPC Network') + ' ' + getJsonPathValueStr(item, '.spec.vpc'),
        getComponentProps: res => ({
          name: getJsonPathValueStr(res, '.spec.vpc'),
        }),
      },
    ],
    ['subnetCidr', '.spec.cidrBlock', 'string', ''],
    ['subnetGateway', '.spec.gateway', 'string', ''],
    ['Subnet V4 Using IP Count', '.status.v4usingIPs', 'string', ''],
    ['Subnet V4 Available IP Count', '.status.v4availableIPs', 'string', ''],
    [
      'Subnet Envoy GW Status',
      '.metadata.annotations.envoyGWStatus',
      'function',
      SubnetEnvoyGWStatusDisplay,
    ],
  ];
  if (noIDs && noIDs.length > 0) {
    tupleList = tupleList.filter(item => !noIDs.includes(item[0]));
  }
  if (addClos && addClos.length > 0) {
    tupleList = tupleList.concat(addClos);
  }
  pushClos(tupleList, cols, t);
  const age = resAge(t);
  return [...cols, age];
}

export function subnetInputFields(t: any): InputFieldConfig[] {
  const validationRules = createValidationRules(t);
  const idx = VPC_SUBNET_LABEL.indexOf('=');
  const key = VPC_SUBNET_LABEL.substring(0, idx);
  const value = VPC_SUBNET_LABEL.substring(idx + 1);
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
      id: '$.spec.vpc',
      label: t('For Vpc'),
      required: true,
      defaultValue: '',
      inputType: 'select',
      resKey: 'vpcs.kubeovn.io',
      type: 'text',
      withValues: {
        ['$.metadata.labels.' + SUBANET_VPC_LABEL_KEY]: '$thisValue',
        '$.spec.provider': '{{$.spec.vpc}}-{{$.metadata.name}}.default.ovn',
      },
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
      label: t('Subnet Cidr'),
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
      label: t('Subnet Gateway'),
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
  ];
  return resFields;
}

interface SubnetDetailsProps {
  t: any;
  vpcName?: string;
  clos?: any[];
  inputFields?: InputFieldConfig[];
  titleStr?: string;
  createButtonIcon?: string;
  vpcItem?: any;
}

export function SubnetDisplayComponent(props: SubnetDetailsProps) {
  const { t, vpcName, clos, inputFields, titleStr, createButtonIcon } = props;

  const title = titleStr || 'Private Network';
  const [resRecord, setResRecord] = useState<Record<string, Record<string, string>>>({});

  const columns = useMemo(() => clos || subnetDisplayCols(t), [t, clos]);

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: inputFields || subnetInputFields(t),
      resRecord: resRecord,
      showPreview: true,
    });
  }, [t, title, resRecord, inputFields]);

  // 批量删除 Subnet 时的验证函数
  const deleteMultipleButtonProps = useMemo(() => {
    return {
      validateFunction: ({ items }: { items: KubeObject[] }) => {
        const validItems: KubeObject[] = [];
        const invalidItems: Array<{ item: KubeObject; reason: string }> = [];

        items.forEach(item => {
          const reason = validateSubnetDeletion(item, t);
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

  let subnetLabelSelector = VPC_SUBNET_LABEL;
  if (vpcName) {
    subnetLabelSelector = `${VPC_SUBNET_LABEL},${SUBANET_VPC_LABEL_KEY}=${vpcName}`;
  }

  /*
  envoyproxies.gateway.envoyproxy.io
  gatewayclasses.gateway.networking.k8s.io
  gateways.gateway.networking.k8s.io
  network-attachment-definitions.k8s.cni.cncf.io
  */
  const mainComponent = useMemo(
    () => (
      <CRIListProvider crdName={'envoyproxies.gateway.envoyproxy.io'}>
        {eproxyItems => (
          <CRIListProvider crdName={'gatewayclasses.gateway.networking.k8s.io'}>
            {gcItems => (
              <CRIListProvider crdName={'network-attachment-definitions.k8s.cni.cncf.io'}>
                {netDefItems => {
                  const eproxyNames =
                    eproxyItems && eproxyItems.length > 0
                      ? eproxyItems.map(item => item.metadata.name)
                      : [];
                  const gcNames =
                    gcItems && gcItems.length > 0 ? gcItems.map(item => item.metadata.name) : [];
                  const netDefNames =
                    netDefItems && netDefItems.length > 0
                      ? netDefItems.map(item => item.metadata.name)
                      : [];
                  return (
                    <CRIListProvider
                      crdName={'subnets.kubeovn.io'}
                      labelSelector={subnetLabelSelector}
                    >
                      {(items, CRClass) => {
                        items.forEach(item => {
                          const vpcSubnet =
                            getJsonPathValueStr(item, '.spec.vpc') + '-' + item.metadata.name;

                          const hasGateway = gcNames.includes(vpcSubnet);
                          const hasProxy = eproxyNames.includes(vpcSubnet);
                          const hasNetDef = netDefNames.includes(vpcSubnet);

                          // 如果 checkList 全是 true，status 为 available
                          // 如果全为 false，status 为 disabled
                          // 如果有 true 有 false，status 为不正常
                          let status = 'disabled';
                          if (hasGateway && hasProxy && hasNetDef) {
                            status = 'available';
                          } else if (!hasGateway && !hasProxy && !hasNetDef) {
                            status = 'disabled';
                          } else {
                            status = 'unhealthy';
                          }

                          console.log(
                            'subnet envoy gw test : ',
                            gcNames,
                            eproxyNames,
                            netDefNames,
                            vpcSubnet,
                            status
                          );

                          if (item.metadata.annotations) {
                            item.metadata.annotations.envoyGWStatus = status;
                          }
                        });
                        return (
                          <ResourceListView
                            title={t(title)}
                            headerProps={{
                              noNamespaceFilter: true,
                              titleSideActions: [
                                <CreateResourceButton
                                  resourceClass={CRClass}
                                  resourceName={t(title)}
                                  onClickFn={onClickFn}
                                  icon={createButtonIcon}
                                />,
                              ],
                            }}
                            data={items}
                            deleteMultipleButtonProps={deleteMultipleButtonProps}
                            columns={columns}
                            id="cloud-vpc-subnets"
                            actions={subnetActions(t)}
                            noRowDefaultActions
                          />
                        );
                      }}
                    </CRIListProvider>
                  );
                }}
              </CRIListProvider>
            )}
          </CRIListProvider>
        )}
      </CRIListProvider>
    ),
    [t, title, resRecord, inputFields, vpcName, columns, deleteMultipleButtonProps]
  );

  return vpcName ? (
    mainComponent
  ) : (
    <CRIListProvider crdName={'vpcs.kubeovn.io'} labelSelector={VPC_LABEL}>
      {vpcItems => (
        <DataExtractor
          items={vpcItems || []}
          setResRecord={setResRecord}
          recordKey={'vpcs.kubeovn.io'}
          getKeyValue={item => [
            item.metadata.name,
            getJsonPathValueStr(item, '.metadata.annotations.cloudResName') +
            ' / ' +
            getJsonPathValueStr(item, '.metadata.annotations.cloudVpcNetworkCidrs'),
          ]}
        >
          {mainComponent}
        </DataExtractor>
      )}
    </CRIListProvider>
  );
}

export function VpcSubnetSection(props: SubnetDetailsProps) {
  const { t, vpcItem } = props;
  const vpcName = vpcItem.metadata.name;
  const columns = useMemo(() => {
    return subnetDisplayCols(t, ['resDesc', 'forVpc']);
  }, [t]);

  /*
  defaultValue:
        vpcName +
        ' / ' +
        getJsonPathValueStr(vpcItem, '.metadata.annotations.cloudResName') +
        ' / ' +
        getJsonPathValueStr(vpcItem, '.metadata.annotations.cloudVpcNetworkCidrs'),
  */
  const vpcFields = [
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
    {
      id: '$.spec.vpc.' + IGNORED_VALUE,
      label: t('For Vpc'),
      required: true,
      defaultValue:
        vpcName +
        ' ( ' +
        getJsonPathValueStr(vpcItem, '.metadata.annotations.cloudResName') +
        '  |  ' +
        getJsonPathValueStr(vpcItem, '.metadata.annotations.cloudVpcNetworkCidrs') +
        ' )',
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
  ];

  const allInputFields = JSON.parse(JSON.stringify(subnetInputFields(t)));
  // 过滤掉 id: '$.spec.vpc'的
  const filteredInputFields = allInputFields.filter(item => item.id !== '$.spec.vpc');

  const inputFields = [
    ...filteredInputFields.slice(0, 3),
    ...vpcFields,
    ...filteredInputFields.slice(3),
  ];

  return (
    <SubnetDisplayComponent
      t={t}
      vpcName={vpcName}
      clos={columns}
      inputFields={inputFields}
      titleStr={'Vpc Subnets'}
    // createButtonIcon={createButtonIcon}
    />
  );
}

// 验证 Subnet 是否可以删除的通用函数
function validateSubnetDeletion(item: KubeObject, t: any): string {
  const v4usingIPs = getJsonPathValue(item, '.status.v4usingIPs');
  if (Array.isArray(v4usingIPs) && v4usingIPs[0] !== 0) {
    return t('Subnet is in use. Cannot delete when v4usingIPs is not 0.');
  }
  return '';
}

export interface SubnetButtonProps {
  t?: any;
  item?: KubeObject;
  afterConfirm?: () => void;
  buttonStyle?: ButtonStyle;
}

export function EditSubnetButton(props: SubnetButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = 'Edit Subnet';

  const EditSubnetPath = (externalItem, clusterName) => {
    console.log('EditSubnetButton :', externalItem);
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
    console.log('EditSubnetPath patchData :', patchData);
    return item.patch(patchData);
  };

  const getMessageFn = () => {
    return {
      title: (data, data_t) =>
        'Subnet ' +
        item.metadata.name +
        ' ' +
        t('Edit: {{ itemName }}', { itemName: t('Properties') }),
      titleIcon: (data, data_t) => 'mdi:pencil',
      startMessage: (data, data_t) =>
        t('Editing Subnet {{subnetName}} properties...', { subnetName: item.metadata.name }),
      cancelledMessage: (data, data_t) =>
        t('Cancelled editing Subnet {{subnetName}}.', { subnetName: item.metadata.name }),
      successMessage: (data, data_t) =>
        t('Subnet {{subnetName}} edited successfully.', { subnetName: item.metadata.name }),
      errorMessage: (data, data_t) =>
        t('Failed to edit Subnet {{subnetName}}.', { subnetName: item.metadata.name }),
      failedMessage: (data, data_t) =>
        t('Failed to edit Subnet {{subnetName}}.', { subnetName: item.metadata.name }),
      failedMessages: (data, data_t) =>
        t('Failed to edit Subnet {{subnetName}}.', { subnetName: item.metadata.name }),
    };
  };

  const editInputFields: InputFieldConfig[] = [
    {
      id: '$.metadata.annotations.cloudResName',
      label: t('Res Name'),
      required: true,
      defaultValue: item?.metadata?.annotations?.cloudResName,
      multiline: true,
      validation: value => {
        const valueString = value as string;
        if (valueString.length < 3) {
          return { isValid: false, message: '至少3个字符' };
        }
        if (valueString.length > 20) {
          return { isValid: false, message: '最多20个字符' };
        }
        return { isValid: true };
      },
      helperText: '3-20个字符',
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
        const maxLength = 500;
        if ((value as string).length > maxLength) {
          return { isValid: false, message: `最多${maxLength}个字符` };
        }
        return { isValid: true };
      },
    },
  ];

  const onClickFn = useCallback(
    () =>
      launchCreateResourceDialog({
        resourceName: t(title),
        inputFields: editInputFields,
        showPreview: false,
        maxWidth: { width: 'sm', height: '50vh' },
        afterConfirm: afterConfirm,
        applyFn: EditSubnetPath,
        getMessageFn: getMessageFn,
      }),
    [EditSubnetPath, getMessageFn, t, item]
  );

  return (
    <ActionButton
      color="primary"
      description={t(title) || '编辑Subnet'}
      icon={'mdi:pencil-outline'}
      onClick={onClickFn}
      buttonStyle={buttonStyle}
      edge="end"
    />
  );
}

export function DeleteSubnetButton(props: SubnetButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = 'Delete Subnet';

  const subnetDeletePath = (item, clusterName) => {
    return item.delete();
  };

  const getMessageFn = () => {
    return {
      title: (data, data_t) => 'Subnet ' + item.metadata.name + ' ' + t('Delete Subnet'),
      titleIcon: (data, data_t) => 'mdi:delete-variant',
      startMessage: (data, data_t) =>
        t('Deleting Subnet {{subnetName}}.', { subnetName: item.metadata.name }),
      cancelledMessage: (data, data_t) =>
        t('Cancelled deleting Subnet {{subnetName}}.', { subnetName: item.metadata.name }),
      successMessage: (data, data_t) =>
        t('Subnet {{subnetName}} deleted successfully.', { subnetName: item.metadata.name }),
      errorMessage: (data, data_t) =>
        t('Failed to delete Subnet {{subnetName}}.', { subnetName: item.metadata.name }),
      failedMessage: (data, data_t) =>
        t('Failed to delete Subnet {{subnetName}}.', { subnetName: item.metadata.name }),
      failedMessages: (data, data_t) =>
        t('Failed to delete Subnet {{subnetName}}.', { subnetName: item.metadata.name }),
    };
  };

  const validateFunction = useMemo(() => {
    return () => {
      return validateSubnetDeletion(item, t);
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
        applyFn: subnetDeletePath,
        getMessageFn: getMessageFn,
        validateFunction: validateFunction,
      }),
    [subnetDeletePath, getMessageFn, validateFunction, t, item]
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

export const subnetActions = (t: any): RowAction[] => [
  {
    id: 'Edit Subnet',
    action: ({ item, closeMenu }) => (
      <EditSubnetButton
        t={t}
        item={item}
        buttonStyle="menu"
        afterConfirm={closeMenu}
        key="edit subnet"
      />
    ),
  },
  {
    id: 'Init LB Access',
    action: ({ item, closeMenu }) => (
      <InitLbAccessButton
        t={t}
        item={item}
        buttonStyle="menu"
        afterConfirm={closeMenu}
        key="init lb access"
      />
    ),
  },
  {
    id: 'Delete LB Access',
    action: ({ item, closeMenu }) => (
      <DeleteLbAccessButton
        t={t}
        item={item}
        buttonStyle="menu"
        afterConfirm={closeMenu}
        key="delete lb access"
      />
    ),
  },
  {
    id: 'Delete Subnet',
    action: ({ item, closeMenu }) => (
      <DeleteSubnetButton
        t={t}
        item={item}
        buttonStyle="menu"
        afterConfirm={closeMenu}
        key="delete subnet"
      />
    ),
  },
];

const SubnetExtraInfo = t => {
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
      name: t('VPC Network'),
      value: getJsonPathValueStr(resource, '.spec.vpc'),
    },
    {
      name: t('Subnet Network CIDR'),
      value: getJsonPathValueStr(resource, '.spec.cidrBlock'),
    },
    {
      name: t('Subnet Gateway'),
      value: getJsonPathValueStr(resource, '.spec.gateway'),
    },
    // v4availableIPs
    {
      name: t('Subnet V4 Available IP Count'),
      value: getJsonPathValueStr(resource, '.status.v4availableIPs'),
    },
    {
      name: t('Subnet V4 Using IP Count'),
      value: getJsonPathValueStr(resource, '.status.v4usingIPs'),
    },
    {
      name: t('Res Description'),
      value: resource.metadata.annotations.cloudResDesc,
    },
  ];
};

export function SubnetDetails(props: DetailComponentProps) {
  const { name } = props;
  const { t } = useTranslation('kube-ovn-plugin');
  return (
    <CustomResourceDetails
      crd={'subnets.kubeovn.io'}
      crName={name}
      namespace={'-'}
      extraInfo={SubnetExtraInfo(t)}
      extraSections={SubnetExtraSections}
    />
  );
}

const SubnetExtraSections = (item: KubeObjectInterface | null) =>
  item
    ? [
      {
        id: 'subnet-instance-section',
        section: <SubnetInstanceSection resource={item} />,
      },
      // {
      //   id: 'vpc-access-to-internet-section',
      //   section: <VpcAccessToInternetSection resource={item} />,
      // },
    ]
    : [];

function SubnetInstanceSection(props: { resource: KubeObjectInterface | null }) {
  const { resource } = props;
  const { t, ready: tReady } = useTranslation('kube-ovn-plugin');
  // const [translationsReady, setTranslationsReady] = useState(false);
  const resObj = resource as KubeObject;
  const subnetName = resource.metadata.name;
  const netV4AvailableIPs = Number(getJsonPathValue(resObj, '.status.v4availableIPs'));

  // useEffect(() => {
  //   if (tReady) {
  //     setTranslationsReady(true);
  //   }
  // }, [t, tReady]);

  const clos = useMemo(() => {
    return InstanceCols(t, ['resDesc', 'instanceSubnet']);
  }, [t, tReady]);

  if (!tReady) {
    return <Loader title={'Loading custom resource definition'} />;
  }

  return (
    <SectionBox title={t('Subnet Instances')}>
      {netV4AvailableIPs === 0 ? (
        <Paper variant="outlined">
          <Empty>{t('No instance found')}</Empty>
        </Paper>
      ) : (
        <InstanceListProvider subnetName={subnetName}>
          {items => (
            <ResourceListView
              title={null}
              headerProps={{
                noNamespaceFilter: true,
              }}
              data={items}
              columns={clos}
              id="cloud-instances"
            // enableRowActions={false}
            // enableRowSelection={false}
            />
          )}
        </InstanceListProvider>
      )}
    </SectionBox>
  );
}

// ============================================================================
// 配置LB入口和删除LB入口按钮
// ============================================================================

export function InitLbAccessButton(props: SubnetButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = t('配置LB入口');
  const subnetName = item.metadata.name;
  const vpcName = getJsonPathValueStr(item, '.spec.vpc');
  const resourcePrefix = `${vpcName}-${subnetName}`;
  const subnetGateway = getJsonPathValueStr(item, '.spec.gateway');

  const resources = [
    {
      apiVersion: 'k8s.cni.cncf.io/v1',
      kind: 'NetworkAttachmentDefinition',
      metadata: {
        name: `${resourcePrefix}`,
        namespace: 'default',
      },
      spec: {
        config: JSON.stringify({
          cniVersion: '0.3.0',
          type: 'kube-ovn',
          server_socket: '/run/openvswitch/kube-ovn-daemon.sock',
          provider: `${resourcePrefix}.default.ovn`,
        }),
      },
    },
    {
      apiVersion: 'gateway.envoyproxy.io/v1alpha1',
      kind: 'EnvoyProxy',
      metadata: {
        name: `${resourcePrefix}`,
        namespace: 'default',
      },
      spec: {
        provider: {
          type: 'Kubernetes',
          kubernetes: {
            envoyDeployment: {
              pod: {
                annotations: {
                  'k8s.v1.cni.cncf.io/networks': `default/${resourcePrefix}`,
                  [`${resourcePrefix}.default.ovn.kubernetes.io/routes`]: JSON.stringify([
                    {
                      dst: '192.100.0.0/16',
                      gw: subnetGateway,
                    },
                  ]),
                },
              },
              patch: {
                type: 'StrategicMerge',
                value: {
                  spec: {
                    template: {
                      spec: {
                        containers: [
                          {
                            name: 'netshoot',
                            image: 'nicolaka/netshoot:v0.15',
                            securityContext: {
                              privileged: true,
                            },
                            command: ['sleep', 'infinity'],
                            lifecycle: {
                              preStop: {
                                exec: {
                                  command: ['/bin/sh', '-c', 'kill -9 1'],
                                },
                              },
                            },
                          },
                        ],
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    {
      apiVersion: 'gateway.networking.k8s.io/v1',
      kind: 'GatewayClass',
      metadata: {
        name: `${resourcePrefix}`,
      },
      spec: {
        controllerName: 'gateway.envoyproxy.io/gatewayclass-controller',
        parametersRef: {
          group: 'gateway.envoyproxy.io',
          kind: 'EnvoyProxy',
          name: `${resourcePrefix}`,
          namespace: 'default',
        },
      },
    },
  ];

  const getMessageFn = () => {
    return {
      title: (_data, _data_t) => t('Initialize LB Access Point'),
      titleIcon: (_data, _data_t) => 'mdi:rocket-launch',
      startMessage: (_data, _data_t) =>
        t('Initializing LB access point for subnet {{subnetName}}...', { subnetName }),
      cancelledMessage: (_data, _data_t) =>
        t('Cancelled initializing LB access point for subnet {{subnetName}}.', { subnetName }),
      successMessage: (_data, _data_t) =>
        t('LB access point initialized successfully for subnet {{subnetName}}.', { subnetName }),
      errorMessage: (_data, _data_t) =>
        t('Failed to initialize LB access point for subnet {{subnetName}}.', { subnetName }),
      failedMessage: (_data, _data_t) =>
        t('Failed to initialize LB access point for subnet {{subnetName}}.', { subnetName }),
      failedMessages: (_data, _data_t) =>
        t('Failed to initialize LB access point for subnet {{subnetName}}.', { subnetName }),
    };
  };

  const onClickFn = useCallback(
    () =>
      launchCreateResourceDialog({
        resourceName: t(title),
        inputFields: [],
        showPreview: true,
        maxWidth: { width: 'sm', height: '60vh' },
        afterConfirm: afterConfirm,
        applyItems: resources,
        getMessageFn: getMessageFn,
      }),
    [getMessageFn, t, item]
  );

  return (
    <ActionButton
      color="primary"
      description={t(title)}
      icon={'mdi:rocket-launch-outline'}
      onClick={onClickFn}
      buttonStyle={buttonStyle}
      edge="end"
    />
  );
}

export function DeleteLbAccessButton(props: SubnetButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = t('删除LB入口');
  const subnetName = item.metadata.name;
  const vpcName = getJsonPathValueStr(item, '.spec.vpc');
  const resourcePrefix = `${vpcName}-${subnetName}`;

  const resources = ['envoyproxies', 'network-attachment-definitions', 'gatewayclasses'];
  const delFn = (item, _clusterName) => {
    const clusterName = getCluster();
    if (item === 'envoyproxies') {
      return remove(
        '/apis/gateway.envoyproxy.io/v1alpha1/namespaces/default/envoyproxies/' + resourcePrefix,
        { cluster: clusterName }
      );
    } else if (item === 'network-attachment-definitions') {
      return remove(
        '/apis/k8s.cni.cncf.io/v1/namespaces/default/network-attachment-definitions/' +
        resourcePrefix,
        { cluster: clusterName }
      );
    } else if (item === 'gatewayclasses') {
      return remove('/apis/gateway.networking.k8s.io/v1/gatewayclasses/' + resourcePrefix, {
        cluster: clusterName,
      });
    }
  };

  const getMessageFn = () => {
    return {
      title: (_data, _data_t) => t('Delete LB Access Point'),
      titleIcon: (_data, _data_t) => 'mdi:delete-variant',
      startMessage: (_data, _data_t) =>
        t('Deleting LB access point for subnet {{subnetName}}...', { subnetName }),
      cancelledMessage: (_data, _data_t) =>
        t('Cancelled deleting LB access point for subnet {{subnetName}}.', { subnetName }),
      successMessage: (_data, _data_t) =>
        t('LB access point deleted successfully for subnet {{subnetName}}.', { subnetName }),
      errorMessage: (_data, _data_t) =>
        t('Failed to delete LB access point for subnet {{subnetName}}.', { subnetName }),
      failedMessage: (_data, _data_t) =>
        t('Failed to delete LB access point for subnet {{subnetName}}.', { subnetName }),
      failedMessages: (_data, _data_t) =>
        t('Failed to delete LB access point for subnet {{subnetName}}.', { subnetName }),
    };
  };

  const onClickFn = useCallback(
    () =>
      launchCreateResourceDialog({
        resourceName: t(title),
        inputFields: [],
        showPreview: false,
        maxWidth: { width: 'xs', height: '30vh' },
        afterConfirm: afterConfirm,
        applyFn: delFn,
        getMessageFn: getMessageFn,
        applyItems: resources,
      }),
    [getMessageFn, t, item]
  );

  return (
    <ActionButton
      color="error"
      description={t(title)}
      icon={'mdi:delete-variant'}
      onClick={onClickFn}
      buttonStyle={buttonStyle}
      edge="end"
    />
  );
}
