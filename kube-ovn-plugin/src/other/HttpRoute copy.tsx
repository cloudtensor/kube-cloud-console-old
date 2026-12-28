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

import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { KubeObject, KubeObjectInterface } from '@kinvolk/headlamp-plugin/lib/k8s/cluster';
import React from 'react';
import { InputFieldConfig } from '../../common/InputForm';
import { getJsonPathValue, getJsonPathValueStr } from '../../utils/jsonUtil';

// ============================================================================
// HTTPRoute 虚拟 KubeObject 定义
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
  matchItem: any;

  async getAuthorization() {
    return Promise.resolve({});
  }

  isEqual(a: MatchPath) {
    return (
      a.jsonData.spec.type === this.jsonData.spec.type &&
      a.jsonData.spec.value === this.jsonData.spec.value
    );
  }

  delete(): Promise<any> {
    this.jsonData.spec.status = 'deleted';
    if (this.changeDataFn) {
      this.changeDataFn((prevData: MatchPath[]) => {
        return prevData.map((item: MatchPath) => {
          if (item.isEqual(this)) {
            return this;
          }
          return item;
        });
      });
    }
    return Promise.resolve();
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
    name: '',
    port: 80,
    weight: 100,
    status: 'available',
  },
};

export interface BackendRefInterface extends KubeObjectInterface {
  spec: {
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
  matchItem: any;

  async getAuthorization() {
    return Promise.resolve({});
  }

  isEqual(a: BackendRef) {
    return (
      a.jsonData.spec.name === this.jsonData.spec.name &&
      a.jsonData.spec.port === this.jsonData.spec.port
    );
  }

  delete(): Promise<any> {
    this.jsonData.spec.status = 'deleted';
    if (this.changeDataFn) {
      this.changeDataFn((prevData: BackendRef[]) => {
        return prevData.map((item: BackendRef) => {
          if (item.isEqual(this)) {
            return this;
          }
          return item;
        });
      });
    }
    return Promise.resolve();
  }
}

// 3. Match 虚拟对象 - 对应 rules[i].matches
const MatchJsonTemplate = {
  apiVersion: 'gateway.networking.k8s.io/v1',
  kind: 'Match',
  metadata: {
    name: '',
  },
  spec: {
    status: 'available',
  },
};

export interface MatchInterface extends KubeObjectInterface {
  spec: {
    status: string;
  };
}

export class Match extends KubeObject<MatchInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'matches';
  changeDataFn = null;
  ruleItem: any;

  async getAuthorization() {
    return Promise.resolve({});
  }

  isEqual(a: Match) {
    return a.jsonData.metadata.name === this.jsonData.metadata.name;
  }

  delete(): Promise<any> {
    this.jsonData.spec.status = 'deleted';
    if (this.changeDataFn) {
      this.changeDataFn((prevData: Match[]) => {
        return prevData.map((item: Match) => {
          if (item.isEqual(this)) {
            return this;
          }
          return item;
        });
      });
    }
    return Promise.resolve();
  }
}

// 4. Rule 虚拟对象 - 对应 rules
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
  };
}

export class Rule extends KubeObject<RuleInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'rules';
  changeDataFn = null;
  httprouteItem: any;

  async getAuthorization() {
    return Promise.resolve({});
  }

  isEqual(a: Rule) {
    return a.jsonData.metadata.name === this.jsonData.metadata.name;
  }

  delete(): Promise<any> {
    this.jsonData.spec.status = 'deleted';
    if (this.changeDataFn) {
      this.changeDataFn((prevData: Rule[]) => {
        return prevData.map((item: Rule) => {
          if (item.isEqual(this)) {
            return this;
          }
          return item;
        });
      });
    }
    return Promise.resolve();
  }
}

// ============================================================================
// MatchPath 管理函数
// ============================================================================

// 获取 match 的 path 列表
function getMatchPathList(matchItem, pathList, changeDataFn, startIndex = 0, status = 'available') {
  const pathObjList: MatchPath[] = [];

  if (!pathList || pathList.length < 1) {
    return pathObjList;
  }

  const matchName = matchItem.metadata.name;

  pathList.forEach((pathItem, index) => {
    const pathObj = JSON.parse(JSON.stringify(MatchPathJsonTemplate));
    pathObj.metadata.name = matchName + '-path-' + (index + startIndex);
    pathObj.spec.type = pathItem.type || 'PathPrefix';
    pathObj.spec.value = pathItem.value || '';
    pathObj.spec.status = status;

    const pathObject = new MatchPath(pathObj);
    pathObject.matchItem = matchItem;
    pathObject.changeDataFn = changeDataFn;
    pathObjList.push(pathObject);
  });

  return pathObjList;
}

