/*
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: gwl-001
spec:
  parentRefs:
  - name: gw-001            # 关联上面的网关
    sectionName: gwl-001    # gw 的 listener 名
  hostnames:
  - "*"      # 所有域名
  rules:
  - matches:
    - path:
        type: PathPrefix        # PathMatch PathPrefix Exact RegularExpression
        value: /api
      headers:                  # 可以不设置
      - name: host              # host
        value: web.example.com
    backendRefs:
    - name: main-service
      port: 80
      weight: 90                # 90% 流量
    - name: canary-service
      port: 80
      weight: 10                # 10% 流量
*/

import { Icon } from '@iconify/react';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { ConfirmDialog } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import ActionButton from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import React, { useCallback, useMemo, useState } from 'react';
import { ENVOY_ROUTE_GC_LABEL_KEY, ENVOY_ROUTE_GW_LABEL_KEY } from '../../../constants';
import { pushClos } from '../../../utils/displayClos';
import { getJsonPathValue, getJsonPathValueStr } from '../../../utils/jsonUtil';
import {
  CreateResourceButton,
  launchCreateResourceDialog,
} from '../../common/CreateResourceDialog';
import { doNothingDataProvider, getBackendGroupDataProvider } from '../../common/DataProvider';
import { InputFieldConfig } from '../../common/Form';
import { ItemsDialog } from '../../common/ItemsDialog';
import { MultiRowFormEditorV2 } from '../../common/MultiRowFormEditorV2';
import { CRIProvider } from '../../common/ResourceProvider';
import { MultiLevelItemsDialog } from '../../common/SubVirtualObject/MultiLevelItemsDialog';

// ============================================================================
//  Rule/MatchPath/BackendRef KubeObject in HTTPRoute
// ============================================================================

// 1. MatchPath 虚拟对象 - 对应 matches[i].path
const MatchPathJsonTemplate = {
  apiVersion: 'gateway.networking.k8s.io/v1',
  kind: 'MatchPath',
  metadata: {
    name: '',
  },
  spec: {
    type: 'PathPrefix',
    value: '',
    status: 'available',
  },
};

export interface MatchPathInterface extends KubeObjectInterface {
  spec: {
    type: string;
    value: string;
    status: string;
  };
}

export class MatchPath extends KubeObject<MatchPathInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'matchpaths';
  changeDataFn = null;
  ruleItem: any;

  async getAuthorization() {
    return Promise.resolve({});
  }

  isEqual(a: MatchPath) {
    return (
      a.jsonData.spec.type === this.jsonData.spec.type &&
      a.jsonData.spec.value === this.jsonData.spec.value
    );
  }
}

// 2. BackendRef 虚拟对象 - 对应 matches[i].backendRefs
const BackendRefJsonTemplate = {
  apiVersion: 'gateway.networking.k8s.io/v1',
  kind: 'BackendRef',
  metadata: {
    name: '',
  },
  spec: {
    group: '', // API Group，空字符串表示 core API（可选）
    kind: '', // 资源类型，默认 Service（可选，通常不设置）
    name: '',
    port: 80,
    weight: 100,
    status: 'available',
  },
};

export interface BackendRefInterface extends KubeObjectInterface {
  spec: {
    group: string;
    kind: string;
    name: string;
    port: number;
    weight: number;
    status: string;
  };
}

export class BackendRef extends KubeObject<BackendRefInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'backendrefs';
  changeDataFn = null;
  ruleItem: any;

  async getAuthorization() {
    return Promise.resolve({});
  }

  isEqual(a: BackendRef) {
    return (
      a.jsonData.spec.name === this.jsonData.spec.name &&
      a.jsonData.spec.port === this.jsonData.spec.port
    );
  }
}

// 3. Rule 虚拟对象 - 对应 rules[0]
const RuleJsonTemplate = {
  apiVersion: 'gateway.networking.k8s.io/v1',
  kind: 'Rule',
  metadata: {
    name: '',
  },
  spec: {
    status: 'available',
  },
};

export interface RuleInterface extends KubeObjectInterface {
  spec: {
    status: string;
    matches: [];
    backendRefs: [];
  };
}

export class Rule extends KubeObject<RuleInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'rules';
  changeDataFn = null;
  ruleItem: any;
  matcheItems: any[];
  backendRefItems: any[];

  async getAuthorization() {
    return Promise.resolve({});
  }

  isEqual(a: Rule) {
    return a.jsonData.metadata.name === this.jsonData.metadata.name;
  }
}

// 获取 rule 的 matches 列表
function getMatchList(ruleItem, matchesData, changeDataFn, startIndex = 0, status = 'available') {
  const pathObjList: MatchPath[] = [];

  if (!matchesData || matchesData.length < 1) {
    return pathObjList;
  }

  const ruleName = ruleItem.metadata.name; //getJsonPathValueStr(ruleItem, '.metadata.name');

  matchesData.forEach((pathItem, index) => {
    const pathObj = JSON.parse(JSON.stringify(MatchPathJsonTemplate));
    pathObj.metadata.name = ruleName + '-path-' + (index + startIndex);

    // 兼容两种数据格式:
    // 1. { path: { type, value } } - 从 HTTPRoute 提取的原始数据
    // 2. { type, value } - 用户新增的数据 (MultiRowFormEditorV2 传入)
    const pathType = pathItem.path?.type || pathItem.type || 'PathPrefix';
    let pathValue = pathItem.path?.value ?? pathItem.value ?? '';

    // 确保 pathValue 是字符串，否则 Kubernetes API 会报错
    if (typeof pathValue !== 'string') {
      console.warn('getMatchList: pathValue is not a string, got:', pathValue);
      pathValue = '';
    }

    pathObj.spec.type = pathType;
    pathObj.spec.value = pathValue;
    pathObj.spec.status = status;

    const pathObject = new MatchPath(pathObj);
    pathObject.ruleItem = ruleItem;
    pathObject.changeDataFn = changeDataFn;
    pathObjList.push(pathObject);
  });

  return pathObjList;
}

