# MultiLevelItemsDialog 使用示例

## 概述

`MultiLevelItemsDialog` 是用于处理 Kubernetes 资源中两层嵌套子对象的 Dialog 组件,提供完整的增删改查功能。

**参考示例**: HTTPRoute Rules 管理 (`HttpRoute.tsx`)

---

## 快速开始

### 基础用法

```tsx
import { MultiLevelItemsDialog } from './MultiLevelItemsDialog';

function MyComponent() {
  const [open, setOpen] = React.useState(false);
  const item = useKubeObject();

  return (
    <MultiLevelItemsDialog
      open={open}
      onClose={() => setOpen(false)}
      item={item}
      getRuleListData={getRules}
      subObjectConfigs={[
        {
          key: 'subObjects',
          label: 'Sub Objects',
          getTableListData: () => selectedRule?.subObjects || [],
          newTableItems: newSubObjects,
          itemsColumns: subObjectColumns,
          addButton: props => <AddSubObjectButton {...props} />,
        },
      ]}
    />
  );
}
```

---

## Rule 操作功能

### 添加 Rule

通过 `addRuleButton` 参数传递添加按钮组件：

```tsx
addRuleButton={(props: any) => <AddRuleButton {...props} resName={t('Rule')} />}
```

**⚠️ 重要**: `addRuleButton` 必须是**函数组件**，不能是 JSX 元素：

```tsx
// ✅ 正确写法
addRuleButton={(props: any) => <AddRuleButton {...props} resName={t('Rule')} />}

// ❌ 错误写法 - 会导致 React 错误 #130
addRuleButton={<AddRuleButton resName={t('Rule')} />}
```

**两种添加方式**:

1. **标准添加按钮**（带确认对话框）:

```tsx
function AddRuleButton({ afterConfirm, resName }: any) {
  const fields: InputFieldConfig[] = [
    {
      id: 'name',
      label: t('Rule Name'),
      required: true,
    },
  ];

  return (
    <MultiRowFormEditorV2
      fields={fields}
      title={t('Add {{resName}}', { resName })}
      onConfirm={afterConfirm}
      behavior={{ minRows: 1, maxRows: 1 }}
    />
  );
}
```

2. **快速添加按钮**（无需确认对话框）:

```tsx
function QuickAddRuleButton({ afterConfirm, resName }: any) {
  return <Button onClick={() => afterConfirm([{}])}>{t('Add {{resName}}', { resName })}</Button>;
}
```

### 删除 Rule

通过 `ruleActions` 参数传递删除操作组件：

```tsx
ruleActions={[
  (props: any) => (
    <IconButton
      size="small"
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        props.onDelete?.(props.index);
      }}
    >
      <Icon icon="mdi:delete" />
    </IconButton>
  ),
]}
```

**⚠️ 重要**: `ruleActions` 必须是**函数组件数组**：

```tsx
// ✅ 正确写法
ruleActions={[
  (props: any) => <IconButton onClick={() => props.onDelete?.(props.index)} />
]}

// ❌ 错误写法 - 会导致 React 错误 #130
ruleActions={ruleActions(t)}  // 这是对象数组
```

**删除逻辑**:

- 新建的 Rule (`status: new`) 直接从列表中移除
- 已存在的 Rule (`status: available`/`modified`) 标记为 `deleted`
- 已标记 `deleted` 的 Rule 不显示删除按钮

### Rule 排序

**按钮排序**（向上/向下按钮）:

```tsx
<MultiLevelItemsDialog
  item={httpRouteItem}
  getRuleListData={getRuleListData}
  subObjectConfigs={subObjectConfigs}
  onSave={onSave}
  onReorder={(oldIndex, newIndex) => {
    console.log(`Rule ${oldIndex} moved to position ${newIndex}`);
  }}
/>
```

**特性**:

