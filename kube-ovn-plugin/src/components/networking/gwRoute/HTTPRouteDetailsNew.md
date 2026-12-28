# HTTPRoute Details New 设计文档

## 概述

`HttpRouteDetailsNew` 是使用 `MultiLevelItemsDialog` 组件实现的 HTTPRoute 详情页,用于管理 HTTPRoute 的两层嵌套子对象: rules[matches/backendRefs]。

**组件路径**: `src/components/networking/gwRoute/HttpRoute.tsx`
**实现方式**: 使用 `MultiLevelItemsDialog` 组件
**参考组件**: `MultiLevelItemsDialog`

---

## 设计目标

1. **两层嵌套管理**: 管理 HTTPRoute.rules → matches/backendRefs
2. **状态传播**: 子对象修改自动触发 Rule 状态变更
3. **统一保存**: 所有变更延迟到保存时统一 patch
4. **UI 分离**: 左侧 Rule 列表,右侧 Tab 切换子对象
5. **批量操作**: 支持 Rule 和子对象的批量添加、删除

---

## 架构设计

### 组件层次结构

```
HttpRouteDetailsNew (容器组件)
└── CRIProvider (资源提供器)
    └── MultiLevelItemsDialog (多级子对象 Dialog)
        ├── RuleList (左侧 Rule 列表)
        │   ├── Rule 1 [status]
        │   ├── Rule 2 [status]
        │   └── ...
        └── Tabs (右侧 Tab 导航)
            ├── Tab: Matches
            │   └── ItemsDialog (Matches 管理)
            └── Tab: BackendRefs
                └── ItemsDialog (BackendRefs 管理)
```

### 数据流

```
HTTPRoute (父对象)
    ↓
CRIProvider 提供 HTTPRoute 对象
    ↓
getRuleListData() → Rule 虚拟对象列表
    ↓
RuleList 显示 Rule 列表(带状态标签)
    ↓
选中 Rule 1
    ↓
ItemsDialog 显示 matches/backendRefs
    ↓
用户修改子对象
    ↓
createRuleChangeDataFn() 自动触发 Rule 状态 = modified
    ↓
点击保存 → httpRouteRulesPatch() → patch HTTPRoute
```

---

## 核心概念

### 1. 两层嵌套结构

```
HTTPRoute
└── spec.rules[] (一级子对象: Rule)
    ├── matches[] (二级子对象: MatchPath)
    │   └── path: { type, value }
    └── backendRefs[] (二级子对象: BackendRef)
        └── { group, kind, name, port, weight }
```

### 2. 状态标记体系

#### Rule 状态

| 状态        | 说明          | 触发条件           |
| ----------- | ------------- | ------------------ |
| `available` | 已存在的 Rule | 从 HTTPRoute 提取  |
| `new`       | 新创建的 Rule | 用户添加新 Rule    |
| `modified`  | 已修改的 Rule | 子对象被修改(自动) |
| `deleted`   | 已删除的 Rule | 用户删除 Rule      |

#### 子对象状态

| 状态        | 说明           | 触发条件         |
| ----------- | -------------- | ---------------- |
| `available` | 已存在的子对象 | 从 Rule 提取     |
| `new`       | 新创建的子对象 | 用户添加新子对象 |
| `deleted`   | 已删除的子对象 | 用户删除子对象   |

### 3. 状态传播机制

```typescript
// 用户修改 Rule 1 的 matches
newMatchPaths(item, data, changeDataFn, 0);
    ↓
changeDataFn 实际上是 createRuleChangeDataFn('matcheItems')
    ↓
更新 Rule.matcheItems
    ↓
自动标记 Rule.status = 'modified'
    ↓
更新 Rule 列表,触发 UI 渲染
```

---

## 实现细节

### 1. Rule 虚拟对象