// 获取 match 的 backendRefs 列表
function getBackendRefList(
  ruleItem,
  backendList,
  changeDataFn,
  startIndex = 0,
  status = 'available'
) {
  const backendObjList: BackendRef[] = [];

  if (!backendList || backendList.length < 1) {
    return backendObjList;
  }

  const ruleName = ruleItem.metadata.name; // getJsonPathValueStr(ruleItem, '.metadata.name');

  backendList.forEach((backendItem, index) => {
    const backendObj = JSON.parse(JSON.stringify(BackendRefJsonTemplate));
    backendObj.metadata.name = ruleName + '-backend-' + (index + startIndex);
    backendObj.spec.group = backendItem.group || '';
    backendObj.spec.kind = backendItem.kind || 'Service';
    backendObj.spec.name = backendItem.name || '';
    backendObj.spec.port = Number(backendItem.port) || 80;
    backendObj.spec.weight = Number(backendItem.weight) || 100;
    backendObj.spec.status = status;

    const backendObject = new BackendRef(backendObj);
    backendObject.ruleItem = ruleItem;
    backendObject.changeDataFn = changeDataFn;
    backendObjList.push(backendObject);
  });

  return backendObjList;
}

export function getRule(routeItem, changeDataFn, status = 'available') {
  if (!routeItem) {
    return null;
  }
  const routeName = routeItem.metadata.name;
  let ruleData = getJsonPathValue(routeItem, '.spec.rules[0]');

  // 规则数据可能是多层嵌套数组
  if (Array.isArray(ruleData)) {
    while (Array.isArray(ruleData) && ruleData.length > 0 && Array.isArray(ruleData[0])) {
      ruleData = ruleData[0];
    }
    if (Array.isArray(ruleData) && ruleData.length > 0 && !Array.isArray(ruleData[0])) {
      ruleData = ruleData[0];
    }
  }

  if (!ruleData) return null;

  const ruleJson = JSON.parse(JSON.stringify(RuleJsonTemplate));
  ruleJson.metadata.name = routeName + '-rule-0';
  ruleJson.spec.status = status;
  const ruleObj = new Rule(ruleJson);
  ruleObj.ruleItem = routeItem;
  ruleObj.changeDataFn = changeDataFn;

  ruleObj.matcheItems = getMatchList(ruleObj, ruleData?.matches || [], changeDataFn);
  ruleObj.backendRefItems = getBackendRefList(ruleObj, ruleData?.backendRefs || [], changeDataFn);

  return ruleObj;
}

// 获取多个 Rule 列表 (用于 MultiLevelItemsDialog)
export function getRuleList(routeItem, changeDataFn, status = 'available') {
  if (!routeItem) {
    return [];
  }

  const routeName = routeItem.metadata.name;
  const rulesData = getJsonPathValue(routeItem, '.spec.rules');

  // 解包多层嵌套数组以获取实际的 rules 列表
  let actualRules = rulesData;
  if (Array.isArray(rulesData)) {
    while (Array.isArray(actualRules) && actualRules.length > 0 && Array.isArray(actualRules[0])) {
      actualRules = actualRules[0];
    }
  }

  if (!actualRules || !Array.isArray(actualRules) || actualRules.length === 0) {
    return [];
  }

  const ruleObjList: Rule[] = [];

  actualRules.forEach((ruleData, index) => {
    if (!ruleData) return;

    const ruleJson = JSON.parse(JSON.stringify(RuleJsonTemplate));
    ruleJson.metadata.name = routeName + '-rule-' + index;
    ruleJson.spec.status = status;
    const ruleObj = new Rule(ruleJson);
    ruleObj.ruleItem = routeItem;
    ruleObj.changeDataFn = changeDataFn;

    ruleObj.matcheItems = getMatchList(ruleObj, ruleData?.matches || [], changeDataFn);
    ruleObj.backendRefItems = getBackendRefList(ruleObj, ruleData?.backendRefs || [], changeDataFn);

    ruleObjList.push(ruleObj);
  });

  return ruleObjList;
}

// ============================================================================
// 创建 HTTPRoute Button
// ============================================================================

interface CreateHttpRouteButtonProps {
  t?: any;
  item?: KubeObject;
  afterConfirm?: () => void;
  buttonStyle?: any;
  disabled?: boolean;
}