- 非只读模式下自动启用
- 点击 ↑ 按钮向上移动，↓ 按钮向下移动
- 排序按钮和点击区域分离，避免冲突
- 首项不能上移，末项不能下移
- 只读模式下自动禁用

---

## 删除与恢复功能

### 概述

`MultiLevelItemsDialog` 提供完善的删除和恢复机制，防止用户误操作并允许撤销删除。

### 防误删除设计

#### 1. 悬停显示删除按钮

- 删除按钮默认隐藏，鼠标悬停时显示
- 红色图标 (`error.main`)，明确表示删除操作
- 淡入淡出动画 (0.2s)

#### 2. 删除二次确认

- 点击删除按钮弹出确认对话框
- 明确显示要删除的 Rule 编号
- 需要用户确认后才执行删除

### 恢复已删除的 Rule

**恢复按钮**:

- 已删除的 Rule 显示绿色恢复按钮（悬停时）
- 点击恢复按钮将 Rule 恢复为 `modified` 状态

**恢复策略**:

- 所有已删除的 Rule 恢复时都设置为 `modified` 状态
- 不管 Rule 之前是什么状态
- 保存成功后重置为 `available`

**状态变化**:

```
删除操作: available/new/modified → deleted
恢复操作: deleted → modified
应用操作: 所有状态 → available
```

### UI 交互细节

|          | 特征               | 表现 |
| -------- | ------------------ | ---- |
| 透明度   | 降低为 0.5         |
| 状态标签 | 显示 "deleted"     |
| 排序按钮 | 不显示             |
| 删除按钮 | 不显示             |
| 恢复按钮 | 悬停时显示（绿色） |
| 可编辑性 | 不可点击编辑       |

---

## 完整示例: HTTPRoute Rules 管理

### 1. 虚拟对象定义

#### Rule 虚拟对象

```typescript
const RuleJsonTemplate = {
  apiVersion: 'gateway.networking.k8s.io/v1',
  kind: 'Rule',
  metadata: { name: '' },
  spec: { status: 'available' },
};

export class Rule extends KubeObject<RuleInterface> {
  static readonly isNamespaced = false;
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
```

#### MatchPath 虚拟对象

```typescript
const MatchPathJsonTemplate = {
  apiVersion: 'gateway.networking.k8s.io/v1',
  kind: 'MatchPath',
  metadata: { name: '' },
  spec: {
    type: 'PathPrefix',
    value: '',
    status: 'available',
  },
};

export class MatchPath extends KubeObject<MatchPathInterface> {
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
```

#### BackendRef 虚拟对象

```typescript
const BackendRefJsonTemplate = {
  apiVersion: 'gateway.networking.k8s.io/v1',
  kind: 'BackendRef',
  metadata: { name: '' },
  spec: {
    group: '',
    kind: '',
    name: '',
    port: 80,
    weight: 100,
    status: 'available',
  },
};

export class BackendRef extends KubeObject<BackendRefInterface> {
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
```

### 2. 获取 Rule 列表

```typescript
function getRuleList(routeItem, changeDataFn, status = 'available') {
  if (!routeItem) return [];

  const rules = routeItem.spec?.rules || [];

  return rules.map((ruleData, index) => {
    const ruleJson = JSON.parse(JSON.stringify(RuleJsonTemplate));
    ruleJson.metadata.name = `${routeItem.metadata.name}-rule-${index}`;
    ruleJson.spec.status = status;

    const ruleObj = new Rule(ruleJson);
    ruleObj.ruleItem = routeItem;
    ruleObj.changeDataFn = changeDataFn;

    ruleObj.matcheItems = getMatchList(ruleObj, ruleData?.matches || [], changeDataFn);
    ruleObj.backendRefItems = getBackendRefList(ruleObj, ruleData?.backendRefs || [], changeDataFn);

    return ruleObj;
  });
}
```

### 3. 获取子对象列表

