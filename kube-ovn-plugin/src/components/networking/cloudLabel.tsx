import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton, {
  ButtonStyle,
} from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { ResourceClasses } from '@kinvolk/headlamp-plugin/lib/k8s';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import Grid from '@mui/material/Grid';
import React, { useMemo } from 'react';
import { CLOUD_LABEL_KEY, CLOUD_LABEL_NAMESPACE, SKIP_CONFIGMAP, VPC_LABEL } from '../../constants';
import { pushClos } from '../../utils/displayClos';
import { getJsonPathValueStr } from '../../utils/jsonUtil';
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
import { RowAction } from '../common/ResourceListView/ResourceTable';
import {
  ConfigMapListProvider,
  ConfigMapProvider,
  CRIListProvider,
  DataExtractor,
} from '../common/ResourceProvider';
import { KubeStatusDisplay, KubeStatusInfo, KubeStatusType } from '../common/status';
import { VpcTabDetails } from '../networking/vpc';

export function labelActivityTitle(item: any, t: any) {
  return t('Instance Label') + ' ' + item.metadata.name;
}

export function labelActivityID(item: any) {
  return 'detail-label-' + item.metadata.name;
}

export function LabelCols(t: any) {
  const colList = [
    [
      'resID',
      '.metadata.name',
      'local-link',
      LabelDetailDisplayComponent,
      'label-',
      {
        location: 'split-right',
        activityTitle: labelActivityTitle,
        activityID: labelActivityID,
        getComponentProps: res => ({
          name: res.metadata.name,
          namespace: res.metadata.namespace,
        }),
      },
    ],
    // ['resID', '.metadata.name', 'string', 'ConfigMap'],
    ['resName', '.metadata.annotations.cloudResName', 'string', ''],
    ['resDesc', '.metadata.annotations.cloudResDesc', 'string', ''],
    [
      'forVpc',
      '.metadata.labels.[' + CLOUD_LABEL_KEY + ']',
      'local-link',
      VpcTabDetails,
      '',
      {
        location: 'split-right',
        activityID: item => 'detail-vpc-' + getJsonPathValueStr(item, '.spec.vpc'),
        activityTitle: (item, t) => t('VPC Network') + ' ' + getJsonPathValueStr(item, '.spec.vpc'),
        getComponentProps: res => ({
          name: getJsonPathValueStr(res, '.metadata.labels.[' + CLOUD_LABEL_KEY + ']'),
        }),
      },
    ],
  ];
  const clos: any[] = [];
  pushClos(colList, clos, t);
  return [...clos, resAge(t)];
}

export function LabelInputFields(t: any): InputFieldConfig[] {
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

  const validationRules = createValidationRules(t);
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
      defaultValue: CLOUD_LABEL_NAMESPACE,
      disabled: true,
      hidden: true,
    },
    {
      id: '$.metadata.name',
      label: t('Res ID'),
      required: true,
      multiline: true,
      disabled: true,
      defaultValuePrefix: 'label-',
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
      id: '$.metadata.labels.[' + CLOUD_LABEL_KEY + ']',
      label: t('VPC Network'),
      required: true,
      defaultValue: '',
      inputType: 'selectFetch',
      FetchDataProvider: VPCDataProvider,
      resKey: 'vpcs',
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
  ];
  return resFields;
}

// 状态常量
export const LABEL_STATUS_NEW = 'new';
export const LABEL_STATUS_AVAILABLE = 'available';
export const LABEL_STATUS_DELETED = 'deleted';

// label json 模板
const labelJsonTemplate = {
  apiVersion: 'v1',
  kind: 'ConfigMapLabel',
  metadata: {
    name: '',
    uuid: '',
    namespace: '',
  },
  spec: {
    key: '',
    value: '',
    status: LABEL_STATUS_AVAILABLE,
  },
};

// 定义 label kube obj
export interface CloudLabelInterface extends KubeObjectInterface {
  spec: {
    key: string;
    value: string;
    status: string;
  };
}

export class CloudLabel extends KubeObject<CloudLabelInterface> {
  static readonly isNamespaced = true;
  static readonly isScalable = false;
  static readonly apiName = 'configmaplabels';
  changeDataFn = null;