export function CreateHttpRouteInputFields(item: any, t: any): InputFieldConfig[] {
  // 从 item 获取 gateway 信息
  const gatewayName = getJsonPathValueStr(item.gatewayItem, '.metadata.name');
  // spec.gatewayClassName
  const sectionName = getJsonPathValueStr(item, '.spec.name');

  // spec: gatewayClassName: vpc-2ad3215f-subnet-c4f3fc58
  let vpcName = 'no-vpc';
  const gc = getJsonPathValueStr(item.gatewayItem, '.spec.gatewayClassName');
  if (gc.startsWith('vpc-')) {
    // - 分割字符， 取前两个用-拼接
    const gcArr = gc.split('-');
    vpcName = gcArr[0] + '-' + gcArr[1];
  }

  const resFields: InputFieldConfig[] = [
    // label gwname
    {
      id: '$.metadata.labels.[' + ENVOY_ROUTE_GW_LABEL_KEY + gatewayName + ']',
      label: t('Name'),
      required: true,
      defaultValue: gatewayName,
      disabled: true,
      hidden: true,
    },
    // ENVOY_ROUTE_GC_LABEL_KEY
    {
      id: '$.metadata.labels.[' + ENVOY_ROUTE_GC_LABEL_KEY + ']',
      label: t('Name'),
      required: true,
      defaultValue: gc,
      disabled: true,
      hidden: true,
    },
    // name id
    {
      id: '$.metadata.name',
      label: t('Name'),
      required: true,
      defaultValuePrefix: 'httpr-',
      disabled: true,
      inputWidth: '40%',
      validation: value => {
        if (!value || (value as string).trim().length === 0) {
          return { isValid: false, message: t('validation.name.required') };
        }
        const nameValue = value as string;
        if (nameValue.length < 14) {
          return { isValid: false, message: t('validation.name.minLength') };
        }
        if (nameValue.length > 253) {
          return { isValid: false, message: t('validation.name.maxLength') };
        }
        if (!/^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/.test(nameValue)) {
          return {
            isValid: false,
            message: t('validation.name.invalidFormat'),
          };
        }
        return { isValid: true, message: '' };
      },
      helperText: t('validation.name.helper'),
    },
    // ref gw
    {
      id: '$.spec.parentRefs[0].name',
      label: t('Gateway Name'),
      defaultValue: gatewayName,
      disabled: true,
      hidden: true,
    },
    // ref gw lisenter
    {
      id: '$.spec.parentRefs[0].sectionName',
      label: t('Section Name'),
      defaultValue: sectionName,
      disabled: true,
      hidden: true,
    },
    // rule[0] matches
    {
      id: '$.spec.rules[0].matches[0].path.type',
      label: t('Path Match Type'),
      required: true,
      defaultValue: 'PathPrefix',
      inputType: 'select',
      resKey: 'pathTypes',
      inputWidth: '40%',
      helperText: t('validation.pathMatchType.helper'),
    },
    {
      id: '$.spec.rules[0].matches[0].path.value',
      label: t('Path Value'),
      required: true,
      defaultValue: '/',
      validation: value => {
        if (!value || (value as string).trim().length === 0) {
          return { isValid: false, message: t('validation.pathValue.required') };
        }
        const pathValue = value as string;
        if (!pathValue.startsWith('/')) {
          return { isValid: false, message: t('validation.pathValue.invalidFormat') };
        }
        return { isValid: true, message: '' };
      },
      helperText: t('validation.pathValue.helper'),
    },
    // rule[0] backendRefs
    {
      id: '$.spec.rules[0].backendRefs[0].name',
      label: t('Backend Service'),
      required: true,
      inputType: 'selectFetch',
      FetchDataProvider: getBackendGroupDataProvider(vpcName),
      resKey: 'backendGroups',
      inputWidth: '40%',
      helperText: t('validation.backendService.helper'),
    },
    {
      id: '$.spec.rules[0].backendRefs[0].port',
      label: t('Backend Port'),
      required: true,
      defaultValue: 80,
      inputType: 'selectFetch',
      type: 'number',
      FetchDataProvider: doNothingDataProvider,
      dependsOn: '$.spec.rules[0].backendRefs[0].name',
      inputWidth: '40%',
      validation: value => {
        const numValue = Number(value);
        if (isNaN(numValue)) {
          return { isValid: false, message: t('validation.port.invalidNumber') };
        }
        if (numValue < 1 || numValue > 65535) {
          return { isValid: false, message: t('validation.port.invalidRange') };
        }
        return { isValid: true, message: '' };
      },
      helperText: t('validation.port.helper'),
    },
    {
      id: '$.spec.rules[0].backendRefs[0].weight',
      label: t('Weight'),
      required: true,
      defaultValue: 100,
      type: 'number',
      inputWidth: '40%',
      validation: value => {
        const numValue = Number(value);
        if (isNaN(numValue)) {
          return { isValid: false, message: t('validation.weight.invalidNumber') };
        }
        if (numValue < 0 || numValue > 100) {
          return { isValid: false, message: t('validation.weight.invalidRange') };
        }
        return { isValid: true, message: '' };
      },
      helperText: t('validation.weight.helper'),
    },
  ];

  return resFields;
}

function inputPostProcessor(jsonData: Record<string, any>): Record<string, any> {
  jsonData.apiVersion = 'gateway.networking.k8s.io/v1';
  jsonData.kind = 'HTTPRoute';
  return jsonData;
}

export function CreateHttpRouteButton(props: CreateHttpRouteButtonProps) {
  const { item, afterConfirm, buttonStyle, disabled } = props;
  const { t } = useTranslation();
  const title = t('Create HTTPRoute');
  // 'pathTypes' ['PathMatch', 'PathPrefix', 'Exact', 'RegularExpression'],
  const [resRecord] = useState<Record<string, Record<string, string>>>({
    pathTypes: {
      PathMatch: 'PathMatch',
      PathPrefix: 'PathPrefix',
      Exact: 'Exact',
      RegularExpression: 'RegularExpression',
    },
  });

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: title,
      inputFields: CreateHttpRouteInputFields(item || ({} as KubeObject), t),
      postProcessor: inputPostProcessor,
      showPreview: true,
      afterConfirm: afterConfirm,
      resRecord: resRecord,
    });
  }, [item, afterConfirm, resRecord, t]);

  if (!item) return null;

  if (buttonStyle === 'menu') {
    return (
      <CreateResourceButton
        resourceClass={null}
        resourceName={title}
        description={title}
        onClickFn={onClickFn}
        buttonStyle={buttonStyle}
        icon={'mdi:plus'}
      />
    );
  }

  return (
    <Button
      variant="outlined"
      color="primary"
      size="small"
      startIcon={<Icon icon="mdi:plus" />}
      disabled={disabled}
      onClick={onClickFn}
    >
      {title}
    </Button>
  );
}

