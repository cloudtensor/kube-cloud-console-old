import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import Empty from '@kinvolk/headlamp-plugin/lib/CommonComponents/EmptyContent';
import Loader from '@kinvolk/headlamp-plugin/lib/CommonComponents/Loader';
import { ResourceClasses } from '@kinvolk/headlamp-plugin/lib/k8s';
import React, { useCallback, useState } from 'react';
import {
  CLOUD_LABEL_KEY,
  CLOUD_LABEL_NAMESPACE,
  IGNORED_VALUE,
  IMAG_NAMESPACE,
  IMAG_PROVIDER_KEY,
  INSTANCE_LABEL,
  SKIP_CONFIGMAP,
  SSH_KEY_LABEL,
  SSH_KEY_NAMESPACE,
  SSH_PROVIDER_KEY,
  SUBNET_RES_LABEL_KEY,
} from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValueStr } from '../../utils/jsonUtil';
import { resAge } from '../common/common';
import { CreateResourceButton, launchCreateResourceDialog } from '../common/CreateResourceDialog';
import { getSubnetDataProvider, getVPCDataProvider } from '../common/DataProvider';
import DeleteButton from '../common/DeleteButton';
import { formatLocalDate, KubeObjDetailsRenderer } from '../common/Details';
// import { createValidationRules, InputFieldConfig } from '../common/InputForm';
import { createValidationRules, InputFieldConfig } from '../common/Form';
import { DetailComponentProps } from '../common/Link/Link';
import ResourceListView from '../common/ResourceListView/ResourceListView';
import { RowAction } from '../common/ResourceListView/ResourceTable';
import { ConfigMapListProvider, DataExtractor } from '../common/ResourceProvider';

export function instanceActivityTitle(item: any, t: any) {
  return t('Cloud Instance') + ' ' + item.metadata.name;
}

export function instanceActivityID(item: any) {
  return 'detail-instance-' + item.metadata.name;
}

export function InstanceCols(t: any, noIDs = []) {
  const labelsFn = (item: any) => {
    console.log('InstanceCols labels : 001');

    const vpcName = getPodVpcName(item);
    if (!vpcName) return '';

    const labels = getPodLabelsWithPrefix(item, vpcName);
    if (labels.length === 0) return '';

    console.log('InstanceCols labels : ', labels);

    return (
      <>
        {labels.map(l => (
          <div
            key={`${item.metadata.name}-${item.metadata.resourceVersion}-${l.key}-${l.value}`}
            style={{ display: 'block', marginBottom: '4px' }}
          >
            <span
              style={{
                backgroundColor: '#e3f2fd',
                padding: '2px 8px',
                borderRadius: '4px',
                fontSize: '12px',
              }}
            >
              {l.key}={l.value}
            </span>
          </div>
        ))}
      </>
    );
  };

  let cloudInstanceList = [
    // ['resID', '.metadata.name', 'string', 'pod'],
    [
      'resID',
      '.metadata.name',
      'local-link',
      InstanceDetails,
      '',
      {
        location: 'split-right',
        activityTitle: instanceActivityTitle,
        activityID: instanceActivityID,
      },
    ],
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
    // ['instanceLabels', '.metadata.labels.', 'string', ''],
    ['instanceLabels', '.metadata.resourceVersion', 'function', labelsFn],
  ];
  if (noIDs) {
    cloudInstanceList = cloudInstanceList.filter(item => !noIDs.includes(item[0]));
  }
  const cols: any[] = [];
  pushClos(cloudInstanceList, cols, t);

  const age = resAge(t);
  return [...cols, age];
}