// 获取 Match 的 path 列表
export function getMatchPaths(matchItem, changeDataFn) {
  if (!matchItem) {
    return [];
  }
  let pathList = getJsonPathValue(matchItem, '.spec.paths');
  if (Array.isArray(pathList) && pathList.length > 0 && Array.isArray(pathList[0])) {
    pathList = pathList[0];
    return getMatchPathList(matchItem, pathList, changeDataFn, 0);
  }
  return [];
}

// 批量添加新 path
export function newMatchPaths(matchItem, pathList, changeDataFn, startIndex) {
  // pathList 格式: [{ type: 'PathPrefix', value: '/api' }, ...]
  const pathObjList = getMatchPathList(matchItem, pathList, changeDataFn, startIndex, 'new');
  if (changeDataFn) {
    changeDataFn((prevData: MatchPath[]) => [...prevData, ...pathObjList]);
  }
}

// 删除 path
export function deleteMatchPath(pathItem) {
  pathItem.jsonData.spec.status = 'deleted';
  if (pathItem.changeDataFn) {
    pathItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(pathItem) ? pathItem : item))
    );
  }
}

// 批量删除 path
export function deleteMatchPaths(pathItems) {
  if (!pathItems || pathItems.length === 0) {
    return;
  }

  pathItems.forEach(pathItem => {
    pathItem.jsonData.spec.status = 'deleted';
  });

  const firstItem = pathItems[0];
  if (firstItem && firstItem.changeDataFn) {
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        const matchItem = pathItems.find(deleteItem => deleteItem.isEqual(item));
        return matchItem ? matchItem : item;
      })
    );
  }
}

// 保存 path 变更
function matchPathsPatch(matchItem, pathItems) {
  console.log('matchPathsPatch matchItem: ', matchItem);
  console.log('matchPathsPatch pathItems: ', pathItems);

  const paths = pathItems.reduce((acc, pathItem) => {
    if (pathItem.jsonData.spec.status !== 'deleted') {
      acc.push({
        type: pathItem.jsonData.spec.type,
        value: pathItem.jsonData.spec.value,
      });
    }
    return acc;
  }, []);

  console.log('matchPathsPatch paths: ', paths);
  return paths;
}

// ============================================================================
// BackendRef 管理函数
// ============================================================================

// 获取 match 的 backendRefs 列表
function getBackendRefList(
  matchItem,
  backendList,
  changeDataFn,
  startIndex = 0,
  status = 'available'
) {
  const backendObjList: BackendRef[] = [];

  if (!backendList || backendList.length < 1) {
    return backendObjList;
  }

  const matchName = matchItem.metadata.name;

  backendList.forEach((backendItem, index) => {
    const backendObj = JSON.parse(JSON.stringify(BackendRefJsonTemplate));
    backendObj.metadata.name = matchName + '-backend-' + (index + startIndex);
    backendObj.spec.name = backendItem.name || '';
    backendObj.spec.port = Number(backendItem.port) || 80;
    backendObj.spec.weight = Number(backendItem.weight) || 100;
    backendObj.spec.status = status;

    const backendObject = new BackendRef(backendObj);
    backendObject.matchItem = matchItem;
    backendObject.changeDataFn = changeDataFn;
    backendObjList.push(backendObject);
  });

  return backendObjList;
}

// 获取 Match 的 backendRefs 列表
export function getBackendRefs(matchItem, changeDataFn) {
  if (!matchItem) {
    return [];
  }
  let backendList = getJsonPathValue(matchItem, '.spec.backendRefs');
  if (Array.isArray(backendList) && backendList.length > 0 && Array.isArray(backendList[0])) {
    backendList = backendList[0];
    return getBackendRefList(matchItem, backendList, changeDataFn, 0);
  }
  return [];
}