  // eslint-disable-next-line no-unused-vars
  async getAuthorization(_verb: string, _reqResourseAttrs?: any) {
    return Promise.resolve({});
  }

  changeSatatus(status: string) {
    this.jsonData.spec.status = status;
  }

  isEqual(a: CloudLabel) {
    return (
      a.jsonData.spec.key === this.jsonData.spec.key &&
      a.jsonData.spec.value === this.jsonData.spec.value
    );
  }

  // eslint-disable-next-line no-unused-vars
  delete(_force?: boolean): Promise<any> {
    this.changeSatatus(LABEL_STATUS_DELETED);
    if (this.changeDataFn) {
      console.log('CloudLabel changeDataFn 001');
      this.changeDataFn(prevData => prevData.map(item => (this.isEqual(item) ? this : item)));
      console.log('CloudLabel changeDataFn 002');
    }
    console.log('CloudLabel delete :', this.jsonData.spec);
    return Promise.resolve({});
  }
}

export function getLabelList(
  configMapItem,
  labelList,
  changeDataFn,
  startIndex = 0,
  labelStatus = LABEL_STATUS_AVAILABLE
) {
  const labelObjList: CloudLabel[] = [];

  if (!labelList || labelList.length < 1) {
    return labelObjList;
  }

  console.log('getLabels labelList.length: ', labelList.length);
  labelList.forEach((labelItem, index) => {
    console.log('getLabels labelItem: ', index + startIndex, labelItem);
    const labelObj = JSON.parse(JSON.stringify(labelJsonTemplate));
    labelObj.metadata.name = configMapItem.metadata.name + '-' + (index + startIndex);
    labelObj.metadata.uuid =
      configMapItem.metadata.name + '-' + 'uuid' + '-' + (index + startIndex);
    labelObj.metadata.namespace = configMapItem.metadata.namespace;

    labelObj.spec.key = labelItem.key || '';
    labelObj.spec.value = labelItem.value || '';
    labelObj.spec.status = labelStatus;

    const labelKubeObject = new CloudLabel(labelObj);
    labelKubeObject.changeDataFn = changeDataFn;
    labelObjList.push(labelKubeObject);
  });

  return labelObjList;
}

// 从configMap获取labels
export function getLabels(configMapItem, changeDataFn) {
  const labelObjList: CloudLabel[] = [];
  if (!configMapItem || !configMapItem.data || !configMapItem.data.labels) {
    return labelObjList;
  }

  try {
    // 解析 JSON 数组格式的 labels
    const labelsJson = JSON.parse(configMapItem.data.labels);
    const labelList = labelsJson.map((labelStr: string) => {
      const separatorIndex = labelStr.indexOf('=');
      if (separatorIndex === -1) {
        // 如果没有分隔符，作为旧数据兼容处理
        return {
          key: labelStr,
          value: '',
        };
      }
      // 拆分 key 和 value
      return {
        key: labelStr.substring(0, separatorIndex),
        value: labelStr.substring(separatorIndex + 1),
      };
    });

    return getLabelList(configMapItem, labelList, changeDataFn, 0);
  } catch (error) {
    console.error('Failed to parse labels from configMap:', error);
    return labelObjList;
  }
}

// 新加label
export function newLabels(configMapItem, labelList, changeDataFn, startIndex) {
  const labelObjList = getLabelList(
    configMapItem,
    labelList,
    changeDataFn,
    startIndex,
    LABEL_STATUS_NEW
  );
  if (changeDataFn) {
    console.log('newLabels: ', labelObjList);
    changeDataFn(prevData => [...prevData, ...labelObjList]);
  }
}

// 删除 label
export function deleteLabel(labelItem) {
  labelItem.changeSatatus(LABEL_STATUS_DELETED);
  if (labelItem.changeDataFn) {
    console.log('CloudLabel changeDataFn 001');
    labelItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(labelItem) ? labelItem : item))
    );
    console.log('CloudLabel changeDataFn 002');
  }
}