```typescript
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

export class Rule extends KubeObject<RuleInterface> {
  static readonly isNamespaced = false;
  static readonly isScalable = false;
  static readonly apiName = 'rules';
  changeDataFn = null;
  ruleItem: any;
  matcheItems: any[]; // MatchPath 列表
  backendRefItems: any[]; // BackendRef 列表

  async getAuthorization() {
    return Promise.resolve({});
  }

  isEqual(a: Rule) {
    return a.jsonData.metadata.name === this.jsonData.metadata.name;
  }
}
```

### 2. 获取 Rule 列表

```typescript
function getRuleList(routeItem, changeDataFn, status = 'available') {
  if (!routeItem) {
    return [];
  }

  const routeName = routeItem.metadata.name;
  const rulesData = getJsonPathValue(routeItem, '.spec.rules');

  if (!rulesData || !Array.isArray(rulesData) || rulesData.length === 0) {
    return [];
  }

  return rulesData.map((ruleData, index) => {
    // 处理 ruleData 可能是嵌套数组的情况
    // KubeObject 的 jsonData 可能产生 [[{...}]] 结构
    let actualRuleData = ruleData;
    if (Array.isArray(ruleData) && ruleData.length > 0) {
      actualRuleData = ruleData[0];
    }

    const ruleJson = JSON.parse(JSON.stringify(RuleJsonTemplate));
    ruleJson.metadata.name = routeName + '-rule-' + index;
    ruleJson.spec.status = status;

    const ruleObj = new Rule(ruleJson);
    ruleObj.ruleItem = routeItem;
    ruleObj.changeDataFn = changeDataFn;

    // 提取 matches 和 backendRefs
    ruleObj.matcheItems = getMatchList(ruleObj, actualRuleData?.matches || [], changeDataFn);
    ruleObj.backendRefItems = getBackendRefList(
      ruleObj,
      actualRuleData?.backendRefs || [],
      changeDataFn
    );

    return ruleObj;
  });
}
```

**注意**: 由于 KubeObject 的 `jsonData` 结构特性，`getJsonPathValue` 可能返回嵌套数组，需要先解包。

### 3. 批量添加 Rule

```typescript
function newRules(routeItem, ruleList, changeDataFn, startIndex) {
  // ruleList 格式: [{}, ...] 空对象即可
  const ruleObjList = ruleList.map((rule, index) => {
    const ruleJson = JSON.parse(JSON.stringify(RuleJsonTemplate));
    const routeName = routeItem.metadata.name || 'route';
    ruleJson.metadata.name = routeName + '-rule-' + (startIndex + index);
    ruleJson.spec.status = RULE_ITEM_STATUS.NEW;

    const ruleObj = new Rule(ruleJson);
    ruleObj.ruleItem = routeItem;
    ruleObj.changeDataFn = changeDataFn;
    ruleObj.matcheItems = []; // 初始为空
    ruleObj.backendRefItems = []; // 初始为空

    return ruleObj;
  });

  changeDataFn((prevData: Rule[]) => [...prevData, ...ruleObjList]);
}
```

### 4. 删除 Rule

```typescript
function deleteRule(ruleItem) {
  ruleItem.jsonData.spec.status = RULE_ITEM_STATUS.DELETED;
  if (ruleItem.changeDataFn) {
    ruleItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(ruleItem) ? ruleItem : item))
    );
  }
}
```

### 5. 统一保存

```typescript
async function httpRouteRulesPatch(routeItem, ruleItems) {
  // 过滤并构建 rules
  const rules = ruleItems.reduce((acc, ruleItem) => {
    // 跳过已删除的 rule
    if (ruleItem.jsonData.spec.status === RULE_ITEM_STATUS.DELETED) {
      return acc;
    }

    // 构建 matches
    const matches =
      ruleItem.matcheItems?.reduce((matchAcc, matchItem) => {
        // 跳过已删除的 match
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

    // 构建 backendRefs
    const backendRefs =
      ruleItem.backendRefItems?.reduce((backendAcc, backendItem) => {
        // 跳过已删除的 backendRef
        if (backendItem.jsonData.spec.status === ITEM_STATUS.DELETED) {
          return backendAcc;
        }

        const br: any = {
          name: backendItem.jsonData.spec.name,
          port: backendItem.jsonData.spec.port,
        };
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

  // 一次 patch 整个 rules 数组
  return routeItem.patch({ spec: { rules } });
}
```