// 批量添加新 backendRef
export function newBackendRefs(matchItem, backendList, changeDataFn, startIndex) {
  // backendList 格式: [{ name: 'service-1', port: 80, weight: 100 }, ...]
  const backendObjList = getBackendRefList(matchItem, backendList, changeDataFn, startIndex, 'new');
  if (changeDataFn) {
    changeDataFn((prevData: BackendRef[]) => [...prevData, ...backendObjList]);
  }
}

// 删除 backendRef
export function deleteBackendRef(backendItem) {
  backendItem.jsonData.spec.status = 'deleted';
  if (backendItem.changeDataFn) {
    backendItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(backendItem) ? backendItem : item))
    );
  }
}

// 批量删除 backendRef
export function deleteBackendRefs(backendItems) {
  if (!backendItems || backendItems.length === 0) {
    return;
  }

  backendItems.forEach(backendItem => {
    backendItem.jsonData.spec.status = 'deleted';
  });

  const firstItem = backendItems[0];
  if (firstItem && firstItem.changeDataFn) {
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        const matchItem = backendItems.find(deleteItem => deleteItem.isEqual(item));
        return matchItem ? matchItem : item;
      })
    );
  }
}

// 保存 backendRef 变更
function backendRefsPatch(matchItem, backendItems) {
  console.log('backendRefsPatch matchItem: ', matchItem);
  console.log('backendRefsPatch backendItems: ', backendItems);

  const backendRefs = backendItems.reduce((acc, backendItem) => {
    if (backendItem.jsonData.spec.status !== 'deleted') {
      acc.push({
        name: backendItem.jsonData.spec.name,
        port: backendItem.jsonData.spec.port,
        weight: backendItem.jsonData.spec.weight,
      });
    }
    return acc;
  }, []);

  console.log('backendRefsPatch backendRefs: ', backendRefs);
  return backendRefs;
}

// ============================================================================
// Match 管理函数
// ============================================================================

// 获取 rule 的 matches 列表
function getMatchList(ruleItem, matchesData, changeDataFn, startIndex = 0, status = 'available') {
  const matchObjList: Match[] = [];

  if (!matchesData || matchesData.length < 1) {
    return matchObjList;
  }

  const ruleName = ruleItem.metadata.name;

  matchesData.forEach((matchItem, index) => {
    const matchObj = JSON.parse(JSON.stringify(MatchJsonTemplate));
    matchObj.metadata.name = ruleName + '-match-' + (index + startIndex);
    matchObj.spec.status = status;

    // 存储原始数据用于后续 patch
    matchObj.spec.paths = matchItem.path ? [matchItem.path] : [];
    matchObj.spec.headers = matchItem.headers || [];
    matchObj.spec.backendRefs = matchItem.backendRefs || [];

    const matchObject = new Match(matchObj);
    matchObject.ruleItem = ruleItem;
    matchObject.changeDataFn = changeDataFn;
    matchObjList.push(matchObject);
  });

  return matchObjList;
}

// 获取 Rule 的 matches 列表
export function getMatches(ruleItem, changeDataFn) {
  if (!ruleItem) {
    return [];
  }
  let matchesData = getJsonPathValue(ruleItem, '.spec.matches');
  if (Array.isArray(matchesData) && matchesData.length > 0 && Array.isArray(matchesData[0])) {
    matchesData = matchesData[0];
    return getMatchList(ruleItem, matchesData, changeDataFn, 0);
  }
  return [];
}

// 批量添加新 match
export function newMatches(ruleItem, matchList, changeDataFn, startIndex) {
  // matchList 格式: [{ path: { type: 'PathPrefix', value: '/api' }, backendRefs: [...] }, ...]
  const matchObjList = getMatchList(ruleItem, matchList, changeDataFn, startIndex, 'new');
  if (changeDataFn) {
    changeDataFn((prevData: Match[]) => [...prevData, ...matchObjList]);
  }
}

// 删除 match
export function deleteMatch(matchItem) {
  matchItem.jsonData.spec.status = 'deleted';
  if (matchItem.changeDataFn) {
    matchItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(matchItem) ? matchItem : item))
    );
  }
}