// 批量删除标签
export function deleteLabels(labelItems) {
  if (!labelItems || labelItems.length === 0) {
    return;
  }

  // 改变所有标签项的状态为已删除
  labelItems.forEach(labelItem => {
    labelItem.changeSatatus(LABEL_STATUS_DELETED);
  });

  // 一次性更新数据
  const firstItem = labelItems[0];
  if (firstItem && firstItem.changeDataFn) {
    console.log('CloudLabel batch delete changeDataFn 001');
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        // 在要删除的列表中找到与当前项相等的项
        const matchItem = labelItems.find(deleteItem => deleteItem.isEqual(item));
        // 如果找到了（需要删除），返回已标记为删除状态的 matchItem
        // 如果没找到，保持原样返回 item
        return matchItem ? matchItem : item;
      })
    );
    console.log('CloudLabel batch delete changeDataFn 002');
  }
}

// 更新 configMap labels
export function configMapLabelsPath(configMapItem, labelItems) {
  console.log('configMapLabelsPath configMapItem: ', configMapItem, labelItems);

  // 使用 Set 自动去重
  const labelsSet = new Set<string>();
  labelItems.forEach(labelItem => {
    if (labelItem.jsonData.spec.status !== LABEL_STATUS_DELETED) {
      const combinedKey = labelItem.jsonData.spec.key + '=' + labelItem.jsonData.spec.value;
      labelsSet.add(combinedKey);
    }
  });

  // 转换为数组并排序
  const labelsArray = Array.from(labelsSet).sort();

  const data = { labels: JSON.stringify(labelsArray) };
  console.log('configMapLabelsPath data: ', data);

  const patchData = { data: data };
  return configMapItem.patch(patchData);
}

// label 状态渲染
export function getLabelStatus(resource: any): KubeStatusInfo {
  const statusStr = resource.jsonData.spec.status;
  console.log('CloudLabelStatusDisplay statusStr :', statusStr);
  let status: KubeStatusType = 'unknown';
  const reason = statusStr || 'Unknown';
  if (statusStr === LABEL_STATUS_NEW) {
    status = 'success';
  } else if (statusStr === LABEL_STATUS_AVAILABLE) {
    status = 'normal';
  } else if (statusStr === LABEL_STATUS_DELETED) {
    status = 'error';
  }
  return {
    status,
    reason,
  };
}

export function LabelStatusDisplay(resource) {
  return <KubeStatusDisplay resource={resource} getStatus={getLabelStatus} />;
}

export function LabelDetailDisplayComponent(props: DetailComponentProps) {
  const { name, namespace } = props;
  const realName = name;
  const { t } = useTranslation('kube-ovn-plugin');

  // 批量删除 labels
  const deleteMultipleButtonProps = useMemo(() => {
    return {
      batchDeleteFn: deleteLabels,
    };
  }, []);

  console.log('LabelDetailDisplayComponent running...', props, realName);
  return (
    <ConfigMapProvider name={name} namespace={namespace}>
      {item => {
        console.log('LabelDetailDisplayComponent item: ', item);
        return (
          <ItemsDialog
            noDialog
            item={item}
            open
            saveLabel={t('Apply')}
            title={t('Create')}
            aria-label={t('Create')}
            getTableListData={getLabels}
            onSave={configMapLabelsPath}
            newTableItems={newLabels}
            itemsColumns={labelDetailDisplayCols(t)}
            addButton={AddLabelButton}
            resName={t('Label')}
            enableRowActions
            enableRowSelection
            noRowDefaultActions
            deleteMultipleButtonProps={deleteMultipleButtonProps}
            actions={labelActions(t)}
          />
        );
      }}
    </ConfigMapProvider>
  );
}

export function labelDetailDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['labelKey', '.spec.key', 'string', ''],
    ['labelValue', '.spec.value', 'string', ''],
    ['labelStatus', '.spec.status', 'function', LabelStatusDisplay],
  ];
  pushClos(tupleList, cols, t);
  return cols;
}

const labelActions = (t: any): RowAction[] => [
  {
    id: 'Delete Label',
    action: ({ item, closeMenu }) => (
      <DeleteLabelButton t={t} item={item} buttonStyle="menu" afterConfirm={closeMenu} />
    ),
  },
];

