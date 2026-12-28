# ItemsDialog 设计与原理

## 概述

`ItemsDialog` 是一个用于处理 Kubernetes 资源中**一层嵌套子对象**的 Dialog 组件。它将子对象抽象为虚拟的 KubeObject 进行管理,提供增删改查功能,最终通过父对象的 `patch` 方法将变更应用到集群。

**核心特点**:

- 只处理一层子对象的提取、显示和操作
- 子对象是虚拟的 KubeObject,不真实存在于集群中
- 通过 `status` 字段标记子对象状态(`available`/`new`/`deleted`)
- 最终通过父对象的 `patch` 方法应用修改

---

## 设计目标

1. **简化子对象管理**: 将复杂的嵌套对象管理抽象为虚拟 KubeObject,复用 Headlamp 的资源列表能力
2. **状态标记机制**: 使用 `status` 字段跟踪子对象的变更状态,延迟应用到父对象
3. **行操作支持**: 提供删除、编辑等操作,支持单行和批量操作
4. **批量新建**: 集成 `MultiRowFormEditorV2` 实现批量创建子对象
5. **组件复用**: 基于 `ResourceListView` 和 `ResourceTable` 构建复用现有 UI 组件

---

## 架构设计

### 组件层次结构

```
ItemsDialog (Dialog 包装)
├── ResourceListView (资源列表容器)
│   └── ResourceTable (表格)
│       ├── 行操作按钮(删除/编辑)
│       └── 批量操作(批量删除)
└── DialogActions (保存/取消)
```

### 数据流

```
父对象(item)
    ↓
getTableListData() → 虚拟子对象列表
    ↓
ResourceListView → 显示子对象
    ↓
用户操作(添加/删除/编辑)
    ↓
更新 status 字段 + changeDataFn
    ↓
onSave() → patch 父对象 → 集群
```

### 组件职责

| 组件                   | 职责                              |
| ---------------------- | --------------------------------- |
| `ItemsDialog`          | Dialog 包装、状态管理、保存逻辑   |
| `ResourceListView`     | 资源列表容器,提供头部、筛选等功能 |
| `ResourceTable`        | 表格渲染,支持行操作、批量选择     |
| `MultiRowFormEditorV2` | 批量新建子对象的表单编辑器        |

---

## 核心概念

### 1. 虚拟子对象 (Virtual SubObject)

虚拟子对象是包装在父对象字段中的嵌套对象,被抽象为类似 KubeObject 的结构。它是 ItemsDialog 组件的核心数据抽象,必须严格遵循以下接口规范:

```typescript
interface VirtualSubObject {
  // 核心数据:包含子对象的实际数据和状态
  jsonData: {
    spec: {
      // 子对象的实际字段(如 name, protocol, port 等)
      [key: string]: any;

      // 【必须】状态标记,用于跟踪子对象的变更状态
      status: 'available' | 'new' | 'deleted';
    };
    // 其他元数据(可选)
    [key: string]: any;
  };

  // 【必须】数据更新回调,用于触发 UI 更新
  changeDataFn?: (updater: (prev: VirtualSubObject[]) => VirtualSubObject[]) => void;

  // 【必须】对象比较方法,用于识别同一对象
  isEqual: (other: VirtualSubObject) => boolean;
}
```

#### 实现要求

1. **jsonData 必须包含 status 字段**

   - `available`: 已存在的子对象(从父对象提取)
   - `new`: 新创建的子对象
   - `deleted`: 标记为删除的子对象

2. **changeDataFn 必须正确传递**

   - 在 `getTableListData` 中创建子对象时传入 `changeDataFn`
   - 在所有状态变更操作中调用 `changeDataFn` 触发更新

3. **isEqual 方法必须正确实现**
   - 使用子对象的唯一标识字段(如 name)进行比较
   - 确保能够准确识别同一对象

#### 示例实现

```typescript
function createVirtualSubObject(
  data: any,
  changeDataFn: (updater: (prev: VirtualSubObject[]) => VirtualSubObject[]) => void,
  status: string = 'available'
): VirtualSubObject {
  return {
    jsonData: {
      spec: {
        ...data,
        status, // 必须包含 status 字段
      },
    },
    changeDataFn, // 必须传入 changeDataFn
    isEqual(other: VirtualSubObject) {
      // 使用唯一标识字段比较(如 name)
      return this.jsonData.spec.name === other.jsonData.spec.name;
    },
  };
}
```