```typescript
function getMatchList(ruleItem, matchesData, changeDataFn, startIndex = 0, status = 'available') {
  if (!matchesData || matchesData.length < 1) return [];

  return matchesData.map((pathItem, index) => {
    const pathObj = JSON.parse(JSON.stringify(MatchPathJsonTemplate));
    pathObj.metadata.name = `${ruleItem.metadata.name}-path-${startIndex + index}`;
    pathObj.spec.type = pathItem.type || 'PathPrefix';
    pathObj.spec.value = pathItem.value || '';
    pathObj.spec.status = status;

    const pathObject = new MatchPath(pathObj);
    pathObject.ruleItem = ruleItem;
    pathObject.changeDataFn = changeDataFn;

    return pathObject;
  });
}

function getBackendRefList(
  ruleItem,
  backendList,
  changeDataFn,
  startIndex = 0,
  status = 'available'
) {
  if (!backendList || backendList.length < 1) return [];

  return backendList.map((backendItem, index) => {
    const backendObj = JSON.parse(JSON.stringify(BackendRefJsonTemplate));
    backendObj.metadata.name = `${ruleItem.metadata.name}-backend-${startIndex + index}`;
    backendObj.spec.name = backendItem.name || '';
    backendObj.spec.port = Number(backendItem.port) || 80;
    backendObj.spec.weight = Number(backendItem.weight) || 100;
    backendObj.spec.status = status;

    const backendObject = new BackendRef(backendObj);
    backendObject.ruleItem = ruleItem;
    backendObject.changeDataFn = changeDataFn;

    return backendObject;
  });
}
```

### 4. 批量添加子对象

```typescript
export function newMatchPaths(routeItem, matchList, changeDataFn, startIndex) {
  const matchObjList = getMatchList(
    routeItem,
    matchList,
    changeDataFn,
    startIndex,
    ITEM_STATUS.NEW
  );
  changeDataFn((prevData: MatchPath[]) => [...prevData, ...matchObjList]);
}

export function newBackendRefs(routeItem, backendList, changeDataFn, startIndex) {
  const backendObjList = getBackendRefList(
    routeItem,
    backendList,
    changeDataFn,
    startIndex,
    ITEM_STATUS.NEW
  );
  changeDataFn((prevData: BackendRef[]) => [...prevData, ...backendObjList]);
}
```

### 5. 删除子对象

```typescript
export function deleteMatchPath(matchItem) {
  matchItem.jsonData.spec.status = ITEM_STATUS.DELETED;
  if (matchItem.changeDataFn) {
    matchItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(matchItem) ? matchItem : item))
    );
  }
}

export function deleteBackendRef(backendItem) {
  backendItem.jsonData.spec.status = ITEM_STATUS.DELETED;
  if (backendItem.changeDataFn) {
    backendItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(backendItem) ? backendItem : item))
    );
  }
}

export function deleteMatchPaths(matchItems) {
  if (!matchItems || matchItems.length === 0) return;

  matchItems.forEach(matchItem => {
    matchItem.jsonData.spec.status = ITEM_STATUS.DELETED;
  });

  const firstItem = matchItems[0];
  if (firstItem?.changeDataFn) {
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        const matchItem = matchItems.find(deleteItem => deleteItem.isEqual(item));
        return matchItem ? matchItem : item;
      })
    );
  }
}

export function deleteBackendRefs(backendItems) {
  if (!backendItems || backendItems.length === 0) return;

  backendItems.forEach(backendItem => {
    backendItem.jsonData.spec.status = ITEM_STATUS.DELETED;
  });

  const firstItem = backendItems[0];
  if (firstItem?.changeDataFn) {
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        const backendItem = backendItems.find(deleteItem => deleteItem.isEqual(item));
        return backendItem ? backendItem : item;
      })
    );
  }
}
```

### 6. 统一保存实现