// ============================================================================
// HTTPRoute 详情页 - Path Matches 和 BackendRefs 管理
// ============================================================================

const ITEM_STATUS = {
  AVAILABLE: 'available',
  NEW: 'new',
  DELETED: 'deleted',
} as const;

// 批量添加 MatchPath
export function newMatchPaths(routeItem, matchList, changeDataFn, startIndex) {
  // matchList 格式: [{ type: 'PathPrefix', value: '/api' }, ...]
  const matchObjList = getMatchList(
    routeItem,
    matchList,
    changeDataFn,
    startIndex,
    ITEM_STATUS.NEW
  );
  if (changeDataFn) {
    changeDataFn((prevData: MatchPath[]) => [...prevData, ...matchObjList]);
  }
}

// 删除 MatchPath
export function deleteMatchPath(matchItem) {
  matchItem.jsonData.spec.status = ITEM_STATUS.DELETED;
  if (matchItem.changeDataFn) {
    matchItem.changeDataFn(prevData =>
      prevData.map(item => (matchItem.isEqual(item) ? matchItem : item))
    );
  }
}

// 批量删除 MatchPath
export function deleteMatchPaths(matchItems) {
  if (!matchItems || matchItems.length === 0) {
    return;
  }

  matchItems.forEach(matchItem => {
    matchItem.jsonData.spec.status = ITEM_STATUS.DELETED;
  });

  const firstItem = matchItems[0];
  if (firstItem && firstItem.changeDataFn) {
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        const matchItem = matchItems.find(deleteItem => deleteItem.isEqual(item));
        return matchItem ? matchItem : item;
      })
    );
  }
}

// 批量添加 BackendRef
export function newBackendRefs(routeItem, backendList, changeDataFn, startIndex) {
  // backendList 格式: [{ name: 'service1', port: 80, weight: 100 }, ...]
  const backendObjList = getBackendRefList(
    routeItem,
    backendList,
    changeDataFn,
    startIndex,
    ITEM_STATUS.NEW
  );
  if (changeDataFn) {
    changeDataFn((prevData: BackendRef[]) => [...prevData, ...backendObjList]);
  }
}

// 删除 BackendRef
export function deleteBackendRef(backendItem) {
  backendItem.jsonData.spec.status = ITEM_STATUS.DELETED;
  if (backendItem.changeDataFn) {
    backendItem.changeDataFn(prevData =>
      prevData.map(item => (backendItem.isEqual(item) ? backendItem : item))
    );
  }
}

// 批量删除 BackendRef
export function deleteBackendRefs(backendItems) {
  if (!backendItems || backendItems.length === 0) {
    return;
  }

  backendItems.forEach(backendItem => {
    backendItem.jsonData.spec.status = ITEM_STATUS.DELETED;
  });

  const firstItem = backendItems[0];
  if (firstItem && firstItem.changeDataFn) {
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        const backendItem = backendItems.find(deleteItem => deleteItem.isEqual(item));
        return backendItem ? backendItem : item;
      })
    );
  }
}

// 保存 HTTPRoute 的 matches 和 backendRefs 变更
function httpRoutePatch(routeItem, matchItems, backendItems) {
  console.log('httpRoutePatch routeItem: ', routeItem);
  console.log('httpRoutePatch matchItems: ', matchItems);
  console.log('httpRoutePatch backendItems: ', backendItems);

  if (matchItems) {
    // 过滤出非删除状态的 matches
    const matches = matchItems.reduce((acc, matchItem) => {
      if (matchItem.jsonData.spec.status !== ITEM_STATUS.DELETED) {
        const m: any = {
          path: {
            type: matchItem.jsonData.spec.type,
            value: matchItem.jsonData.spec.value,
          },
        };
        acc.push(m);
      }
      return acc;
    }, []);

    const patchData: any = {
      spec: {
        'rules[0].matches': matches,
      },
    };
    return routeItem.patch(patchData);
  } else if (backendItems) {
    // 过滤出非删除状态的 backendRefs
    const backendRefs = backendItems.reduce((acc, backendItem) => {
      if (backendItem.jsonData.spec.status !== ITEM_STATUS.DELETED) {
        const br: any = {
          name: backendItem.jsonData.spec.name,
          port: backendItem.jsonData.spec.port,
        };
        if (backendItem.jsonData.spec.weight) {
          br.weight = backendItem.jsonData.spec.weight;
        }
        acc.push(br);
      }
      return acc;
    }, []);

    const patchData: any = {
      spec: {
        'rules[0].backendRefs': backendRefs,
      },
    };

    console.log('httpRoutePatch patchData: ', patchData);
    return routeItem.patch(patchData);
  }
}

export function httpRouteMatchBackendRefPatch(routeItem, matchItems, backendItems) {
  return httpRoutePatch(routeItem, matchItems, backendItems);
}