### 2. 状态标记 (Status Marking)

| 状态        | 说明                       |
| ----------- | -------------------------- |
| `available` | 已存在的子对象(来自父对象) |
| `new`       | 新创建的子对象             |
| `deleted`   | 标记为删除的子对象         |

### 3. 变更应用机制

通过父对象的 `patch` 方法应用修改,`listenersPatch` 示例:

```typescript
function listenersPatch(gatewayItem, listenerItems) {
  // 过滤掉已删除的子对象
  const listeners = listenerItems.reduce((acc, listenerItem) => {
    if (listenerItem.jsonData.spec.status !== LISTENER_STATUS.DELETED) {
      acc.push({
        name: listenerItem.jsonData.spec.name,
        protocol: listenerItem.jsonData.spec.protocol,
        port: listenerItem.jsonData.spec.port,
      });
    }
    return acc;
  }, []);

  // patch 父对象
  return gatewayItem.patch({ spec: { listeners } });
}
```

---

## Props 详细说明

```typescript
export interface ItemsDialogProps extends DialogProps {
  // 核心数据
  item: KubeObjectIsh | object | object[] | string | null;

  // 数据处理
  getTableListData?: ((item: any, changeDataFn: any) => any[]) | null;
  newTableItems?: (...arg: any[]) => void;
  onSave?: ((...args: any[]) => void) | 'default' | null;

  // 显示配置
  itemsColumns?: any;
  resName?: string;
  title?: string;
  saveLabel?: string;

  // 添加按钮
  addButton?: any;

  // 行操作配置
  enableRowActions?: boolean; // 是否启用行操作(默认 true)
  enableRowSelection?: boolean; // 是否启用行选择(默认 true)
  noRowDefaultActions?: boolean; // 是否禁用默认行操作
  deleteMultipleButtonProps?: any; // 批量删除按钮配置
  actions?: any; // 自定义行操作按钮

  // 其他
  allowToHideManagedFields?: boolean;
  errorMessage?: string;
  noDialog?: boolean;
}
```

### 核心参数说明

#### `item`

真实的 Kubernetes 资源对象(父对象),类型可以是:

- `KubeObjectIsh`: 标准 Kubernetes 对象
- `object`: 普通对象
- `object[]`: 对象数组
- `string`: 字符串标识
- `null`: 加载状态

#### `getTableListData`

从父对象提取子对象列表的函数:

```typescript
function getTableListData(item: KubeObjectIsh, changeDataFn: Function): VirtualSubObject[] {
  const listeners = item.spec.listeners || [];
  return listeners.map(listener => ({
    jsonData: {
      spec: {
        ...listener,
        status: LISTENER_STATUS.AVAILABLE,
      },
    },
    changeDataFn,
    isEqual: other => other.jsonData.spec.name === this.jsonData.spec.name,
  }));
}
```

#### `newTableItems`

批量新建子对象的方法,由 `MultiRowFormEditorV2` 的 `afterConfirm` 回调触发:

```typescript
function newTableItems(gatewayItem, listenerList, changeDataFn, startIndex) {
  // listenerList 格式: [{ name: 'gwl-xxx', protocol: 'HTTP', port: 9090 }, ...]
  const listenerObjList = getListenerList({
    gatewayItem,
    listenerList,
    changeDataFn,
    startIndex,
    status: LISTENER_STATUS.NEW,
  });
  changeDataFn((prevData: Listener[]) => [...prevData, ...listenerObjList]);
}
```

#### `onSave`

保存/应用更改的方法,通常调用父对象的 `patch`:

```typescript
function onSave(gatewayItem, listenerItems) {
  return listenersPatch(gatewayItem, listenerItems);
}
```

#### `itemsColumns`

子对象的显示列配置,用于 `ResourceTable`:

```typescript
const itemsColumns = [
  {
    header: 'Name',
    accessorKey: 'name',
    cell: props => props.row.jsonData.spec.name,
  },
  {
    header: 'Protocol',
    accessorKey: 'protocol',
    cell: props => props.row.jsonData.spec.protocol,
  },
  {
    header: 'Port',
    accessorKey: 'port',
    cell: props => props.row.jsonData.spec.port,
  },
];
```

#### `addButton`

添加按钮组件,通常使用 `MultiRowFormEditorV2`:

```tsx
<MultiRowFormEditorV2 afterConfirm={afterConfirm} resName={resName} buttonLabel="Add Listener" />
```