---

## 组件配置

### 1. MultiLevelItemsDialog 配置

```typescript
<MultiLevelItemsDialog
  noDialog
  item={item}
  open
  saveLabel={t('Apply')}
  title={t('Edit Rules')}
  getRuleListData={getRuleListDataFn}
  newRules={handleNewRules}
  addRuleButton={<AddRuleButton resName={t('Rule')} />}
  ruleActions={ruleActions(t)}
  deleteMultipleRuleButtonProps={deleteMultipleRuleButtonProps}
  ruleResName={t('Rules')}
  subObjectConfigs={[
    {
      key: 'matcheItems',
      label: t('Path Matches'),
      getTableListData: (ruleItem, changeDataFn) => [],
      newTableItems: newMatchPaths,
      itemsColumns: matchPathDisplayCols(t),
      addButton: <AddMatchPathButton resName={t('Path Match')} routeItem={item} />,
      actions: matchPathActions(t),
      deleteMultipleButtonProps: deleteMultipleMatchPathsButtonProps,
    },
    {
      key: 'backendRefItems',
      label: t('Backend References'),
      getTableListData: (ruleItem, changeDataFn) => [],
      newTableItems: newBackendRefs,
      itemsColumns: backendRefDisplayCols(t),
      addButton: <AddBackendRefButton resName={t('Backend Ref')} routeItem={item} />,
      actions: backendRefActions(t),
      deleteMultipleButtonProps: deleteMultipleBackendRefsButtonProps,
    },
  ]}
  onSave={httpRouteRulesPatch}
/>
```

### 2. Matches 配置

| 配置项                      | 值                                    | 说明                                       |
| --------------------------- | ------------------------------------- | ------------------------------------------ |
| `key`                       | `matcheItems`                         | Rule 对象中的属性名                        |
| `label`                     | `Path Matches`                        | Tab 显示名称                               |
| `getTableListData`          | `() => []`                            | 实际数据通过 `createRuleChangeDataFn` 获取 |
| `newTableItems`             | `newMatchPaths`                       | 批量添加方法                               |
| `itemsColumns`              | `matchPathDisplayCols(t)`             | 列配置                                     |
| `addButton`                 | `AddMatchPathButton`                  | 添加按钮组件                               |
| `actions`                   | `matchPathActions(t)`                 | 行操作按钮                                 |
| `deleteMultipleButtonProps` | `{ batchDeleteFn: deleteMatchPaths }` | 批量删除配置                               |

### 3. BackendRefs 配置

| 配置项                      | 值                                     | 说明                                       |
| --------------------------- | -------------------------------------- | ------------------------------------------ |
| `key`                       | `backendRefItems`                      | Rule 对象中的属性名                        |
| `label`                     | `Backend References`                   | Tab 显示名称                               |
| `getTableListData`          | `() => []`                             | 实际数据通过 `createRuleChangeDataFn` 获取 |
| `newTableItems`             | `newBackendRefs`                       | 批量添加方法                               |
| `itemsColumns`              | `backendRefDisplayCols(t)`             | 列配置                                     |
| `addButton`                 | `AddBackendRefButton`                  | 添加按钮组件                               |
| `actions`                   | `backendRefActions(t)`                 | 行操作按钮                                 |
| `deleteMultipleButtonProps` | `{ batchDeleteFn: deleteBackendRefs }` | 批量删除配置                               |

---

## UI 布局

### 左侧 Rule 列表

```
┌─────────────────────┐
│ Rules               │
├─────────────────────┤
│ Rule 1  [modified]  │ ← 选中状态,高亮显示
│ Rule 2  [new]       │
│ Rule 3  [deleted]   │
│ Rule 4              │
└─────────────────────┘
```