export function InstanceInputFields(t: any): InputFieldConfig[] {
  /*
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
  */

  const validationRules = createValidationRules(t);
  const resFields: InputFieldConfig[] = [
    // name
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      multiline: true,
      disabled: true,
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
        const valueString = value as string;
        if (valueString.trim().length === 0) return { isValid: true };
        const maxLength = validationRules.maxLength(500)(valueString);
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
      id: '$.metadata.annotations.[ovn.kubernetes.io/logical_switch]',
      label: t('Private Network'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: getSubnetDataProvider(),
      resKey: 'subnets',
      type: 'text',
      dependsOn: '$.spec.vpc.' + IGNORED_VALUE,
    },
    {
      id: '$.spec.containers[0].image',
      label: t('Images'),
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
      label: t('SSH Keys'),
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

function inputPostProcessor(jsonData: Record<string, any>): Record<string, any> {
  jsonData.apiVersion = 'v1';
  jsonData.kind = 'Pod';

  // 如果不存在 metadata 创建， 不存在 labels 也创建
  if (!jsonData.metadata) jsonData.metadata = {};
  jsonData.metadata.namespace = 'default';

  if (!jsonData.metadata.annotations) jsonData.metadata.annotations = {};
  jsonData.metadata.annotations['podType'] = 'cloudInstance';

  // INSTANCE_LABEL = 'cloud.res.type=cloud-instance';
  // 拆分 = 'cloud.res.type' = 'cloud-instance';
  if (!jsonData.metadata.labels) jsonData.metadata.labels = {};
  const i_label_key = INSTANCE_LABEL.split('=')[0];
  const i_label_value = INSTANCE_LABEL.split('=')[1];
  jsonData.metadata.labels[i_label_key] = i_label_value;

  /*
  '$.metadata.annotations.[ovn.kubernetes.io/logical_switch]'
  查看有没有这个值，有的话根据这个值添加其他值，没有的话删除其他值。
  其他值是'$.metadata.labels.[' + key + ']';
  */
  if (!jsonData.metadata.annotations['ovn.kubernetes.io/logical_switch']) {
    if (jsonData.metadata.labels?.[SUBNET_RES_LABEL_KEY]) {
      delete jsonData.metadata.labels[SUBNET_RES_LABEL_KEY];
    }
  } else {
    jsonData.metadata.labels[SUBNET_RES_LABEL_KEY] =
      jsonData.metadata.annotations['ovn.kubernetes.io/logical_switch'];
  }

  if (jsonData.spec?.containers && jsonData.spec.containers.length > 0) {
    jsonData.spec.containers[0].name = 'cloud-instance-container';
    if (!jsonData.spec.containers[0].securityContext)
      jsonData.spec.containers[0].securityContext = {};
    jsonData.spec.containers[0].securityContext.privileged = true;
  }
  return jsonData;
}

function ImagesProvider({ setResRecord, children }) {
  console.log('ImagesProvider setResRecord : ', setResRecord);
  return (
    <ConfigMapListProvider namespace={IMAG_NAMESPACE}>
      {confMapItems => (
        <DataExtractor
          items={confMapItems || []}
          setResRecord={setResRecord}
          recordKey={IMAG_PROVIDER_KEY}
          getKeyValue={item => {
            if (SKIP_CONFIGMAP.includes(item.metadata.name)) return null;
            return [item.data['image'], item.data['resName']];
          }}
        >
          {children}
        </DataExtractor>
      )}
    </ConfigMapListProvider>
  );
}

function SSHKeysProvider({ setResRecord, children }) {
  console.log('SSHKeysProvider setResRecord : ', setResRecord);
  return (
    <ConfigMapListProvider namespace={SSH_KEY_NAMESPACE} labelSelector={SSH_KEY_LABEL}>
      {confMapItems => (
        <DataExtractor
          items={confMapItems || []}
          setResRecord={setResRecord}
          recordKey={SSH_PROVIDER_KEY}
          getKeyValue={item => {
            if (SKIP_CONFIGMAP.includes(item.metadata.name)) return null;
            return [item.metadata.name, item.data['resName']];
          }}
        >
          {children}
        </DataExtractor>
      )}
    </ConfigMapListProvider>
  );
}

export interface InstanceDisplayComponentProps {
  t: (key: string) => string;
  subnet?: string;
}

export function InstanceDisplayComponent(props: InstanceDisplayComponentProps) {
  const { t, subnet } = props;
  console.log('InstanceDisplayComponent running...');

  const title = 'Cloud Instance';

  let labelSelectorStr = INSTANCE_LABEL;
  if (subnet && subnet !== '') {
    labelSelectorStr += `,${SUBNET_RES_LABEL_KEY}=${subnet}`;
  }
  const { items, errors } = ResourceClasses.Pod.useList({
    labelSelector: labelSelectorStr,
  });
  const [resRecord, setResRecord] = useState<Record<string, Record<string, string>>>({});
  const cols = React.useMemo(() => InstanceCols(t), [t, items]);

  const inputFields = React.useMemo(() => {
    const baseFields = InstanceInputFields(t);
    if (subnet && subnet !== '') {
      const filteredFields = baseFields.filter(
        (item: any) =>
          item.id !== '$.spec.vpc.' + IGNORED_VALUE &&
          item.id !== '$.metadata.annotations.[ovn.kubernetes.io/logical_switch]'
      );
      const subnetFields: InputFieldConfig[] = [
        {
          id: '$.metadata.annotations.[ovn.kubernetes.io/logical_switch]',
          label: t('Private Network'),
          required: true,
          defaultValue: subnet,
          type: 'text',
          disabled: true,
        },
      ];
      return [...subnetFields, ...filteredFields];
    }
    return baseFields;
  }, [t, subnet]);

  const onClickFn = React.useCallback(
    () =>
      launchCreateResourceDialog({
        resourceName: t(title),
        inputFields: inputFields,
        postProcessor: inputPostProcessor,
        resRecord: resRecord,
        showPreview: true,
      }),
    [t, resRecord, inputFields]
  );

  if (!items && !errors) {
    return <Loader title={'translation|Loading custom resource definition'} />;
  }

  if (!!errors) {
    console.log('print errors: ', errors);
    return <Empty color="error">'Error getting custom resource definition'</Empty>;
  }

  console.log('print CloudInstanceList items: ', items);

  return (
    <ImagesProvider setResRecord={setResRecord}>
      <SSHKeysProvider setResRecord={setResRecord}>
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
            titleSideActions: [
              <CreateResourceButton
                resourceClass={ResourceClasses.Pod}
                resourceName={t(title)}
                onClickFn={onClickFn}
              />,
            ],
          }}
          data={items}
          columns={cols}
          id="cloud-instances"
          actions={instanceActions(t)}
        />
      </SSHKeysProvider>
    </ImagesProvider>
  );
}

const instanceActions = (t: any): RowAction[] => [
  {
    id: 'AddLabel',
    action: ({ item, closeMenu }) => (
      <AddLabelButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
  {
    id: 'RemoveLabel',
    action: ({ item, closeMenu }) => (
      <RemoveLabelButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
  {
    id: 'DeleteInstance',
    action: ({ item, closeMenu }) => (
      <DeleteButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
  // EditInstanceButton
  {
    id: 'EditInstance',
    action: ({ item, closeMenu }) => (
      <EditInstanceButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
];

const InstanceExtraInfo = t => {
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
      name: t('Instance Subnet'),
      value: getJsonPathValueStr(
        resource,
        '.metadata.annotations.[ovn.kubernetes.io/logical_switch]'
      ),
    },
    // ovn.kubernetes.io/ip_address
    {
      name: t('Instance Subnet IP'),
      value: getJsonPathValueStr(resource, '.metadata.annotations.[ovn.kubernetes.io/ip_address]'),
    },
    {
      name: t('Instance Subnet MAC'),
      value: getJsonPathValueStr(resource, '.metadata.annotations.[ovn.kubernetes.io/mac_address]'),
    },
    // 镜像
    {
      name: t('Instance Image'),
      value: getJsonPathValueStr(resource, '.spec.containers[0].image'),
    },
    // ssh key
    {
      name: t('Instance SSH Key'),
      value: getJsonPathValueStr(resource, '.spec.volumes[0].configMap.name'),
      hide: !getJsonPathValueStr(resource, '.spec.volumes[0].configMap.name'),
    },
  ];
};

export function InstanceDetails(props: DetailComponentProps) {
  const { name, namespace } = props;
  const { t } = useTranslation('kube-ovn-plugin');
  return (
    <KubeObjDetailsRenderer
      KubeObj={ResourceClasses.Pod}
      name={name}
      namespace={namespace}
      extraInfo={InstanceExtraInfo(t)}
      // extraSections={VpcExtraSections}
    />
  );
}

// ============ Label Management Functions ============

function getPodVpcName(pod: any): string {
  return pod?.metadata?.annotations?.['ovn.kubernetes.io/logical_router'] || '';
}

function parseLabelsFromConfigMap(configMap: any, vpcName?: string): Array<[string, string]> | [] {
  if (!configMap?.data?.labels) {
    return [];
  }

  try {
    const labelsJson = JSON.parse(configMap.data.labels);
    if (!Array.isArray(labelsJson)) {
      return [];
    }

    return labelsJson
      .map((labelStr: string) => {
        const separatorIndex = labelStr.indexOf('=');
        if (separatorIndex === -1) {
          return null;
        }
        const key = labelStr.substring(0, separatorIndex);
        const value = labelStr.substring(separatorIndex + 1);
        let label = key + '=' + value;
        if (vpcName) {
          label = `cloud.label.${vpcName}.${label}`;
        }
        return [label, label];
      })
      .filter((item): item is [string, string] => item !== null);
  } catch {
    return [];
  }
}

function getPodLabelsWithPrefix(pod: any, vpcName: string): Array<{ key: string; value: string }> {
  const prefix = `cloud.label.${vpcName}.`;
  const labels = pod?.metadata?.labels || {};

  return Object.entries(labels)
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, value]) => ({
      key: key.substring(prefix.length),
      value: (value as string) || '',
    }));
}

async function patchPodLabel(
  item: any,
  vpcName: string,
  labelKey: string,
  labelValue: string | null
): Promise<void> {
  console.log(
    'patchPodLabel item vpcName labelKey labelValue: ',
    item,
    vpcName,
    labelKey,
    labelValue
  );
  // const labelName = `cloud.label.${vpcName}.${labelKey}`;
  let labelName = labelKey;
  if (!labelName.startsWith('cloud.label.vpc')) {
    labelName = `cloud.label.${vpcName}.${labelKey}`;
  }
  const patchData = {
    metadata: {
      labels: {
        [labelName]: labelValue,
      },
    },
  };

  return item.patch(patchData);
}

// ============ Label Data Provider ============

interface LabelDataProviderProps {
  dependValue?: string;
  setResRecord: (data: Record<string, any>) => void;
  children?: React.ReactNode;
}

export function LabelDataProvider({ dependValue, setResRecord, children }: LabelDataProviderProps) {
  const labelSelector = `${CLOUD_LABEL_KEY}=${dependValue}`;

  console.log('LabelDataProvider labelSelector:', dependValue, labelSelector);

  return (
    <ConfigMapListProvider namespace={CLOUD_LABEL_NAMESPACE} labelSelector={labelSelector}>
      {configMaps => {
        console.log('LabelDataProvider configMaps:', configMaps);
        return (
          <DataExtractor
            items={configMaps}
            setResRecord={setResRecord}
            recordKey={dependValue || 'labels'}
            getKeyValue={item => parseLabelsFromConfigMap(item, dependValue)}
          >
            {children}
          </DataExtractor>
        );
      }}
    </ConfigMapListProvider>
  );
}

// ============ Add Label Button ============

interface LabelButtonProps {
  t?: any;
  item?: any;
  afterConfirm?: () => void;
  buttonStyle?: ButtonStyle;
}

function AddLabelButton(props: LabelButtonProps) {
  const { t, item, afterConfirm } = props;

  const onClickFn = useCallback(() => {
    const vpcName = getPodVpcName(item);

    if (!vpcName) {
      alert(t('Pod does not have VPC annotation'));
      afterConfirm();
      return;
    }

    const inputFields: InputFieldConfig[] = [
      {
        id: '$.kind',
        label: 'kind',
        defaultValue: 'Instance Label',
        required: false,
        hidden: true,
        disabled: true,
      },
      {
        id: '$.metadata.name',
        label: 'name',
        defaultValue: 'test',
        required: false,
        hidden: true,
        disabled: true,
      },
      {
        id: '$.metadata.label',
        label: t('Select Label'),
        required: true,
        inputType: 'selectFetch',
        FetchDataProvider: (props: any) => <LabelDataProvider dependValue={vpcName} {...props} />,
        resKey: vpcName,
        type: 'text',
        getMenuItemContent: (key: string, _value: any) => {
          if (key.startsWith('cloud.label.vpc')) {
            // 按. 分割， 去除前4部分
            const labelKey = key.split('.');
            return labelKey.slice(3).join('.');
          }
          return key;
        },
      },
    ];

    launchCreateResourceDialog({
      resourceName: t('Add Label'),
      inputFields,
      showPreview: false,
      resRecord: {},
      extraJsonData: {},
      afterConfirm: afterConfirm,
      applyFn: (data: any) => {
        const labelStr = data?.metadata?.label || '';
        const equalIndex = labelStr.indexOf('=');
        if (equalIndex === -1) {
          throw new Error(t('Invalid label format'));
        }

        const labelKey = labelStr.substring(0, equalIndex);
        const labelValue = labelStr.substring(equalIndex + 1);

        console.log(
          'AddLabelButton applyFn labelKey labelValue: ',
          item,
          vpcName,
          labelKey,
          labelValue
        );

        return patchPodLabel(item, vpcName, labelKey, labelValue);
        // return { status: 'success' };
      },
      getMessageFn: () => ({
        startMessage: (item: any, t: any) => t('Adding label…'),
        successMessage: (item: any, t: any) => t('Added label.'),
        errorMessage: (item: any, t: any) => t('Error adding label.'),
      }),
    });
  }, [t, item, afterConfirm]);

  return (
    <ActionButton
      buttonStyle="menu"
      description={t('Add Label')}
      icon="mdi:tag-plus"
      onClick={onClickFn}
    />
  );
}

// ============ Remove Label Button ============

function RemoveLabelButton(props: LabelButtonProps) {
  const { t, item, afterConfirm } = props;

  const onClickFn = () => {
    const vpcName = getPodVpcName(item);

    if (!vpcName) {
      alert(t('Pod does not have VPC annotation'));
      afterConfirm();
      return;
    }

    const existingLabels = getPodLabelsWithPrefix(item, vpcName);

    if (existingLabels.length === 0) {
      alert(t('Pod has no labels to remove'));
      afterConfirm();
      return;
    }

    const labelOptions = existingLabels.map(item => `${item.key}=${item.value}`);

    const inputFields: InputFieldConfig[] = [
      {
        id: '$.kind',
        label: 'kind',
        defaultValue: 'Instance Label',
        required: false,
        hidden: true,
        disabled: true,
      },
      {
        id: '$.metadata.name',
        label: 'name',
        defaultValue: 'test',
        required: false,
        hidden: true,
        disabled: true,
      },
      {
        id: '$.metadata.label',
        label: t('Select Label to Remove'),
        required: true,
        inputType: 'select',
        resKey: 'labels',
        type: 'text',
      },
    ];

    const resRecord: Record<string, Record<string, string>> = {
      labels: labelOptions.reduce((acc, opt) => {
        acc[opt] = opt;
        return acc;
      }, {} as Record<string, string>),
    };

    launchCreateResourceDialog({
      resourceName: t('Remove Label'),
      inputFields,
      resRecord: resRecord,
      showPreview: false,
      extraJsonData: {},
      afterConfirm: afterConfirm,
      applyFn: async (data: any) => {
        const labelStr = data?.metadata?.label || '';
        const equalIndex = labelStr.indexOf('=');
        if (equalIndex === -1) {
          throw new Error(t('Invalid label format'));
        }

        const labelKey = labelStr.substring(0, equalIndex);

        await patchPodLabel(item, vpcName, labelKey, null);

        return { status: 'success' };
      },
      getMessageFn: () => ({
        startMessage: (item: any, t: any) => t('Removing label...'),
        successMessage: (item: any, t: any) => t('Removed label.'),
        errorMessage: (item: any, t: any) => t('Error removing label.'),
      }),
    });
  };

  return (
    <ActionButton
      buttonStyle="menu"
      description={t('Remove Label')}
      icon="mdi:tag-remove"
      onClick={onClickFn}
    />
  );
}

interface ButtonProps {
  t?: any;
  item?: any;
  afterConfirm?: () => void;
  buttonStyle?: ButtonStyle;
}

export function EditInstanceButton(props: ButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = 'Edit Instance';

  const EditInstancePath = (externalItem, clusterName) => {
    console.log('EditInstanceButton :', externalItem);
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
    console.log('EditInstancePath patchData :', patchData);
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
      applyFn: EditInstancePath,
      // getMessageFn: getMessageFn,
    });
  }, [t, item]);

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