#### `enableRowActions` / `enableRowSelection`

控制行操作和行选择:

- `enableRowActions = true`: 显示每行的操作按钮
- `enableRowSelection = true`: 启用批量选择,显示复选框

#### `noRowDefaultActions`

禁用默认行操作,用于自定义操作按钮:

```tsx
<ItemsDialog
  noRowDefaultActions={true}
  actions={[
    {
      icon: 'mdi:pencil',
      label: 'Edit',
      onClick: item => editListener(item),
    },
    {
      icon: 'mdi:delete',
      label: 'Delete',
      onClick: item => deleteListener(item),
    },
  ]}
/>
```

---

## 行操作功能

### 支持的操作类型

| 操作     | 说明                | 优先级   |
| -------- | ------------------- | -------- |
| **删除** | 单个/批量删除子对象 | 核心     |
| **编辑** | 修改子对象属性      | 后期扩展 |

### 删除操作实现

#### 单行删除

```typescript
function deleteListener(listenerItem) {
  // 1. 标记子对象状态为 deleted
  listenerItem.jsonData.spec.status = LISTENER_STATUS.DELETED;

  // 2. 触发数据更新
  if (listenerItem.changeDataFn) {
    listenerItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(listenerItem) ? listenerItem : item))
    );
  }
}
```

#### 批量删除

```typescript
function deleteListeners(listenerItems) {
  if (!listenerItems || listenerItems.length === 0) {
    return;
  }

  // 1. 批量标记状态为 deleted
  listenerItems.forEach(listenerItem => {
    listenerItem.jsonData.spec.status = LISTENER_STATUS.DELETED;
  });

  // 2. 一次性更新数据(性能优化)
  const firstItem = listenerItems[0];
  if (firstItem && firstItem.changeDataFn) {
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        const matchItem = listenerItems.find(deleteItem => deleteItem.isEqual(item));
        return matchItem ? matchItem : item;
      })
    );
  }
}
```

**实现要求**:

- 检查输入数组是否为空
- 批量标记所有子对象状态为 `deleted`
- 使用第一个子对象的 `changeDataFn` 一次性更新所有数据(性能优化)
- 使用 `isEqual` 方法正确匹配要删除的对象

### 编辑操作(扩展设计)

```typescript
function editListener(listenerItem, newData) {
  // 更新子对象数据
  Object.assign(listenerItem.jsonData.spec, newData);

  // 触发更新
  if (listenerItem.changeDataFn) {
    listenerItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(listenerItem) ? listenerItem : item))
    );
  }
}
```

**实现要求**:

- 使用 `Object.assign` 或展开运算符更新子对象数据
- 调用 `changeDataFn` 触发 UI 更新
- 使用 `isEqual` 方法正确匹配要更新的对象

---

## 子对象方法模式

以 Gateway Listener 为例,标准方法模式。所有方法必须遵循以下实现规范:

### 方法实现规范

1. **getTableListData**: 从父对象提取子对象,创建虚拟子对象列表
2. **newTableItems**: 批量新建子对象,标记状态为 `new`
3. **deleteXxx / deleteXxxs**: 删除单个或批量子对象,标记状态为 `deleted`
4. **xxxPatch**: 将虚拟子对象变更应用到父对象,过滤 `deleted` 状态的对象

### 1. 获取子对象列表

**功能**: 从父对象中提取子对象数据,创建虚拟子对象列表

```typescript
function getListeners(gatewayItem, changeDataFn) {
  const listeners = gatewayItem.spec.listeners || [];
  return listeners.map(listener => createListenerObject(listener, changeDataFn));
}
```

**实现要求**:

- 从父对象的嵌套字段中提取子对象数据(如 `item.spec.listeners`)
- 处理空数组或 undefined 的情况
- 为每个子对象创建虚拟对象,状态标记为 `available`
- 传入 `changeDataFn` 回调函数
- 返回虚拟子对象数组

### 2. 批量新建子对象

**功能**: 接收表单数据,创建新的虚拟子对象并添加到列表

```typescript
function newListeners(gatewayItem, listenerList, changeDataFn, startIndex) {
  const listenerObjList = getListenerList({
    gatewayItem,
    listenerList,
    changeDataFn,
    startIndex,
    status: LISTENER_STATUS.NEW,
  });
  changeDataFn((prevData: Listener[]) => [...prevData, ...listenerObjList]);
}
```