**状态标签颜色**:

- `available`: 默认灰色
- `new`: 绿色
- `modified`: 橙色
- `deleted`: 红色

### 右侧 Tab 内容

```
┌─────────────────────────────────────────────────────┐
│ Matches  |  BackendRefs                            │
├─────────────────────────────────────────────────────┤
│                                                     │
│  Matches 表格                                        │
│  ┌───────────────────────────────────────────────┐  │
│  │ Type        │ Value    │ Status    │ Actions  │  │
│  ├───────────────────────────────────────────────┤  │
│  │ PathPrefix  │ /api     │ available │ Delete   │  │
│  │ Exact       │ /health  │ new       │ Delete   │  │
│  └───────────────────────────────────────────────┘  │
│                                                     │
│  [Add Path Match]                                   │
└─────────────────────────────────────────────────────┘
```

---

## 使用场景

### 场景 1: 添加新的 Match

```
1. 用户选择 Rule 1
2. 切换到 Matches Tab
3. 点击 "Add Path Match"
4. 填写表单: Type = PathPrefix, Value = /api
5. 点击确认
6. Match 添加到 Rule 1.matcheItems
7. Rule 1 状态自动变为 modified
```

### 场景 2: 删除 BackendRef

```
1. 用户选择 Rule 1
2. 切换到 BackendRefs Tab
3. 点击某行的 Delete 按钮
4. 确认删除
5. BackendRef 状态变为 deleted
6. Rule 1 状态自动变为 modified
```

### 场景 3: 统一保存

```
1. 用户修改多个 Rule 的子对象
2. 点击 "Apply" 按钮
3. httpRouteRulesPatch() 执行:
   - 过滤掉 deleted 的 Rule 和子对象
   - 构建 rules 数组
   - 一次 patch HTTPRoute
4. UI 刷新,状态重置为 available
```

---

## 性能优化

### 1. useCallback 缓存

```typescript
const getRuleListDataFn = useCallback((routeItem, changeDataFn) => {
  return getRuleList(routeItem, changeDataFn);
}, []);

const handleNewRules = useCallback((routeItem, ruleList, changeDataFn, startIndex) => {
  newRules(routeItem, ruleList, changeDataFn, startIndex);
}, []);

const deleteMultipleMatchPathsButtonProps = useMemo(() => {
  return {
    batchDeleteFn: deleteMatchPaths,
  };
}, []);
```

### 2. 批量删除优化

```typescript
// 批量删除时一次性更新数据
function deleteRules(ruleItems) {
  if (!ruleItems || ruleItems.length === 0) return;

  ruleItems.forEach(ruleItem => {
    ruleItem.jsonData.spec.status = RULE_ITEM_STATUS.DELETED;
  });

  const firstItem = ruleItems[0];
  if (firstItem?.changeDataFn) {
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        const matchItem = ruleItems.find(delItem => delItem.isEqual(item));
        return matchItem ? matchItem : item;
      })
    );
  }
}
```

### 3. 统一保存优化

```typescript
// 一次 patch 而不是多次 patch
return routeItem.patch({ spec: { rules } });
```

### 4. 动态 Key 优化 (实时更新)

为了解决切换 Rule 和子对象数据变化时不更新的问题,组件使用动态 `key` 机制:

```typescript
// 生成动态 key,基于 selectedRuleIndex 和子对象数据变化
const subObjectDataKey = useMemo(() => {
  if (selectedRuleIndex === null) return `${config.key}-empty`;
  const rule = ruleListData[selectedRuleIndex];
  if (!rule) return `${config.key}-empty`;

  const currentSubObjectData = rule[config.key] || [];
  // 使用子对象数量和状态生成签名,确保能检测到添加/删除操作
  const newCount = currentSubObjectData.filter(
    (item: any) => item.jsonData?.spec?.status === 'new'
  ).length;
  const deletedCount = currentSubObjectData.filter(
    (item: any) => item.jsonData?.spec?.status === 'deleted'
  ).length;

  return `${config.key}-${selectedRuleIndex}-${currentSubObjectData.length}-${newCount}-${deletedCount}`;
}, [selectedRuleIndex, ruleListData, config.key]);

// 使用动态 key
<ItemsDialog
  key={subObjectDataKey}
  // ... 其他 props
/>;
```