// MatchPath 列表显示列
export function matchPathDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['type', '.spec.type', 'string', ''],
    ['value', '.spec.value', 'string', ''],
    ['status', '.spec.status', 'string', ''],
  ];
  pushClos(tupleList, cols, t);
  // tupleList.forEach(([id, jsonPath, type, defaultVal]) => {
  //   cols.push({
  //     id: id,
  //     jsonPath: jsonPath,
  //     label: t(id),
  //     type: type,
  //     options: id === 'type' ? ['PathMatch', 'PathPrefix', 'Exact', 'RegularExpression'] : undefined,
  //     defaultVal: defaultVal,
  //   });
  // });
  return cols;
}

// BackendRef 列表显示列
export function backendRefDisplayCols(t: any) {
  const cols = [];
  const tupleList = [
    ['group', '.spec.group', 'string', ''],
    ['kind', '.spec.kind', 'string', ''],
    ['name', '.spec.name', 'string', ''],
    ['port', '.spec.port', 'number', ''],
    ['weight', '.spec.weight', 'number', ''],
    ['status', '.spec.status', 'string', ''],
  ];
  pushClos(tupleList, cols, t);
  // tupleList.forEach(([id, jsonPath, type, defaultVal]) => {
  //   cols.push({
  //     id: id,
  //     jsonPath: jsonPath,
  //     label: t(id),
  //     type: type,
  //     defaultVal: defaultVal,
  //   });
  // });
  return cols;
}

// MatchPath 详情页批量添加按钮
export function AddMatchPathButton({ afterConfirm, resName, routeItem }: any) {
  const { t } = useTranslation('kube-ovn-plugin');
  const [resRecord] = useState<Record<string, Record<string, string>>>({
    'match-path-type': {
      PathMatch: 'PathMatch',
      PathPrefix: 'PathPrefix',
      Exact: 'Exact',
      RegularExpression: 'RegularExpression',
    },
  });

  const fields: InputFieldConfig[] = useMemo(
    () => [
      {
        id: 'type',
        inputType: 'select',
        label: t('Type'),
        required: true,
        defaultValue: 'PathPrefix',
        resKey: 'match-path-type',
      },
      {
        id: 'value',
        label: t('Value'),
        required: true,
        validation: value => {
          if (!value || (value as string).trim().length === 0) {
            return { isValid: false, message: t('validation.pathValue.required') };
          }
          const pathValue = value as string;
          if (!pathValue.startsWith('/')) {
            return { isValid: false, message: t('validation.pathValue.invalidFormat') };
          }
          return { isValid: true, message: '' };
        },
      },
    ],
    [t]
  );

  const handleConfirm = useCallback(
    (data: any) => {
      console.log('MatchPaths:', data);
      afterConfirm(data);
    },
    [afterConfirm]
  );

  return (
    <MultiRowFormEditorV2
      fields={fields}
      resRecord={resRecord}
      title={t('Add {{resName}}', { resName: resName })}
      description={t('Add path matches to HTTPRoute.')}
      buttonLabel={resName}
      buttonIcon="mdi:plus-circle"
      buttonDescription={t('Add {{resName}}', { resName: resName })}
      dialogSize="medium"
      behavior={{
        minRows: 1,
        maxRows: 10,
        addButtonText: t('Add Path Match'),
      }}
      onConfirm={handleConfirm}
    />
  );
}

// BackendRef 详情页批量添加按钮
export function AddBackendRefButton({ afterConfirm, resName, routeItem }: any) {
  const { t } = useTranslation('kube-ovn-plugin');
  const [resRecord, setResRecord] = useState<Record<string, Record<string, string>>>({});

  console.log('AddBackendRefButton : ', routeItem, resName);

  // 获取 vpcName
  const vpcName = useMemo(() => {
    let name = 'no-vpc';
    if (routeItem) {
      const gc = getJsonPathValueStr(routeItem, '.spec.gatewayClassName');
      if (gc && gc.startsWith('vpc-')) {
        const gcArr = gc.split('-');
        name = gcArr[0] + '-' + gcArr[1];
      } else {
        // '$.metadata.labels.[' + ENVOY_ROUTE_GC_LABEL_KEY + ']',
        const gcLabel = getJsonPathValueStr(
          routeItem,
          '.metadata.labels.[' + ENVOY_ROUTE_GC_LABEL_KEY + ']'
        );
        if (gcLabel && gcLabel.startsWith('vpc-')) {
          const gcArr = gcLabel.split('-');
          name = gcArr[0] + '-' + gcArr[1];
        }
      }
    }
    return name;
  }, [routeItem]);

  const BackendGroupDataProvider = useMemo(() => getBackendGroupDataProvider(vpcName), [vpcName]);

  console.log('AddBackendRefButton vpcName: ', vpcName);

  const fields: InputFieldConfig[] = useMemo(
    () => [
      {
        id: 'name',
        label: t('Backend Service'),
        required: true,
        inputType: 'select', // selectFetch
        // FetchDataProvider: getBackendGroupDataProvider(vpcName),
        resKey: 'backendGroups',
      },
      {
        id: 'port',
        label: t('Backend Port'),
        required: true,
        defaultValue: 80,
        inputType: 'select',
        type: 'number',
        // FetchDataProvider: doNothingDataProvider,
        dependsOn: 'name',
        validation: value => {
          const numValue = Number(value);
          if (isNaN(numValue)) {
            return { isValid: false, message: t('validation.port.invalidNumber') };
          }
          if (numValue < 1 || numValue > 65535) {
            return { isValid: false, message: t('validation.port.invalidRange') };
          }
          return { isValid: true, message: '' };
        },
      },
      {
        id: 'weight',
        label: t('Weight'),
        required: true,
        defaultValue: 100,
        type: 'number',
        validation: value => {
          const numValue = Number(value);
          if (isNaN(numValue)) {
            return { isValid: false, message: t('validation.weight.invalidNumber') };
          }
          if (numValue < 0 || numValue > 100) {
            return { isValid: false, message: t('validation.weight.invalidRange') };
          }
          return { isValid: true, message: '' };
        },
      },
    ],
    [t]
  );

  const handleConfirm = useCallback(
    (data: any) => {
      console.log('BackendRefs:', data);
      afterConfirm(data);
    },
    [afterConfirm]
  );

  return (
    <BackendGroupDataProvider setResRecord={setResRecord}>
      <MultiRowFormEditorV2
        fields={fields}
        resRecord={resRecord}
        title={t('Add {{resName}}', { resName: resName })}
        description={t('Add backend references to HTTPRoute.')}
        buttonLabel={resName}
        buttonIcon="mdi:plus-circle"
        buttonDescription={t('Add {{resName}}', { resName: resName })}
        dialogSize="medium"
        behavior={{
          minRows: 1,
          maxRows: 20,
          addButtonText: t('Add Backend Ref'),
        }}
        onConfirm={handleConfirm}
      />
    </BackendGroupDataProvider>
  );
}