**实现要求**:

- 接收表单数据数组(`listenerList`)
- 为每个数据项创建虚拟对象,状态标记为 `new`
- 调用 `changeDataFn` 将新对象追加到现有列表
- 使用展开运算符合并新旧数组(`[...prevData, ...newData]`)

### 3. 删除子对象

**功能**: 标记子对象为已删除状态,触发 UI 更新

```typescript
function deleteListener(listenerItem) {
  listenerItem.jsonData.spec.status = LISTENER_STATUS.DELETED;
  if (listenerItem.changeDataFn) {
    listenerItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(listenerItem) ? listenerItem : item))
    );
  }
}
```

**实现要求**:

- 将子对象的 `status` 标记为 `deleted`
- 调用 `changeDataFn` 触发更新
- 使用 `isEqual` 方法正确匹配要删除的对象
- 通过 `map` 返回新数组,保持不可变性

### 4. 应用修改

**功能**: 将虚拟子对象的变更应用到父对象

```typescript
function listenersPatch(gatewayItem, listenerItems) {
  const listeners = listenerItems.reduce((acc, listenerItem) => {
    if (listenerItem.jsonData.spec.status !== LISTENER_STATUS.DELETED) {
      acc.push({
        name: listenerItem.jsonData.spec.name,
        protocol: listenerItem.jsonData.spec.protocol,
        port: listenerItem.jsonData.spec.port,
      });
    }
    return acc;
  }, []);

  return gatewayItem.patch({ spec: { listeners } });
}
```

**实现要求**:

- 过滤掉状态为 `deleted` 的子对象
- 提取子对象的实际数据字段(不包含 `status`)
- 构造 patch 数据结构,更新父对象的嵌套字段
- 调用父对象的 `patch` 方法应用更改
- 返回 patch Promise

---

## 配套组件

### MultiRowFormEditorV2

用于批量新建子对象的表单编辑器:

**设计文档**: `MultiRowFormEditorV2Design.md`
**使用示例**: `MultiRowFormEditorV2Usage.md`

**核心依赖**:

- `MultiRowForm`: 多行表单核心组件
  - 设计文档: `MultiRowForm.md`
  - 使用示例: `MultiRowFormUsage.md`

### ResourceListView

资源列表容器组件:

**职责**:

- 提供 SectionBox 包装
- 显示标题和侧边操作按钮
- 集成 ResourceTable
- 支持筛选、分页等功能

### ResourceTable

底层表格组件:

**职责**:

- 表格渲染
- 行操作支持
- 批量选择
- 列配置

---

## 状态管理

### 1. 表格数据状态

```typescript
const [tableData, setTableData] = React.useState([]);
const tableDataRef = React.useRef(tableData);
const originalTableDataRef = React.useRef(getJsonListData([]));
```

### 2. 数据更新机制

```typescript
// 通过 changeDataFn 更新数据
function updateData(updater: (prev: any[]) => any[]) {
  setTableData(updater);
}
```

### 3. 变更检测

```typescript
// 通过 JSON 序列化比较检测变更
const hasChanges = originalTableDataRef.current !== getJsonListData(tableData);
```

---

## 性能考虑

### 1. 数据缓存

- 使用 `tableDataRef` 避免闭包问题
- `originalTableDataRef` 用于变更检测

### 2. 批量操作

- 批量删除一次性更新数据,避免多次渲染
- `onSave` 使用 `Promise.allSettled` 批量处理

### 3. 条件渲染

- Dialog 关闭时不卸载内容,保持用户输入
- 使用 `resourceVersion` 检测外部变更

---

## 扩展性

### 1. 自定义行操作

通过 `actions` 属性自定义行操作按钮:

```tsx
<ItemsDialog
  noRowDefaultActions={true}
  actions={[
    {
      icon: 'mdi:eye',
      label: 'View',
      onClick: item => console.log('View:', item),
    },
    {
      icon: 'mdi:pencil',
      label: 'Edit',
      onClick: item => editItem(item),
    },
    {
      icon: 'mdi:delete',
      label: 'Delete',
      onClick: item => deleteItem(item),
    },
  ]}
/>
```

### 2. 自定义批量操作

通过 `deleteMultipleButtonProps` 自定义批量删除按钮:

```tsx
<ItemsDialog
  deleteMultipleButtonProps={{
    label: 'Batch Delete',
    icon: 'mdi:delete-multiple',
    onClick: items => deleteListeners(items),
  }}
/>
```

### 3. 自定义添加按钮

使用 `addButton` 属性传入自定义组件:

```tsx
<ItemsDialog addButton={<CustomAddButton onAdd={handleAdd} resName="Listener" />} />
```

---

## 类型定义

### 核心类型

```typescript
type KubeObjectIsh = Partial<KubeObjectInterface>;

interface ItemsDialogProps extends DialogProps {
  item: KubeObjectIsh | object | object[] | string | null;
  getTableListData?: ((item: any, changeDataFn: any) => any[]) | null;
  newTableItems?: (...arg: any[]) => void;
  onSave?: ((...args: any[]) => void) | 'default' | null;
  itemsColumns?: any;
  addButton?: any;
  resName?: string;
  enableRowActions?: boolean;
  enableRowSelection?: boolean;
  noRowDefaultActions?: boolean;
  deleteMultipleButtonProps?: any;
  actions?: any;
}

interface VirtualSubObject {
  jsonData: {
    spec: any;
    [key: string]: any;
  };
  changeDataFn?: (updater: (prev: any[]) => any[]) => void;
  isEqual?: (other: VirtualSubObject) => boolean;
}
```

---

## 依赖关系

ItemsDialog 依赖以下组件和文档:

| 组件/文档                       | 说明               |
| ------------------------------- | ------------------ |
| `ResourceListView`              | 资源列表容器       |
| `ResourceTable`                 | 底层表格组件       |
| `MultiRowFormEditorV2`          | 批量新建表单编辑器 |
| `MultiRowFormEditorV2Design.md` | 设计文档           |
| `MultiRowFormEditorV2Usage.md`  | 使用示例           |
| `MultiRowForm`                  | 多行表单核心组件   |
| `MultiRowForm.md`               | 设计文档           |
| `MultiRowFormUsage.md`          | 使用示例           |

---

## 限制与注意事项

### 1. 只处理一层子对象

ItemsDialog 只处理父对象的一层嵌套子对象,不支持多级嵌套。

### 2. 虚拟子对象不持久化

虚拟子对象只存在于内存中,不存储在集群中,必须通过 `onSave` 应用修改。

### 3. 状态管理责任

子对象的状态管理由外部方法实现(`deleteListener`, `editListener` 等),ItemsDialog 只负责渲染。

### 4. 批量操作性能

当子对象数量较大时(>100),建议限制批量操作的数量,避免性能问题。

---

## 常见问题

### 1. 如何添加编辑操作?

设置 `noRowDefaultActions={true}`,通过 `actions` 属性自定义操作按钮:

```tsx
<ItemsDialog
  noRowDefaultActions={true}
  actions={[
    {
      icon: 'mdi:pencil',
      label: 'Edit',
      onClick: item => editItem(item),
    },
  ]}
/>
```

### 2. 如何实现子对象验证?

在 `onSave` 方法中验证子对象数据:

```typescript
function onSave(gatewayItem, listenerItems) {
  // 验证 listener 数据
  const validationErrors = validateListeners(listenerItems);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors.join(', '));
  }
  return listenersPatch(gatewayItem, listenerItems);
}
```

### 3. 如何处理异步操作?

使用 `async/await` 在 `onSave` 中处理异步操作:

```typescript
async function onSave(gatewayItem, listenerItems) {
  await someAsyncOperation();
  return listenersPatch(gatewayItem, listenerItems);
}
```

---

## 虚拟子对象实现要求总结

### 必须实现的核心方法

| 方法               | 功能               | 状态要求       | 实现要点                             |
| ------------------ | ------------------ | -------------- | ------------------------------------ |
| `getTableListData` | 从父对象提取子对象 | `available`    | 传入 `changeDataFn`,创建虚拟对象列表 |
| `newTableItems`    | 批量新建子对象     | `new`          | 追加到现有列表,标记状态为 `new`      |
| `deleteXxx`        | 删除单个子对象     | `deleted`      | 标记状态,调用 `changeDataFn`         |
| `deleteXxxs`       | 批量删除子对象     | `deleted`      | 批量标记,一次性更新(性能优化)        |
| `xxxPatch`         | 应用修改到父对象   | 过滤 `deleted` | 提取实际数据,调用父对象 `patch`      |

### 虚拟子对象结构要求