```typescript
async function httpRouteRulesPatch(routeItem, ruleItems) {
  const rules = ruleItems.reduce((acc, ruleItem) => {
    if (ruleItem.jsonData.spec.status === ITEM_STATUS.DELETED) {
      return acc;
    }

    const matches =
      ruleItem.matcheItems?.reduce((matchAcc, matchItem) => {
        if (matchItem.jsonData.spec.status === ITEM_STATUS.DELETED) {
          return matchAcc;
        }

        matchAcc.push({
          path: {
            type: matchItem.jsonData.spec.type,
            value: matchItem.jsonData.spec.value,
          },
        });
        return matchAcc;
      }, []) || [];

    const backendRefs =
      ruleItem.backendRefItems?.reduce((backendAcc, backendItem) => {
        if (backendItem.jsonData.spec.status === ITEM_STATUS.DELETED) {
          return backendAcc;
        }

        const br: any = {
          name: backendItem.jsonData.spec.name,
          port: backendItem.jsonData.spec.port,
        };

        if (backendItem.jsonData.spec.group) {
          br.group = backendItem.jsonData.spec.group;
        }
        if (backendItem.jsonData.spec.weight) {
          br.weight = backendItem.jsonData.spec.weight;
        }

        backendAcc.push(br);
        return backendAcc;
      }, []) || [];

    if (matches.length > 0 || backendRefs.length > 0) {
      acc.push({ matches, backendRefs });
    }

    return acc;
  }, []);

  return routeItem.patch({ spec: { rules } });
}
```

### 7. 添加按钮组件

```typescript
function AddMatchPathButton({ afterConfirm, resName, routeItem }: any) {
  const { t } = useTranslation('kube-ovn-plugin');

  const fields: InputFieldConfig[] = [
    {
      id: 'type',
      inputType: 'select',
      label: t('Type'),
      required: true,
      defaultValue: 'PathPrefix',
    },
    {
      id: 'value',
      label: t('Value'),
      required: true,
      validation: value => {
        if (!value || (value as string).trim().length === 0) {
          return { isValid: false, message: 'Path value is required' };
        }
        const pathValue = value as string;
        if (!pathValue.startsWith('/')) {
          return { isValid: false, message: 'Path must start with /' };
        }
        return { isValid: true, message: '' };
      },
    },
  ];

  const handleConfirm = useCallback(
    (data: any) => {
      afterConfirm(data);
    },
    [afterConfirm]
  );

  return (
    <MultiRowFormEditorV2
      fields={fields}
      title={t('Add {{resName}}', { resName })}
      buttonLabel={resName}
      onConfirm={handleConfirm}
      behavior={{ minRows: 1, maxRows: 10 }}
    />
  );
}

function AddBackendRefButton({ afterConfirm, resName, routeItem }: any) {
  const { t } = useTranslation('kube-ovn-plugin');

  let vpcName = 'no-vpc';
  if (routeItem) {
    const gc = getJsonPathValueStr(routeItem, '.spec.gatewayClassName');
    if (gc?.startsWith('vpc-')) {
      const gcArr = gc.split('-');
      vpcName = `${gcArr[0]}-${gcArr[1]}`;
    }
  }

  const fields: InputFieldConfig[] = [
    {
      id: 'name',
      label: t('Backend Service'),
      required: true,
      inputType: 'selectFetch',
      FetchDataProvider: getBackendGroupDataProvider(vpcName),
    },
    {
      id: 'port',
      label: t('Backend Port'),
      required: true,
      defaultValue: 80,
      inputType: 'selectFetch',
      type: 'number',
      dependsOn: 'name',
    },
    {
      id: 'weight',
      label: t('Weight'),
      required: true,
      defaultValue: 100,
      type: 'number',
    },
  ];

  const handleConfirm = useCallback(
    (data: any) => {
      afterConfirm(data);
    },
    [afterConfirm]
  );

  return (
    <MultiRowFormEditorV2
      fields={fields}
      title={t('Add {{resName}}', { resName })}
      buttonLabel={resName}
      onConfirm={handleConfirm}
      behavior={{ minRows: 1, maxRows: 20 }}
    />
  );
}
```