// 批量删除 match
export function deleteMatches(matchItems) {
  if (!matchItems || matchItems.length === 0) {
    return;
  }

  matchItems.forEach(matchItem => {
    matchItem.jsonData.spec.status = 'deleted';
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

// 保存 match 变更
function matchesPatch(ruleItem, matchItems, pathItemsMap, backendItemsMap) {
  console.log('matchesPatch ruleItem: ', ruleItem);
  console.log('matchesPatch matchItems: ', matchItems);

  const matches = matchItems.reduce((acc, matchItem) => {
    if (matchItem.jsonData.spec.status !== 'deleted') {
      const match: any = {};

      // 处理 paths
      const paths = pathItemsMap.get(matchItem.metadata.name);
      if (paths && paths.length > 0) {
        match.path = paths[0]; // path 只支持一个对象（虽然可以包含多个 path）
      }

      // 处理 headers
      const headers = matchItem.jsonData.spec.headers;
      if (headers && headers.length > 0) {
        match.headers = headers;
      }

      // 处理 backendRefs
      const backendRefs = backendItemsMap.get(matchItem.metadata.name);
      if (backendRefs && backendRefs.length > 0) {
        match.backendRefs = backendRefs;
      }

      acc.push(match);
    }
    return acc;
  }, []);

  console.log('matchesPatch matches: ', matches);
  return matches;
}

// ============================================================================
// Rule 管理函数
// ============================================================================

// 获取 httproute 的 rules 列表
function getRuleList(httprouteItem, rulesData, changeDataFn, startIndex = 0, status = 'available') {
  const ruleObjList: Rule[] = [];

  if (!rulesData || rulesData.length < 1) {
    return ruleObjList;
  }

  const httprouteName = httprouteItem.metadata.name;

  rulesData.forEach((ruleItem, index) => {
    const ruleObj = JSON.parse(JSON.stringify(RuleJsonTemplate));
    ruleObj.metadata.name = httprouteName + '-rule-' + (index + startIndex);
    ruleObj.spec.status = status;

    // 存储原始数据用于后续 patch
    ruleObj.spec.matches = ruleItem.matches || [];

    const ruleObject = new Rule(ruleObj);
    ruleObject.httprouteItem = httprouteItem;
    ruleObject.changeDataFn = changeDataFn;
    ruleObjList.push(ruleObject);
  });

  return ruleObjList;
}

// 获取 HTTPRoute 的 rules 列表
export function getRules(httprouteItem, changeDataFn) {
  if (!httprouteItem) {
    return [];
  }
  let rulesData = getJsonPathValue(httprouteItem, '.spec.rules');
  if (Array.isArray(rulesData) && rulesData.length > 0 && Array.isArray(rulesData[0])) {
    rulesData = rulesData[0];
    return getRuleList(httprouteItem, rulesData, changeDataFn, 0);
  }
  return [];
}

// 批量添加新 rule
export function newRules(httprouteItem, ruleList, changeDataFn, startIndex) {
  // ruleList 格式: [{ matches: [...] }, ...]
  const ruleObjList = getRuleList(httprouteItem, ruleList, changeDataFn, startIndex, 'new');
  if (changeDataFn) {
    changeDataFn((prevData: Rule[]) => [...prevData, ...ruleObjList]);
  }
}

// 删除 rule
export function deleteRule(ruleItem) {
  ruleItem.jsonData.spec.status = 'deleted';
  if (ruleItem.changeDataFn) {
    ruleItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(ruleItem) ? ruleItem : item))
    );
  }
}