// 删除 MatchPath 按钮
function DeleteMatchPathButton({ item, closeMenu, t }: any) {
  const [openAlert, setOpenAlert] = useState(false);

  return (
    <>
      <ActionButton
        buttonStyle="menu"
        description={t('Delete')}
        icon="mdi:delete-variant"
        onClick={() => setOpenAlert(true)}
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Delete Path Match')}
        description={t('Are you sure you want to delete path match {{name}}?', {
          name: item.jsonData.spec.value,
        })}
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Delete')}
        onConfirm={() => {
          deleteMatchPath(item);
          if (closeMenu) {
            closeMenu();
          }
        }}
      />
    </>
  );
}

// 删除 BackendRef 按钮
function DeleteBackendRefButton({ item, closeMenu, t }: any) {
  const [openAlert, setOpenAlert] = useState(false);

  return (
    <>
      <ActionButton
        buttonStyle="menu"
        description={t('Delete')}
        icon="mdi:delete-variant"
        onClick={() => setOpenAlert(true)}
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Delete Backend Ref')}
        description={t('Are you sure you want to delete backend ref {{name}}?', {
          name: item.jsonData.spec.name,
        })}
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Delete')}
        onConfirm={() => {
          deleteBackendRef(item);
          if (closeMenu) {
            closeMenu();
          }
        }}
      />
    </>
  );
}

// 删除 Rule 按钮
function DeleteRuleButton({ item, closeMenu, t }: any) {
  const [openAlert, setOpenAlert] = useState(false);

  return (
    <>
      <ActionButton
        buttonStyle="menu"
        description={t('Delete')}
        icon="mdi:delete-variant"
        onClick={() => setOpenAlert(true)}
      />
      <ConfirmDialog
        open={openAlert}
        title={t('Delete Rule')}
        description={t('Are you sure you want to delete rule {{name}}?', {
          name: item.jsonData.metadata.name,
        })}
        handleClose={() => setOpenAlert(false)}
        cancelLabel={t('Cancel')}
        confirmLabel={t('Delete')}
        onConfirm={() => {
          deleteRule(item);
          if (closeMenu) {
            closeMenu();
          }
        }}
      />
    </>
  );
}

// 行操作配置
export function matchPathActions(t: any): any[] {
  return [
    {
      id: 'Delete MatchPath',
      action: ({ item, closeMenu }: any) => (
        <DeleteMatchPathButton item={item} closeMenu={closeMenu} t={t} />
      ),
    },
  ];
}

export function backendRefActions(t: any): any[] {
  return [
    {
      id: 'Delete BackendRef',
      action: ({ item, closeMenu }: any) => (
        <DeleteBackendRefButton item={item} closeMenu={closeMenu} t={t} />
      ),
    },
  ];
}

// HTTPRoute 详情页组件
export function HttpRouteDetails(props: { resource: any }) {
  const { resource } = props;
  const realName = getJsonPathValueStr(resource, '.spec.routename'); // resource.gatewayItem.metadata.name;
  const { t } = useTranslation('kube-ovn-plugin');

  console.log('HttpRouteDetails running...', props, realName);

  // 批量删除 matches
  const deleteMultipleMatchPathsButtonProps = useMemo(() => {
    return {
      batchDeleteFn: deleteMatchPaths,
    };
  }, []);

  // 批量删除 backendRefs
  const deleteMultipleBackendRefsButtonProps = useMemo(() => {
    return {
      batchDeleteFn: deleteBackendRefs,
    };
  }, []);

  // 获取 matches 列表
  const getMatchPathList = (routeItem, changeDataFn) => {
    const rule = getRule(routeItem, changeDataFn);
    return rule ? rule.matcheItems : [];
  };

  // 获取 backendRefs 列表
  const getBackendRefList = (routeItem, changeDataFn) => {
    const rule = getRule(routeItem, changeDataFn);
    return rule ? rule.backendRefItems : [];
  };

  return (
    <Box sx={{ display: 'flex', gap: 2, height: '100%' }}>
      {/* Matches 部分 */}
      <Box sx={{ flex: 1 }}>
        <CRIProvider
          crdName="httproutes.gateway.networking.k8s.io"
          criName={realName}
          namespace="default"
        >
          {item => (
            <ItemsDialog
              noDialog
              item={item}
              open
              saveLabel={t('Apply')}
              title={t('Path Matches')}
              aria-label={t('Path Matches')}
              getTableListData={getMatchPathList}
              onSave={(routeItem, matchItems) => {
                return httpRouteMatchBackendRefPatch(routeItem, matchItems, null);
              }}
              newTableItems={newMatchPaths}
              itemsColumns={matchPathDisplayCols(t)}
              addButton={props => <AddMatchPathButton {...props} routeItem={item} />}
              resName={t('Path Matches')}
              actions={matchPathActions(t)}
              deleteMultipleButtonProps={deleteMultipleMatchPathsButtonProps}
            />
          )}
        </CRIProvider>
      </Box>

      {/* BackendRefs 部分 */}
      <Box sx={{ flex: 1 }}>
        <CRIProvider
          crdName="httproutes.gateway.networking.k8s.io"
          criName={realName}
          namespace="default"
        >
          {item => (
            <ItemsDialog
              noDialog
              item={item}
              open
              saveLabel={t('Apply')}
              title={t('Backend References')}
              aria-label={t('Backend References')}
              getTableListData={getBackendRefList}
              onSave={(routeItem, backendItems) => {
                return httpRouteMatchBackendRefPatch(routeItem, null, backendItems);
              }}
              newTableItems={newBackendRefs}
              itemsColumns={backendRefDisplayCols(t)}
              addButton={props => <AddBackendRefButton {...props} routeItem={item} />}
              resName={t('Backend References')}
              actions={backendRefActions(t)}
              deleteMultipleButtonProps={deleteMultipleBackendRefsButtonProps}
            />
          )}
        </CRIProvider>
      </Box>
    </Box>
  );
}