### 8. 行操作组件

```typescript
export function matchPathActions(t: any): any[] {
  return [
    {
      id: 'Delete MatchPath',
      action: ({ item, closeMenu }: any) => (
        <ActionButton
          buttonStyle="menu"
          description={t('Delete')}
          icon="mdi:delete-variant"
          onClick={() => {
            const message = t('Are you sure you want to delete path match {{name}}?', {
              name: item.jsonData.spec.value,
            });
            if (confirm(message)) {
              deleteMatchPath(item);
              if (closeMenu) closeMenu();
            }
          }}
        />
      ),
    },
  ];
}

export function backendRefActions(t: any): any[] {
  return [
    {
      id: 'Delete BackendRef',
      action: ({ item, closeMenu }: any) => (
        <ActionButton
          buttonStyle="menu"
          description={t('Delete')}
          icon="mdi:delete-variant"
          onClick={() => {
            const message = t('Are you sure you want to delete backend ref {{name}}?', {
              name: item.jsonData.spec.name,
            });
            if (confirm(message)) {
              deleteBackendRef(item);
              if (closeMenu) closeMenu();
            }
          }}
        />
      ),
    },
  ];
}
```

### 9. 完整组件

```typescript
export function HttpRouteDetailsNew(props: { resource: any }) {
  const { resource } = props;
  const { t } = useTranslation('kube-ovn-plugin');

  const getRuleListDataFn = useCallback(
    (routeItem, changeDataFn) => getRuleList(routeItem, changeDataFn),
    []
  );

  const handleNewRules = useCallback((routeItem, ruleList, changeDataFn, startIndex) => {
    const ruleObjList = ruleList.map((rule, index) => {
      const ruleJson = JSON.parse(JSON.stringify(RuleJsonTemplate));
      ruleJson.metadata.name = `rule-${startIndex + index}`;
      ruleJson.spec.status = ITEM_STATUS.NEW;

      const ruleObj = new Rule(ruleJson);
      ruleObj.ruleItem = routeItem;
      ruleObj.changeDataFn = changeDataFn;
      ruleObj.matcheItems = [];
      ruleObj.backendRefItems = [];

      return ruleObj;
    });

    changeDataFn((prevData: Rule[]) => [...prevData, ...ruleObjList]);
  }, []);

  return (
    <Box sx={{ height: '100%' }}>
      <CRIProvider
        crdName="httproutes.gateway.networking.k8s.io"
        criName={getJsonPathValueStr(resource, '.spec.routename')}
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
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    props.onDelete?.(props.index);
                  }}
                >
                  <Icon icon="mdi:delete" />
                </IconButton>
              ),
            ]}
            ruleResName={t('Rules')}
            subObjectConfigs={[
              {
                key: 'matcheItems',
                label: t('Path Matches'),
                getTableListData: (ruleItem, changeDataFn) => ruleItem.matcheItems || [],
                newTableItems: newMatchPaths,
                itemsColumns: matchPathDisplayCols(t),
                addButton: props => <AddMatchPathButton {...props} resName={t('Path Match')} />,
                actions: matchPathActions(t),
              },
              {
                key: 'backendRefItems',
                label: t('Backend Refs'),
                getTableListData: (ruleItem, changeDataFn) => ruleItem.backendRefItems || [],
                newTableItems: newBackendRefs,
                itemsColumns: backendRefDisplayCols(t),
                addButton: props => <AddBackendRefButton {...props} resName={t('Backend Ref')} />,
                actions: backendRefActions(t),
              },
            ]}
            onSave={httpRouteRulesPatch}
            onReorder={(oldIndex, newIndex) => {
              console.log(`Rule ${oldIndex} moved to position ${newIndex}`);
            }}
          />
        )}
      </CRIProvider>
    </Box>
  );
}
```

---

## API 参考

### Props