```typescript
interface VirtualSubObject {
  jsonData: {
    spec: {
      // [必须] 状态标记
      status: 'available' | 'new' | 'deleted';

      // [必须] 子对象的实际字段
      [key: string]: any;
    };
  };
  // [必须] 数据更新回调
  changeDataFn?: (updater: (prev: VirtualSubObject[]) => VirtualSubObject[]) => void;
  // [必须] 对象比较方法
  isEqual?: (other: VirtualSubObject) => boolean;
}
```

### 关键实现要点

#### 1. 状态管理

- **available**: 已存在的子对象,从父对象提取
- **new**: 新创建的子对象,未保存到集群
- **deleted**: 标记为删除的子对象,不会在 patch 时应用

#### 2. changeDataFn 使用

- 在创建虚拟对象时传入 `changeDataFn`
- 所有状态变更操作必须调用 `changeDataFn` 触发更新
- 使用展开运算符合并数组保持不可变性

#### 3. isEqual 实现

- 使用子对象的唯一标识字段(如 `name`)进行比较
- 确保能够准确识别同一对象
- 用于删除、编辑等操作的对象匹配

#### 4. patch 数据转换

- 过滤掉 `status === 'deleted'` 的子对象
- 提取实际数据字段(不包含 `status`)
- 构造正确的 patch 数据结构
- 调用父对象的 `patch` 方法

### 实现模板

```typescript
// 1. 定义状态常量
export const XXX_STATUS = {
  AVAILABLE: 'available',
  NEW: 'new',
  DELETED: 'deleted',
} as const;

// 2. 创建虚拟对象
function createXXXObject(data, changeDataFn, status = XXX_STATUS.AVAILABLE) {
  return {
    jsonData: {
      spec: {
        ...data,
        status,
      },
    },
    changeDataFn,
    isEqual(other) {
      return this.jsonData.spec.uniqueKey === other.jsonData.spec.uniqueKey;
    },
  };
}

// 3. 获取列表
function getXXXs(parentItem, changeDataFn) {
  const xxxs = parentItem.spec.xxxs || [];
  return xxxs.map(xxx => createXXXObject(xxx, changeDataFn, XXX_STATUS.AVAILABLE));
}

// 4. 新建
function newXXXs(parentItem, xxxList, changeDataFn, startIndex) {
  const xxxObjList = xxxList.map(xxx => createXXXObject(xxx, changeDataFn, XXX_STATUS.NEW));
  changeDataFn(prevData => [...prevData, ...xxxObjList]);
}

// 5. 删除
function deleteXXX(xxxItem) {
  xxxItem.jsonData.spec.status = XXX_STATUS.DELETED;
  if (xxxItem.changeDataFn) {
    xxxItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(xxxItem) ? xxxItem : item))
    );
  }
}

// 6. 批量删除
function deleteXXXs(xxxItems) {
  if (!xxxItems || xxxItems.length === 0) return;

  xxxItems.forEach(item => {
    item.jsonData.spec.status = XXX_STATUS.DELETED;
  });

  const firstItem = xxxItems[0];
  if (firstItem?.changeDataFn) {
    firstItem.changeDataFn(prevData =>
      prevData.map(item => {
        const matchItem = xxxItems.find(delItem => delItem.isEqual(item));
        return matchItem ? matchItem : item;
      })
    );
  }
}

// 7. 应用修改
function xxxPatch(parentItem, xxxItems) {
  const xxxs = xxxItems.reduce((acc, item) => {
    if (item.jsonData.spec.status !== XXX_STATUS.DELETED) {
      acc.push({
        uniqueKey: item.jsonData.spec.uniqueKey,
        // ... 其他实际字段
      });
    }
    return acc;
  }, []);

  return parentItem.patch({ spec: { xxxs } });
}
```

---

## 总结

`ItemsDialog` 通过以下设计实现了虚拟子对象的高效管理:

1. **虚拟化**: 将嵌套对象抽象为虚拟 KubeObject,复用现有 UI 组件
2. **状态标记**: 使用 `status` 字段跟踪变更,延迟应用到父对象
3. **组件复用**: 基于 `ResourceListView` 和 `MultiRowFormEditorV2` 构建
4. **灵活扩展**: 支持自定义行操作、批量操作等
5. **性能优化**: 使用 Ref、批量更新等技术优化性能

这种设计既简化了子对象管理,又保持了代码的可维护性和扩展性。