////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////

// ============================================================================
// HTTPRoute 详情页 - 多级子对象管理 (MultiLevelItemsDialog 实现)
// ============================================================================

const RULE_ITEM_STATUS = {
  AVAILABLE: 'available',
  NEW: 'new',
  MODIFIED: 'modified',
  DELETED: 'deleted',
} as const;

// 批量添加 Rule
function newRules(routeItem, ruleList, changeDataFn, startIndex) {
  // ruleList 格式: [{}, ...] 空对象即可,不需要配置初始 matches/backendRefs
  const ruleObjList = ruleList.map((rule, index) => {
    const ruleJson = JSON.parse(JSON.stringify(RuleJsonTemplate));
    const routeName = routeItem.metadata.name || 'route';
    ruleJson.metadata.name = routeName + '-rule-' + (startIndex + index);
    ruleJson.spec.status = RULE_ITEM_STATUS.NEW;

    const ruleObj = new Rule(ruleJson);
    ruleObj.ruleItem = routeItem;
    ruleObj.changeDataFn = changeDataFn;
    ruleObj.matcheItems = [];
    ruleObj.backendRefItems = [];

    return ruleObj;
  });

  if (changeDataFn) {
    changeDataFn((prevData: Rule[]) => [...prevData, ...ruleObjList]);
  }
}

// 删除 Rule
function deleteRule(ruleItem) {
  ruleItem.jsonData.spec.status = RULE_ITEM_STATUS.DELETED;
  if (ruleItem.changeDataFn) {
    ruleItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(ruleItem) ? ruleItem : item))
    );
  }
}

// 批量删除 Rule
function deleteRules(ruleItems) {
  if (!ruleItems || ruleItems.length === 0) {
    return;
  }

  ruleItems.forEach(ruleItem => {
    ruleItem.jsonData.spec.status = RULE_ITEM_STATUS.DELETED;
  });

  const firstItem = ruleItems[0];
  if (firstItem && firstItem.changeDataFn) {
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        const matchItem = ruleItems.find(deleteItem => deleteItem.isEqual(item));
        return matchItem ? matchItem : item;
      })
    );
  }
}

// 保存 HTTPRoute 的 rules 变更
async function httpRouteRulesPatch(routeItem, ruleItems) {
  console.log('httpRouteRulesPatch routeItem: ', routeItem);
  console.log('httpRouteRulesPatch ruleItems: ', ruleItems);

  // 过滤并构建 rules
  const rules = ruleItems.reduce((acc, ruleItem) => {
    if (ruleItem.jsonData.spec.status === RULE_ITEM_STATUS.DELETED) {
      return acc; // 跳过已删除的 rule
    }

    // 构建 matches
    const matches =
      ruleItem.matcheItems?.reduce((matchAcc, matchItem) => {
        if (matchItem.jsonData.spec.status === ITEM_STATUS.DELETED) {
          return matchAcc; // 跳过已删除的 match
        }

        matchAcc.push({
          path: {
            type: matchItem.jsonData.spec.type,
            value: matchItem.jsonData.spec.value,
          },
        });
        return matchAcc;
      }, []) || [];

    // 构建 backendRefs
    const backendRefs =
      ruleItem.backendRefItems?.reduce((backendAcc, backendItem) => {
        if (backendItem.jsonData.spec.status === ITEM_STATUS.DELETED) {
          return backendAcc; // 跳过已删除的 backendRef
        }

        const br: any = {
          name: backendItem.jsonData.spec.name,
          port: backendItem.jsonData.spec.port,
        };
        // 添加 group 字段（如果非空）
        if (backendItem.jsonData.spec.group) {
          br.group = backendItem.jsonData.spec.group;
        }
        // 不添加 kind 字段，Gateway API 默认使用 Service
        if (backendItem.jsonData.spec.weight) {
          br.weight = backendItem.jsonData.spec.weight;
        }
        backendAcc.push(br);
        return backendAcc;
      }, []) || [];

    // 添加 rule (只有当 matches 或 backendRefs 不为空时)
    if (matches.length > 0 || backendRefs.length > 0) {
      acc.push({
        matches,
        backendRefs,
      });
    }

    return acc;
  }, []);

  const patchData: any = {
    spec: {
      rules,
    },
  };

  console.log('httpRouteRulesPatch patchData: ', patchData);
  return routeItem.patch(patchData);
}