| Prop                            | 类型                                                       | 必填 | 说明                             |
| ------------------------------- | ---------------------------------------------------------- | ---- | -------------------------------- |
| `item`                          | `KubeObject`                                               | ✅   | 父对象                           |
| `getRuleListData`               | `(item, changeDataFn) => Rule[]`                           | ✅   | 获取 Rule 列表                   |
| `subObjectConfigs`              | `SubObjectConfig[]`                                        | ✅   | 二级子对象配置                   |
| `onSave`                        | `(item, ruleItems) => Promise<void>`                       | ❌   | 保存回调（为 `null` 时只读模式） |
| `saveLabel`                     | `string`                                                   | ❌   | 保存按钮文本                     |
| `title`                         | `string`                                                   | ❌   | 对话框标题                       |
| `noDialog`                      | `boolean`                                                  | ❌   | 不渲染 Dialog（嵌入使用）        |
| `newRules`                      | `(parentItem, ruleList, changeDataFn, startIndex) => void` | ❌   | 批量添加 Rule                    |
| `addRuleButton`                 | `(props) => ReactNode`                                     | ❌   | 添加 Rule 按钮                   |
| `ruleActions`                   | `((props) => ReactNode)[]`                                 | ❌   | Rule 行操作按钮                  |
| `deleteMultipleRuleButtonProps` | `{ batchDeleteFn: (items) => void }`                       | ❌   | 批量删除 Rule 配置               |
| `ruleResName`                   | `string`                                                   | ❌   | Rule 资源名称                    |
| `onReorder`                     | `(oldIndex, newIndex) => void`                             | ❌   | Rule 排序回调                    |
| `onHasChanges`                  | `(hasChanges: boolean) => void`                            | ❌   | 未保存修改状态变化回调           |
| `open`                          | `boolean`                                                  | ❌   | Dialog 是否打开                  |
| `onClose`                       | `() => void`                                               | ❌   | Dialog 关闭回调                  |

### SubObjectConfig

```typescript
interface SubObjectConfig {
  key: string; // 子对象唯一标识
  label: string; // Tab 标签
  getTableListData: (ruleItem, changeDataFn) => any[]; // 获取子对象列表
  newTableItems: (ruleItem, list, changeDataFn, startIndex) => void; // 批量添加
  itemsColumns: Column[]; // 表格列配置
  addButton: (props) => JSX.Element; // 添加按钮
  actions?: any[]; // 行操作
  resName?: string; // 资源名称
}
```

---

## 参数简化说明

### `newRules` 参数

`newRules` 是一个用于批量添加 Rule 的回调函数。虽然函数签名包含 4 个参数，但组件内部会自动处理其他参数的传入。

**函数签名**：

```typescript
newRules?: (parentItem: any, ruleList: any[], changeDataFn: any, startIndex: number) => void
```

**组件内部实现**：

```typescript
const handleNewRules = useCallback(
  (ruleList: any[]) => {
    if (newRules) {
      newRules(item, ruleList, ruleChangeDataFn, ruleListData.length);
    }
  },
  [newRules, item, ruleChangeDataFn, ruleListData.length]
);
```

**使用方实现**：

```typescript
const handleNewRules = useCallback(
  (parentItem: any, ruleList: any[], changeDataFn: any, startIndex: number) => {
    const ruleObjList = ruleList.map((rule, index) => {
      const ruleObj = new Rule(new RuleJsonTemplate());
      ruleObj.jsonData.spec.status = ITEM_STATUS.NEW;
      ruleObj.matcheItems = [];
      ruleObj.backendRefItems = [];
      return ruleObj;
    });

    changeDataFn((prevData: Rule[]) => [...prevData, ...ruleObjList]);
  },
  []
);
```

---

## 注意事项

### Rule 操作限制

1. **批量操作**

   - 目前只支持单个 Rule 的添加和删除
   - 不支持批量删除 Rule