**设计原理**:

- `key` 属性是 React 识别组件身份的关键
- 当 `key` 变化时,React 会卸载旧组件并创建新组件,而不是复用
- 动态 `key` 基于 `selectedRuleIndex` 和子对象数据状态生成
- 切换 Rule 或子对象数据变化时,`key` 变化 → ItemsDialog 重新创建 → 显示最新数据

**解决的问题**:

1. **切换 Rule 不更新**: `selectedRuleIndex` 变化 → `key` 变化 → ItemsDialog 重新创建
2. **添加/删除子对象不更新**: 子对象数据变化 → `key` 变化 → ItemsDialog 重新创建

---

## 扩展性

### 1. 添加更多子对象类型

可以通过在 `subObjectConfigs` 中添加新的配置来支持更多子对象类型:

```typescript
subObjectConfigs={[
  {
    key: 'matcheItems',
    label: t('Path Matches'),
    // ...
  },
  {
    key: 'backendRefItems',
    label: t('Backend References'),
    // ...
  },
  {
    key: 'filters',  // 新增
    label: t('Filters'),
    getTableListData: (ruleItem, changeDataFn) => [],
    newTableItems: newFilters,
    itemsColumns: filterColumns,
    addButton: <AddFilterButton />,
    actions: filterActions,
    deleteMultipleButtonProps: { batchDeleteFn: deleteFilters },
  },
]}
```

### 2. 自定义 Rule 显示

可以通过 `ruleColumns` 自定义 Rule 列表的列配置:

```typescript
ruleColumns={[
  {
    header: 'Name',
    accessorKey: 'name',
    cell: (props) => props.row.jsonData.metadata.name,
  },
  {
    header: 'Matches Count',
    accessorKey: 'matchesCount',
    cell: (props) => props.row.matcheItems?.length || 0,
  },
  {
    header: 'Backends Count',
    accessorKey: 'backendsCount',
    cell: (props) => props.row.backendRefItems?.length || 0,
  },
]}
```

### 3. 添加 Rule 复制功能

```typescript
const ruleActions = [
  {
    id: 'Duplicate Rule',
    action: ({ item, closeMenu }: any) => (
      <ActionButton
        buttonStyle="menu"
        description={t('Duplicate')}
        icon="mdi:content-copy"
        onClick={() => {
          duplicateRule(item);
          if (closeMenu) {
            closeMenu();
          }
        }}
      />
    ),
  },
  // ... 其他操作
];
```

---

## 测试场景

### 1. 基本功能测试

- [ ] 查看 Rule 列表
- [ ] 选择 Rule
- [ ] 切换 Tab
- [ ] 添加 Match
- [ ] 添加 BackendRef
- [ ] 删除 Match
- [ ] 删除 BackendRef
- [ ] 保存变更

### 2. 状态传播测试

- [ ] 修改子对象后 Rule 状态自动变为 modified
- [ ] 新建 Rule 状态为 new
- [ ] 删除 Rule 状态为 deleted

### 3. 实时更新测试

- [ ] **切换 Rule 后右侧内容立即更新** (修复前问题: 需要手动切换 Tab 才能看到新数据)
- [ ] **添加子对象后表格立即显示新数据** (修复前问题: 需要退出再进入才能看到)
- [ ] **删除子对象后表格立即移除删除项** (修复前问题: 需要退出再进入才能看到)
- [ ] 编辑子对象后表格立即显示修改后数据

**测试方法**:

1. 切换 Rule 后立即观察右侧内容是否更新
2. 添加子对象后立即观察表格是否显示新数据
3. 删除子对象后立即观察表格是否移除删除项
4. 编辑子对象后立即观察表格是否显示修改后数据