// Rule 行操作
export function ruleActions(t: any): any[] {
  return [
    {
      id: 'Delete Rule',
      action: ({ item, closeMenu }: any) => (
        <DeleteRuleButton item={item} closeMenu={closeMenu} t={t} />
      ),
    },
  ];
}

// Rule 添加按钮
function AddRuleButton({ afterConfirm, resName }: any) {
  const { t } = useTranslation('kube-ovn-plugin');

  return (
    <MultiRowFormEditorV2
      fields={[]}
      resRecord={{}}
      title={t('Add {{resName}}', { resName: resName })}
      description={t('Add a new rule to HTTPRoute.')}
      buttonLabel={resName}
      buttonIcon="mdi:plus-circle"
      buttonDescription={t('Add {{resName}}', { resName: resName })}
      dialogSize="small"
      behavior={{
        minRows: 1,
        maxRows: 5,
        addButtonText: t('Add Rule'),
      }}
      onConfirm={afterConfirm}
    />
  );
}

// Rule 快速添加按钮 (直接添加,无需确认对话框)
function QuickAddRuleButton({ afterConfirm, resName }: any) {
  const { t } = useTranslation('kube-ovn-plugin');

  return (
    <Button
      startIcon={<Icon icon="mdi:plus-circle" width={20} height={20} />}
      onClick={() => {
        // 直接调用 afterConfirm,传入一个空对象
        // newRules 会处理空对象,创建默认的 Rule
        afterConfirm([{}]);
      }}
    >
      {t('Add {{resName}}', { resName: resName })}
    </Button>
  );
}

// HTTPRoute 详情页 - 使用 MultiLevelItemsDialog 实现
export function HttpRouteDetailsNew(props: { resource: any; onHasChanges?: (hasChanges: boolean) => void }) {
  const { resource, onHasChanges } = props;
  const realName = getJsonPathValueStr(resource, '.spec.routename');
  const { t } = useTranslation('kube-ovn-plugin');

  console.log('HttpRouteDetailsNew running...', props, realName);

  // 批量删除 matches
  const deleteMultipleMatchPathsButtonProps = useMemo(() => {
    return {
      batchDeleteFn: deleteMatchPaths,
    };
  }, []);

  // 批量删除 backendRefs
  const deleteMultipleBackendRefsButtonProps = useMemo(() => {
    return {
      batchDeleteFn: deleteBackendRefs,
    };
  }, []);

  // 批量删除 Rules
  const deleteMultipleRuleButtonProps = useMemo(() => {
    return {
      label: t('Delete Rules'),
      icon: 'mdi:delete-multiple',
      batchDeleteFn: deleteRules,
    };
  }, [t]);

  // 获取 Rule 列表
  const getRuleListDataFn = useCallback((routeItem, changeDataFn) => {
    return getRuleList(routeItem, changeDataFn);
  }, []);

  // 批量添加 Rule
  const handleNewRules = useCallback((routeItem, ruleList, changeDataFn, startIndex) => {
    newRules(routeItem, ruleList, changeDataFn, startIndex);
  }, []);

  return (
    <Box sx={{ height: '100%' }}>
      <CRIProvider
        crdName="httproutes.gateway.networking.k8s.io"
        criName={realName}
        namespace="default"
      >
        {item => (
          <MultiLevelItemsDialog
            noDialog
            item={item}
            open
            saveLabel={t('Apply')}
            title={t('Edit Rules')}
            getRuleListData={getRuleListDataFn}
            newRules={handleNewRules}
            addRuleButton={(props: any) => <QuickAddRuleButton {...props} resName={t('Rule')} />}
            ruleActions={[
              (props: any) => (
                <IconButton
                  key="delete"
                  size="small"
                  title={t('Delete')}
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    props.onDelete?.(props.index);
                  }}
                >
                  <Icon icon="mdi:delete" width={20} height={20} />
                </IconButton>
              ),
            ]}
            deleteMultipleRuleButtonProps={deleteMultipleRuleButtonProps}
            ruleResName={t('Rules')}
            subObjectConfigs={[
              {
                key: 'matcheItems',
                label: t('Path Matches'),
                getTableListData: (ruleItem, changeDataFn) => {
                  // 这里使用 ruleItem 作为参数,但实际上我们会通过 createRuleChangeDataFn 传递
                  return [];
                },
                newTableItems: newMatchPaths,
                itemsColumns: matchPathDisplayCols(t),
                addButton: props => (
                  <AddMatchPathButton {...props} resName={t('Path Match')} routeItem={item} />
                ),
                actions: matchPathActions(t),
                deleteMultipleButtonProps: deleteMultipleMatchPathsButtonProps,
              },
              {
                key: 'backendRefItems',
                label: t('Backend References'),
                getTableListData: (ruleItem, changeDataFn) => {
                  return [];
                },
                newTableItems: newBackendRefs,
                itemsColumns: backendRefDisplayCols(t),
                addButton: props => (
                  <AddBackendRefButton {...props} resName={t('Backend Ref')} routeItem={item} />
                ),
                actions: backendRefActions(t),
                deleteMultipleButtonProps: deleteMultipleBackendRefsButtonProps,
              },
            ]}
            onSave={httpRouteRulesPatch}
            onHasChanges={onHasChanges}
          />
        )}
      </CRIProvider>
    </Box>
  );
}

////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////