2. **删除逻辑**

   - 新建的 Rule (`status: new`) 直接从列表中移除
   - 已存在的 Rule (`status: available`/`modified`) 标记为 `deleted`

3. **函数组件形式**
   - `addRuleButton` 必须是函数组件：`(props) => <Component {...props} />`
   - `ruleActions` 必须是函数组件数组：`[(props) => <Component {...props} />]`
   - 不能使用 JSX 元素，否则会导致 React 错误 #130

### React 错误 #130

如果出现以下错误：

```
Error: Minified React error #130
```

**原因**：尝试将对象作为组件渲染

**解决方案**：

- 确保 `addRuleButton` 是函数组件
- 确保 `ruleActions` 是函数组件数组
- 不要使用 JSX 元素或对象数组

### 未保存修改检测 (onHasChanges)

`onHasChanges` 回调用于检测 Rule 列表中是否有未保存的修改，常用于防止用户在未保存时切换 Tab 或关闭页面。

**使用示例**：

```tsx
function MyComponent() {
  const [hasUnsavedChanges, setHasUnsavedChanges] = React.useState(false);

  const handleHasChanges = React.useCallback((hasChanges: boolean) => {
    setHasUnsavedChanges(hasChanges);
  }, []);

  // 在切换 Tab 或关闭页面前检查
  const handleTabChange = React.useCallback(() => {
    if (hasUnsavedChanges) {
      return confirm('有未保存的修改，确定要离开吗？');
    }
    return true;
  }, [hasUnsavedChanges]);

  return (
    <MultiLevelItemsDialog
      item={item}
      getRuleListData={getRules}
      subObjectConfigs={configs}
      onHasChanges={handleHasChanges}
      // ...其他 props
    />
  );
}
```

**检测逻辑**：

组件会检测 Rule 列表中是否有以下状态的 Rule：

- `status: 'new'` - 新添加的 Rule
- `status: 'modified'` - 已修改的 Rule
- `status: 'deleted'` - 已删除的 Rule

当存在以上任一状态的 Rule 时，`onHasChanges(true)` 会被调用；否则调用 `onHasChanges(false)`。

---

## 常见问题

### Q: 为什么 `addRuleButton` 不显示？

检查以下几点：

1. 确认传递的是函数组件，不是 JSX 元素
2. 确认不是只读模式（`onSave !== null`）
3. 检查 `addRuleButton` 组件是否正确渲染

### Q: 为什么删除按钮不显示？

检查以下几点：

1. 确认传递的是函数组件数组，不是对象数组
2. 确认不是只读模式
3. 确认 Rule 状态不是 `deleted`

### Q: 如何禁用排序功能？

设置 `onSave={null}` 进入只读模式，排序功能会自动禁用。

### Q: 排序按钮为什么不显示？

1. 检查是否处于只读模式（`onSave={null}`）
2. 检查 Rule 状态是否为 `deleted`

### Q: 排序后数据如何持久化？

排序操作只是调整内存中的数据顺序，需要点击保存按钮才会持久化到服务器。

### Q: 如何监听排序事件？

通过 `onReorder` 回调监听排序事件：

```tsx
onReorder={(oldIndex, newIndex) => {
  console.log(`Rule ${oldIndex} moved to ${newIndex}`);
}}
```

---

## 总结

`MultiLevelItemsDialog` 提供了一种灵活的方式来管理两层嵌套的子对象:

1. **双层架构**: Rule + 子对象,层次清晰
2. **状态传播**: 子对象修改自动触发 Rule 状态变更
3. **统一保存**: 所有变更延迟到保存时统一 patch
4. **UI 分离**: 左侧 Rule 列表,右侧 Tab 切换
5. **组件复用**: 复用 ItemsDialog 管理二级子对象
6. **按钮排序**: 简单直观的上移/下移按钮，无需第三方依赖
7. **防误删除**: 悬停显示删除按钮 + 二次确认 + 恢复机制