// 批量删除 rule
export function deleteRules(ruleItems) {
  if (!ruleItems || ruleItems.length === 0) {
    return;
  }

  ruleItems.forEach(ruleItem => {
    ruleItem.jsonData.spec.status = 'deleted';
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

// 保存 rule 变更
export function rulesPatch(
  httprouteItem,
  ruleItems,
  matchesItemsMap,
  pathItemsMap,
  backendItemsMap
) {
  console.log('rulesPatch httprouteItem: ', httprouteItem);
  console.log('rulesPatch ruleItems: ', ruleItems);

  const rules = ruleItems.reduce((acc, ruleItem) => {
    if (ruleItem.jsonData.spec.status !== 'deleted') {
      const rule: any = {};

      // 处理 matches
      const matches = matchesItemsMap.get(ruleItem.metadata.name);
      if (matches && matches.length > 0) {
        rule.matches = matches;
      }

      acc.push(rule);
    }
    return acc;
  }, []);

  console.log('rulesPatch rules: ', rules);
  const patchData = { spec: { rules: rules } };
  console.log('rulesPatch patchData: ', patchData);
  return httprouteItem.patch(patchData);
}

// ============================================================================
// UI 组件
// ============================================================================

// 添加 MatchPath 按钮组件
export function AddMatchPathButton({ afterConfirm, resName }: any) {
  const { t } = useTranslation('kube-ovn-plugin');

  const fields: InputFieldConfig[] = [
    {
      key: 'type',
      type: 'select',
      label: t('Path Type'),
      gridXs: 6,
      defaultValue: 'PathPrefix',
      required: true,
      options: [
        { label: 'PathPrefix', value: 'PathPrefix' },
        { label: 'Exact', value: 'Exact' },
        { label: 'RegularExpression', value: 'RegularExpression' },
      ],
    },
    {
      key: 'value',
      type: 'text',
      label: t('Path Value'),
      gridXs: 6,
      defaultValue: '',
      required: true,
      validation: (value: any) => {
        if (!value || value.trim().length === 0) {
          return t('Path value is required');
        }
        return '';
      },
    },
  ];

  const handleSubmit = (data: any) => {
    console.log('AddMatchPathButton handleSubmit data: ', data);
    afterConfirm(data);
  };

  return <>{/* TODO: 实现表单弹窗组件 */}</>;
}

// 添加 BackendRef 按钮组件
export function AddBackendRefButton({ afterConfirm, resName }: any) {
  const { t } = useTranslation('kube-ovn-plugin');

  const fields: InputFieldConfig[] = [
    {
      key: 'name',
      type: 'text',
      label: t('Service Name'),
      gridXs: 6,
      defaultValue: '',
      required: true,
      validation: (value: any) => {
        if (!value || value.trim().length === 0) {
          return t('Service name is required');
        }
        return '';
      },
    },
    {
      key: 'port',
      type: 'number',
      label: t('Port'),
      gridXs: 3,
      defaultValue: 80,
      required: true,
      validation: (value: any) => {
        if (!value || value < 1 || value > 65535) {
          return t('Port must be between 1 and 65535');
        }
        return '';
      },
    },
    {
      key: 'weight',
      type: 'number',
      label: t('Weight'),
      gridXs: 3,
      defaultValue: 100,
      required: true,
      validation: (value: any) => {
        if (!value || value < 0 || value > 100) {
          return t('Weight must be between 0 and 100');
        }
        return '';
      },
    },
  ];

  const handleSubmit = (data: any) => {
    console.log('AddBackendRefButton handleSubmit data: ', data);
    afterConfirm(data);
  };

  return <>{/* TODO: 实现表单弹窗组件 */}</>;
}

// 添加 Match 按钮组件
export function AddMatchButton({ afterConfirm, resName }: any) {
  const { t } = useTranslation('kube-ovn-plugin');

  const fields: InputFieldConfig[] = [
    {
      key: 'path_type',
      type: 'select',
      label: t('Path Type'),
      gridXs: 6,
      defaultValue: 'PathPrefix',
      required: true,
      options: [
        { label: 'PathPrefix', value: 'PathPrefix' },
        { label: 'Exact', value: 'Exact' },
        { label: 'RegularExpression', value: 'RegularExpression' },
      ],
    },
    {
      key: 'path_value',
      type: 'text',
      label: t('Path Value'),
      gridXs: 6,
      defaultValue: '',
      required: true,
      validation: (value: any) => {
        if (!value || value.trim().length === 0) {
          return t('Path value is required');
        }
        return '';
      },
    },
  ];

  const handleSubmit = (data: any) => {
    console.log('AddMatchButton handleSubmit data: ', data);
    afterConfirm(data);
  };

  return <>{/* TODO: 实现表单弹窗组件 */}</>;
}

// 添加 Rule 按钮组件
export function AddRuleButton({ afterConfirm, resName }: any) {
  const { t } = useTranslation('kube-ovn-plugin');

  const fields: InputFieldConfig[] = [
    {
      key: 'path_type',
      type: 'select',
      label: t('Path Type'),
      gridXs: 6,
      defaultValue: 'PathPrefix',
      required: true,
      options: [
        { label: 'PathPrefix', value: 'PathPrefix' },
        { label: 'Exact', value: 'Exact' },
        { label: 'RegularExpression', value: 'RegularExpression' },
      ],
    },
    {
      key: 'path_value',
      type: 'text',
      label: t('Path Value'),
      gridXs: 6,
      defaultValue: '',
      required: true,
      validation: (value: any) => {
        if (!value || value.trim().length === 0) {
          return t('Path value is required');
        }
        return '';
      },
    },
  ];

  const handleSubmit = (data: any) => {
    console.log('AddRuleButton handleSubmit data: ', data);
    afterConfirm(data);
  };

  return <>{/* TODO: 实现表单弹窗组件 */}</>;
}

// ============================================================================
// 表格列配置
// ============================================================================

// MatchPath 表格列配置
export function matchPathDisplayCols(t: any) {
  const cols = [
    {
      id: 'resID',
      label: t('ID'),
      getter: (item: MatchPath) => getJsonPathValueStr(item, '.metadata.name'),
    },
    {
      id: 'type',
      label: t('Type'),
      getter: (item: MatchPath) => getJsonPathValueStr(item, '.spec.type'),
    },
    {
      id: 'value',
      label: t('Value'),
      getter: (item: MatchPath) => getJsonPathValueStr(item, '.spec.value'),
    },
    {
      id: 'status',
      label: t('Status'),
      getter: (item: MatchPath) => getJsonPathValueStr(item, '.spec.status'),
    },
  ];
  return cols;
}

// BackendRef 表格列配置
export function backendRefDisplayCols(t: any) {
  const cols = [
    {
      id: 'resID',
      label: t('ID'),
      getter: (item: BackendRef) => getJsonPathValueStr(item, '.metadata.name'),
    },
    {
      id: 'name',
      label: t('Service Name'),
      getter: (item: BackendRef) => getJsonPathValueStr(item, '.spec.name'),
    },
    {
      id: 'port',
      label: t('Port'),
      getter: (item: BackendRef) => getJsonPathValueStr(item, '.spec.port'),
    },
    {
      id: 'weight',
      label: t('Weight'),
      getter: (item: BackendRef) => getJsonPathValueStr(item, '.spec.weight'),
    },
    {
      id: 'status',
      label: t('Status'),
      getter: (item: BackendRef) => getJsonPathValueStr(item, '.spec.status'),
    },
  ];
  return cols;
}

// Match 表格列配置
export function matchDisplayCols(t: any) {
  const cols = [
    {
      id: 'resID',
      label: t('ID'),
      getter: (item: Match) => getJsonPathValueStr(item, '.metadata.name'),
    },
    {
      id: 'path',
      label: t('Path'),
      getter: (item: Match) => {
        const paths = getJsonPathValue(item, '.spec.paths');
        return paths && paths.length > 0 ? paths[0].value : '-';
      },
    },
    {
      id: 'backendCount',
      label: t('Backend Count'),
      getter: (item: Match) => {
        const backendRefs = getJsonPathValue(item, '.spec.backendRefs');
        return backendRefs ? backendRefs.length.toString() : '0';
      },
    },
    {
      id: 'status',
      label: t('Status'),
      getter: (item: Match) => getJsonPathValueStr(item, '.spec.status'),
    },
  ];
  return cols;
}

// Rule 表格列配置
export function ruleDisplayCols(t: any) {
  const cols = [
    {
      id: 'resID',
      label: t('ID'),
      getter: (item: Rule) => getJsonPathValueStr(item, '.metadata.name'),
    },
    {
      id: 'matchCount',
      label: t('Match Count'),
      getter: (item: Rule) => {
        const matches = getJsonPathValue(item, '.spec.matches');
        return matches ? matches.length.toString() : '0';
      },
    },
    {
      id: 'backendCount',
      label: t('Total Backend Count'),
      getter: (item: Rule) => {
        const matches = getJsonPathValue(item, '.spec.matches');
        if (!matches || matches.length === 0) {
          return '0';
        }
        let total = 0;
        matches.forEach((match: any) => {
          if (match.backendRefs) {
            total += match.backendRefs.length;
          }
        });
        return total.toString();
      },
    },
    {
      id: 'status',
      label: t('Status'),
      getter: (item: Rule) => getJsonPathValueStr(item, '.spec.status'),
    },
  ];
  return cols;
}