### 4. 批量操作测试

- [ ] 批量添加 Rule
- [ ] 批量删除 Rule
- [ ] 批量添加 Match
- [ ] 批量删除 Match
- [ ] 批量添加 BackendRef
- [ ] 批量删除 BackendRef

### 5. 保存测试

- [ ] 保存单个 Rule 的变更
- [ ] 保存多个 Rule 的变更
- [ ] 保存后状态重置为 available
- [ ] 保存失败时显示错误

---

## 常见问题

### 1. 为什么 Rule 的 getTableListData 返回空数组?

答: 因为子对象的实际数据存储在 Rule 对象的 `matcheItems` 和 `backendRefItems` 属性中,`MultiLevelItemsDialog` 会通过 `createRuleChangeDataFn` 自动获取这些数据。

### 2. 为什么修改子对象后 Rule 状态自动变为 modified?

答: 这是通过 `createRuleChangeDataFn` 实现的状态传播机制。当子对象被修改时,`createRuleChangeDataFn` 会自动检查 Rule 的状态,如果不是 `new` 则标记为 `modified`。

### 3. 如何添加 Rule 的初始 matches/backendRefs?

答: 根据需求设计,新建 Rule 时不需要配置初始的 matches/backendRefs。如果需要,可以在 `newRules` 函数中添加初始数据:

```typescript
ruleObj.matcheItems = [
  {
    jsonData: {
      spec: {
        type: 'PathPrefix',
        value: '/',
        status: 'available',
      },
    },
  },
];
```

### 4. 为什么使用 noDialog 模式?

答: 因为 `HttpRouteDetailsNew` 是嵌入在详情页中的组件,不需要 Dialog 包装。如果需要弹出 Dialog,可以去掉 `noDialog` 属性。

### 5. 切换 Rule 后右侧内容不更新怎么办?

**问题表现**: 从 Rule 1 切换到 Rule 2 后,右侧显示的还是 Rule 1 的子对象内容。

**解决方案**: 组件已内置动态 `key` 机制,会自动处理。如果仍有问题,检查:

1. `selectedRuleIndex` 是否正确更新
2. `ruleListData` 是否包含正确数据
3. 是否有其他代码错误阻止了状态更新

### 6. 添加/删除子对象后需要手动刷新怎么办?

**问题表现**: 添加或删除子对象后,表格显示的还是旧数据,需要切换 Tab 才能看到更新。

**解决方案**: 组件已内置动态 `key` 机制,会自动处理。动态 `key` 基于以下因素生成:

- `selectedRuleIndex`: 当前选中的 Rule 索引
- 子对象数量
- 子对象状态统计(`new`/`deleted` 计数)

这些因素变化时,`key` 会自动变化,强制 ItemsDialog 重新创建并加载最新数据。

---

## 依赖关系

`HttpRouteDetailsNew` 依赖以下组件和文档:

| 组件/文档                        | 说明                   |
| -------------------------------- | ---------------------- |
| `MultiLevelItemsDialog`          | 多级子对象 Dialog 组件 |
| `MultiLevelItemsDialogDesign.md` | 设计文档               |
| `MultiLevelItemsDialogUsage.md`  | 使用示例               |
| `ItemsDialog`                    | 一层子对象管理组件     |
| `MultiRowFormEditorV2`           | 批量新建表单编辑器     |
| `CRIProvider`                    | 资源提供器             |

---

## 总结

`HttpRouteDetailsNew` 通过以下设计实现了 HTTPRoute 两层嵌套子对象的高效管理:

1. **双层架构**: Rule + 子对象,层次清晰
2. **状态传播**: 子对象修改自动触发 Rule 状态变更
3. **统一保存**: 所有变更延迟到保存时统一 patch
4. **UI 分离**: 左侧 Rule 列表,右侧 Tab 切换
5. **批量操作**: 支持各种批量操作

这种设计既简化了多层嵌套子对象的管理,又保持了代码的可维护性和扩展性。