interface ButtonProps {
  t?: any;
  item?: KubeObject;
  afterConfirm?: () => void;
  buttonStyle?: ButtonStyle;
}

export function DeleteLabelButton(props: ButtonProps) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const title = 'Delete Label';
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
          deleteLabel(item);
          if (afterConfirm) {
            afterConfirm();
          }
        }}
      />
    </>
  );
}

export function AddLabelButton(props: any) {
  const { afterConfirm, resName } = props;
  const { t } = useTranslation('kube-ovn-plugin');

  // Label Key 验证函数 (符合 K8s metadata.labels 规则)
  const isValidLabelKey = (key: string): boolean => {
    const labelKeyRegex = /^([a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*)$/;
    return labelKeyRegex.test(key) && key.length <= 253;
  };

  // Label Value 验证函数 (符合 K8s metadata.labels 规则)
  const isValidLabelValue = (value: string): boolean => {
    if (!value) return true;
    const labelValueRegex = /^([a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*)$/;
    return labelValueRegex.test(value) && value.length <= 63;
  };

  // 字段配置
  const fields: RowFieldConfig[] = [
    {
      key: 'key',
      type: 'text',
      label: t('Label Key'),
      gridXs: 5,
      placeholder: 'app',
      required: true,
      validation: (value: string) => {
        if (!value) {
          return t('Label key is required');
        }
        if (!isValidLabelKey(value)) {
          return t(
            'Invalid label key format. Must be a valid DNS label (lowercase alphanumeric, hyphens, dots)'
          );
        }
        if (value.length > 253) {
          return t('Label key must be less than 253 characters');
        }
        return null;
      },
    },
    {
      key: 'value',
      type: 'text',
      label: t('Label Value'),
      gridXs: 5,
      placeholder: 'my-app',
      required: false,
      validation: (value: string) => {
        if (!value) return null;
        if (!isValidLabelValue(value)) {
          return t(
            'Invalid label value format. Must be a valid DNS label (lowercase alphanumeric, hyphens, dots)'
          );
        }
        if (value.length > 63) {
          return t('Label value must be less than 63 characters');
        }
        return null;
      },
    },
  ];

  // 重复检测配置
  const duplicateConfig: DuplicateConfig = {
    enabled: true,
    fields: ['key', 'value'],
  };

  // 输出配置
  const outputConfig: OutputConfig = {
    transform: rows => {
      return rows.map(row => ({
        key: row.key,
        value: row.value,
      }));
    },
    excludeFields: ['id'],
  };

  // 行为配置
  const behavior: BehaviorConfig = {
    minRows: 1,
    addButtonText: t('Add Label'),
    confirmButtonText: t('Add'),
    cancelButtonText: t('Cancel'),
  };

  return (
    <MultiRowFormEditor
      fields={fields}
      duplicateConfig={duplicateConfig}
      outputConfig={outputConfig}
      behavior={behavior}
      title={t('Add Label')}
      description={<>{t('Add Label')}</>}
      buttonLabel={resName}
      buttonDescription={t('Add Label')}
      buttonIcon="mdi:plus-circle"
      dialogSize="small"
      onConfirm={data => {
        console.log('Labels to add:', data);
        if (afterConfirm) {
          afterConfirm(data);
        }
      }}
    />
  );
}

export function CloudLabelList(t: any) {
  const title = 'Instance Label';

  const onClickFn = () =>
    launchCreateResourceDialog({
      resourceName: t(title),
      inputFields: LabelInputFields(t),
      showPreview: true,
    });

  return (
    <ConfigMapListProvider namespace={CLOUD_LABEL_NAMESPACE}>
      {confMapItems => (
        <ResourceListView
          title={t(title)}
          headerProps={{
            noNamespaceFilter: true,
            titleSideActions: [
              <CreateResourceButton
                resourceClass={ResourceClasses.ConfigMap}
                resourceName={t(title)}
                onClickFn={onClickFn}
              />,
            ],
          }}
          data={
            confMapItems
              ? confMapItems.filter(item => !SKIP_CONFIGMAP.includes(item.metadata.name))
              : []
          }
          columns={LabelCols(t)}
          id="cloud-instance-label"
        />
      )}
    </ConfigMapListProvider>
  );
}
