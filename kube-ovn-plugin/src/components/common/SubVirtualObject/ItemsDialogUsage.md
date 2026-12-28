# ItemsDialog 使用示例

## 概述

`ItemsDialog` 是用于处理 Kubernetes 资源中一层嵌套子对象的 Dialog 组件。本文档提供完整的使用示例,包括子对象方法实现、批量新建表单配置、行操作实现等。

**参考示例**: Gateway Listener 管理 (`envoyGW.tsx:777-778`)

---

## 基础用法

### 1. 简单的子对象列表展示

```tsx
import { ItemsDialog } from '@kinvolk/headlamp-plugin/lib';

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
];

function MyComponent() {
  const [open, setOpen] = React.useState(false);
  const item = useKubeObject(); // 获取父对象

  return (
    <ItemsDialog
      open={open}
      onClose={() => setOpen(false)}
      item={item}
      itemsColumns={itemsColumns}
      resName="Listeners"
    />
  );
}
```

---

## 完整示例: Gateway Listener 管理

### 2. 子对象方法实现

#### 2.1 定义状态常量

**要求**: 必须定义三个状态常量,用于标记子对象的变更状态

```typescript
export const LISTENER_STATUS = {
  AVAILABLE: 'available', // 已存在的子对象
  NEW: 'new', // 新创建的子对象
  DELETED: 'deleted', // 已删除的子对象
} as const;
```

```typescript
export const LISTENER_STATUS = {
  AVAILABLE: 'available',
  NEW: 'new',
  DELETED: 'deleted',
} as const;
```

#### 2.2 创建虚拟子对象

**要求**: 必须包含 `jsonData`、`changeDataFn`、`isEqual` 三个核心属性

```typescript
function createListenerObject(
  listenerData: any,
  changeDataFn?: any,
  status: string = LISTENER_STATUS.AVAILABLE
) {
  return {
    // [必须] jsonData: 包含子对象的实际数据和状态
    jsonData: {
      spec: {
        ...listenerData,
        status, // [必须] 状态标记
      },
    },
    // [必须] changeDataFn: 数据更新回调
    changeDataFn,
    // [必须] isEqual: 对象比较方法
    isEqual(other: any) {
      return this.jsonData.spec.name === other.jsonData.spec.name;
    },
  };
}
```

**实现要点**:

- `jsonData.spec.status` 必须包含状态标记
- `changeDataFn` 必须传入,用于触发 UI 更新
- `isEqual` 方法使用唯一标识字段(如 `name`)比较

#### 2.3 获取子对象列表

```typescript
function getListeners(gatewayItem: any, changeDataFn: any) {
  const listeners = gatewayItem.spec?.listeners || [];
  return listeners.map(listener =>
    createListenerObject(listener, changeDataFn, LISTENER_STATUS.AVAILABLE)
  );
}
```

**实现要点**:

- 从父对象的嵌套字段提取子对象数据
- 处理空数组或 undefined 的情况(`|| []`)
- 为每个子对象创建虚拟对象,状态标记为 `available`
- 传入 `changeDataFn` 回调函数
- 返回虚拟子对象数组

#### 2.4 批量新建子对象

```typescript
function newListeners(
  gatewayItem: any,
  listenerList: any[],
  changeDataFn: any,
  startIndex: number
) {
  const listenerObjList = listenerList.map((listener, index) =>
    createListenerObject(listener, changeDataFn, LISTENER_STATUS.NEW)
  );

  changeDataFn((prevData: any[]) => [...prevData, ...listenerObjList]);
}
```

**实现要点**:

- 接收表单数据数组(`listenerList`)
- 为每个数据项创建虚拟对象,状态标记为 `new`
- 调用 `changeDataFn` 将新对象追加到现有列表
- 使用展开运算符合并数组(`[...prevData, ...newData]`)

#### 2.5 删除子对象

```typescript
// 单个删除
function deleteListener(listenerItem: any) {
  listenerItem.jsonData.spec.status = LISTENER_STATUS.DELETED;
  if (listenerItem.changeDataFn) {
    listenerItem.changeDataFn(prevData =>
      prevData.map(item => (item.isEqual(listenerItem) ? listenerItem : item))
    );
  }
}

// 批量删除
function deleteListeners(listenerItems: any[]) {
  if (!listenerItems || listenerItems.length === 0) {
    return;
  }

  listenerItems.forEach(listenerItem => {
    listenerItem.jsonData.spec.status = LISTENER_STATUS.DELETED;
  });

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

**实现要点**:

- 将子对象的 `status` 标记为 `deleted`
- 调用 `changeDataFn` 触发更新
- 使用 `isEqual` 方法正确匹配要删除的对象
- 批量删除时使用第一个子对象的 `changeDataFn` 一次性更新(性能优化)

#### 2.6 应用修改

```typescript
function listenersPatch(gatewayItem: any, listenerItems: any[]) {
  const listeners = listenerItems.reduce((acc, listenerItem) => {
    if (listenerItem.jsonData.spec.status !== LISTENER_STATUS.DELETED) {
      acc.push({
        name: listenerItem.jsonData.spec.name,
        protocol: listenerItem.jsonData.spec.protocol,
        port: listenerItem.jsonData.spec.port,
        hostname: listenerItem.jsonData.spec.hostname,
      });
    }
    return acc;
  }, []);

  return gatewayItem.patch({ spec: { listeners } });
}
```

**实现要点**:

- 过滤掉状态为 `deleted` 的子对象
- 提取子对象的实际数据字段(不包含 `status`)
- 构造 patch 数据结构,更新父对象的嵌套字段
- 调用父对象的 `patch` 方法应用更改
- 返回 patch Promise

---

### 3. 列配置

```typescript
const listenerColumns = [
  {
    header: 'Name',
    accessorKey: 'name',
    cell: (props: any) => props.row.jsonData.spec.name,
  },
  {
    header: 'Protocol',
    accessorKey: 'protocol',
    cell: (props: any) => props.row.jsonData.spec.protocol,
  },
  {
    header: 'Port',
    accessorKey: 'port',
    cell: (props: any) => props.row.jsonData.spec.port,
  },
  {
    header: 'Hostname',
    accessorKey: 'hostname',
    cell: (props: any) => props.row.jsonData.spec.hostname || '-',
  },
  {
    header: 'Status',
    accessorKey: 'status',
    cell: (props: any) => {
      const status = props.row.jsonData.spec.status;
      return (
        <Chip
          label={status}
          color={
            status === LISTENER_STATUS.NEW
              ? 'success'
              : status === LISTENER_STATUS.DELETED
              ? 'error'
              : 'default'
          }
          size="small"
        />
      );
    },
  },
];
```

---

### 4. 批量新建表单配置

```typescript
import { MultiRowFormEditorV2 } from '@kinvolk/headlamp-plugin/lib';

const listenerFields: InputFieldConfig[] = [
  {
    id: 'name',
    label: 'Name',
    type: 'text',
    required: true,
    gridXs: 12,
    gridMd: 4,
  },
  {
    id: 'protocol',
    label: 'Protocol',
    inputType: 'select',
    selectFn: () => ['HTTP', 'HTTPS', 'TCP', 'TLS'],
    required: true,
    gridXs: 12,
    gridMd: 4,
  },
  {
    id: 'port',
    label: 'Port',
    type: 'number',
    required: true,
    gridXs: 12,
    gridMd: 4,
  },
  {
    id: 'hostname',
    label: 'Hostname',
    type: 'text',
    gridXs: 12,
  },
];

function ListenerAddButton({ afterConfirm, resName }: any) {
  return (
    <MultiRowFormEditorV2
      fields={listenerFields}
      buttonLabel={`Add ${resName}`}
      title={`Add ${resName}`}
      dialogSize="medium"
      onConfirm={afterConfirm}
      behavior={{
        minRows: 1,
        maxRows: 10,
        addButtonText: `Add ${resName}`,
      }}
      duplicateConfig={{
        keys: ['name'],
        message: 'Duplicate listener name',
      }}
    />
  );
}
```

---

### 5. 完整组件使用

```tsx
import { ItemsDialog } from '@kinvolk/headlamp-plugin/lib';
import {
  deleteListener,
  deleteListeners,
  getListeners,
  listenersPatch,
  newListeners,
} from './listenerMethods';

function ListenerDialog({ open, onClose, gatewayItem }) {
  const [tableData, setTableData] = React.useState([]);

  // 获取子对象列表
  const getTableListData = React.useCallback((item, changeDataFn) => {
    return getListeners(item, setTableData);
  }, []);

  // 新建子对象
  const newTableItems = React.useCallback((item, listenerList, changeDataFn, startIndex) => {
    newListeners(item, listenerList, changeDataFn, startIndex);
  }, []);

  // 保存修改
  const handleSave = React.useCallback(async (item, currentTableData) => {
    return listenersPatch(item, currentTableData);
  }, []);

  // 删除配置
  const deleteMultipleButtonProps = {
    label: 'Delete Listeners',
    icon: 'mdi:delete-multiple',
    onClick: (items: any[]) => deleteListeners(items),
  };

  // 行操作(默认删除)
  const actions = [
    {
      icon: 'mdi:delete',
      label: 'Delete',
      onClick: (item: any) => deleteListener(item),
    },
  ];

  return (
    <ItemsDialog
      open={open}
      onClose={onClose}
      item={gatewayItem}
      getTableListData={getTableListData}
      newTableItems={newTableItems}
      onSave={handleSave}
      itemsColumns={listenerColumns}
      addButton={<ListenerAddButton resName="Listener" afterConfirm={newTableItems} />}
      resName="Listeners"
      title="Edit Listeners"
      saveLabel="Apply Changes"
      enableRowActions={true}
      enableRowSelection={true}
      deleteMultipleButtonProps={deleteMultipleButtonProps}
      actions={actions}
    />
  );
}
```

---

## 进阶用法

### 6. 自定义行操作

```tsx
// 禁用默认操作,使用自定义操作
<ItemsDialog
  noRowDefaultActions={true}
  actions={[
    {
      icon: 'mdi:eye',
      label: 'View',
      onClick: (item: any) => {
        console.log('View item:', item);
        // 打开详情 Dialog
      },
    },
    {
      icon: 'mdi:pencil',
      label: 'Edit',
      onClick: (item: any) => {
        editListener(item, newData);
      },
    },
    {
      icon: 'mdi:delete',
      label: 'Delete',
      onClick: (item: any) => {
        deleteListener(item);
      },
    },
  ]}
/>
```

### 7. 实现编辑操作

#### 7.1 编辑子对象方法

```typescript
function editListener(listenerItem: any, newData: Partial<any>) {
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

#### 7.2 编辑 Dialog

```tsx
function EditListenerDialog({ open, onClose, listenerItem, onSave }) {
  const [formData, setFormData] = React.useState({
    name: listenerItem.jsonData.spec.name,
    protocol: listenerItem.jsonData.spec.protocol,
    port: listenerItem.jsonData.spec.port,
    hostname: listenerItem.jsonData.spec.hostname || '',
  });

  const handleSave = () => {
    onSave(listenerItem, formData);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Edit Listener</DialogTitle>
      <DialogContent>
        <TextField
          label="Name"
          value={formData.name}
          onChange={e => setFormData({ ...formData, name: e.target.value })}
          fullWidth
          margin="normal"
        />
        <Select
          label="Protocol"
          value={formData.protocol}
          onChange={e => setFormData({ ...formData, protocol: e.target.value })}
          fullWidth
          margin="normal"
        >
          <MenuItem value="HTTP">HTTP</MenuItem>
          <MenuItem value="HTTPS">HTTPS</MenuItem>
          <MenuItem value="TCP">TCP</MenuItem>
        </Select>
        <TextField
          label="Port"
          type="number"
          value={formData.port}
          onChange={e => setFormData({ ...formData, port: parseInt(e.target.value) })}
          fullWidth
          margin="normal"
        />
        <TextField
          label="Hostname"
          value={formData.hostname}
          onChange={e => setFormData({ ...formData, hostname: e.target.value })}
          fullWidth
          margin="normal"
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} variant="contained">
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
```

#### 7.3 集成编辑功能

```tsx
function ListenerDialog({ open, onClose, gatewayItem }) {
  const [editingItem, setEditingItem] = React.useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = React.useState(false);

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setEditDialogOpen(true);
  };

  const handleEditSave = (item: any, newData: any) => {
    editListener(item, newData);
    setEditingItem(null);
    setEditDialogOpen(false);
  };

  return (
    <>
      <ItemsDialog
        open={open}
        onClose={onClose}
        item={gatewayItem}
        // ... 其他 props
        actions={[
          {
            icon: 'mdi:pencil',
            label: 'Edit',
            onClick: handleEdit,
          },
          {
            icon: 'mdi:delete',
            label: 'Delete',
            onClick: deleteListener,
          },
        ]}
      />
      <EditListenerDialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        listenerItem={editingItem}
        onSave={handleEditSave}
      />
    </>
  );
}
```

---

### 8. 带验证的子对象管理

#### 8.1 验证函数

```typescript
function validateListeners(listenerItems: any[]): string[] {
  const errors: string[] = [];

  listenerItems.forEach((item, index) => {
    const listener = item.jsonData.spec;

    // 验证名称
    if (!listener.name || listener.name.trim() === '') {
      errors.push(`Listener ${index + 1}: Name is required`);
    }

    // 验证端口范围
    if (listener.port && (listener.port < 1 || listener.port > 65535)) {
      errors.push(`Listener ${index + 1}: Port must be between 1 and 65535`);
    }

    // 验证协议
    const validProtocols = ['HTTP', 'HTTPS', 'TCP', 'TLS'];
    if (listener.protocol && !validProtocols.includes(listener.protocol)) {
      errors.push(`Listener ${index + 1}: Invalid protocol`);
    }

    // 验证重复名称
    const duplicates = listenerItems.filter(
      (other, otherIndex) =>
        otherIndex !== index &&
        other.jsonData.spec.status !== LISTENER_STATUS.DELETED &&
        other.jsonData.spec.name === listener.name &&
        listener.status !== LISTENER_STATUS.DELETED
    );
    if (duplicates.length > 0) {
      errors.push(`Listener ${index + 1}: Duplicate name`);
    }
  });

  return errors;
}
```

#### 8.2 带验证的保存

```typescript
async function handleSaveWithValidation(gatewayItem, listenerItems) {
  // 验证
  const errors = validateListeners(listenerItems);
  if (errors.length > 0) {
    throw new Error(errors.join('\n'));
  }

  // 保存
  return listenersPatch(gatewayItem, listenerItems);
}
```

---

### 9. 带加载状态的操作

```typescript
function ListenerDialog({ open, onClose, gatewayItem }) {
  const [isSaving, setIsSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState('');

  const handleSave = React.useCallback(
    async (item, currentTableData) => {
      setIsSaving(true);
      setSaveError('');

      try {
        await listenersPatch(item, currentTableData);
        onClose();
      } catch (error) {
        setSaveError(error.message);
      } finally {
        setIsSaving(false);
      }
    },
    [onClose]
  );

  return (
    <ItemsDialog
      open={open}
      onClose={onClose}
      item={gatewayItem}
      onSave={handleSave}
      saveLabel={isSaving ? 'Saving...' : 'Apply Changes'}
      errorMessage={saveError}
      // ... 其他 props
    />
  );
}
```

---

## 常见使用场景

### 10. HTTPRoute 后端管理

```typescript
// 状态常量
export const BACKEND_STATUS = {
  AVAILABLE: 'available',
  NEW: 'new',
  DELETED: 'deleted',
} as const;

// 获取后端列表
function getBackends(routeItem: any, changeDataFn: any) {
  const backends = routeItem.spec?.rules?.[0]?.backendRefs || [];
  return backends.map(backend =>
    createBackendObject(backend, changeDataFn, BACKEND_STATUS.AVAILABLE)
  );
}

// 创建后端对象
function createBackendObject(
  backendData: any,
  changeDataFn?: any,
  status: string = BACKEND_STATUS.AVAILABLE
) {
  return {
    jsonData: {
      spec: {
        ...backendData,
        status,
      },
    },
    changeDataFn,
    isEqual(other: any) {
      return (
        this.jsonData.spec.name === other.jsonData.spec.name &&
        this.jsonData.spec.kind === other.jsonData.spec.kind
      );
    },
  };
}

// 列配置
const backendColumns = [
  {
    header: 'Kind',
    accessorKey: 'kind',
    cell: (props: any) => props.row.jsonData.spec.kind,
  },
  {
    header: 'Name',
    accessorKey: 'name',
    cell: (props: any) => props.row.jsonData.spec.name,
  },
  {
    header: 'Port',
    accessorKey: 'port',
    cell: (props: any) => props.row.jsonData.spec.port,
  },
  {
    header: 'Weight',
    accessorKey: 'weight',
    cell: (props: any) => props.row.jsonData.spec.weight,
  },
];

// 表单字段
const backendFields: InputFieldConfig[] = [
  {
    id: 'kind',
    label: 'Kind',
    inputType: 'select',
    selectFn: () => ['Service', 'BackendRef'],
    required: true,
    gridXs: 12,
    gridSm: 6,
  },
  {
    id: 'name',
    label: 'Name',
    type: 'text',
    required: true,
    gridXs: 12,
    gridSm: 6,
  },
  {
    id: 'port',
    label: 'Port',
    type: 'number',
    gridXs: 12,
    gridSm: 6,
  },
  {
    id: 'weight',
    label: 'Weight',
    type: 'number',
    gridXs: 12,
    gridSm: 6,
  },
];
```

---

### 11. ConfigMap 数据管理

```typescript
// 获取数据项列表
function getDataItems(configMapItem: any, changeDataFn: any) {
  const data = configMapItem.data || {};
  return Object.entries(data).map(([key, value]) =>
    createDataObject({ key, value: value as string }, changeDataFn)
  );
}

// 创建数据对象
function createDataObject(
  dataData: { key: string; value: string },
  changeDataFn?: any,
  status: string = 'available'
) {
  return {
    jsonData: {
      spec: {
        key: dataData.key,
        value: dataData.value,
        status,
      },
    },
    changeDataFn,
    isEqual(other: any) {
      return this.jsonData.spec.key === other.jsonData.spec.key;
    },
  };
}

// 应用修改
function dataPatch(configMapItem: any, dataItems: any[]) {
  const data = dataItems.reduce((acc, item) => {
    if (item.jsonData.spec.status !== 'deleted') {
      acc[item.jsonData.spec.key] = item.jsonData.spec.value;
    }
    return acc;
  }, {} as Record<string, string>);

  return configMapItem.patch({ data });
}
```

---

## 最佳实践

### 12. 方法导出

```typescript
// listenerMethods.ts
export {
  getListeners,
  newListeners,
  deleteListener,
  deleteListeners,
  listenersPatch,
  LISTENER_STATUS,
};
```

### 13. 复用方法

```typescript
import { getListeners, newListeners, deleteListener, listenersPatch } from './listenerMethods';

// 在多个组件中复用相同的方法
function Gateway1Dialog() {
  return (
    <ItemsDialog
      getTableListData={getListeners}
      newTableItems={newListeners}
      onSave={listenersPatch}
      // ...
    />
  );
}

function Gateway2Dialog() {
  return (
    <ItemsDialog
      getTableListData={getListeners}
      newTableItems={newListeners}
      onSave={listenersPatch}
      // ...
    />
  );
}
```

### 14. 性能优化

```typescript
// 使用 useCallback 缓存方法
const getTableListData = React.useCallback((item, changeDataFn) => {
  return getListeners(item, changeDataFn);
}, []);

const newTableItems = React.useCallback((item, listenerList, changeDataFn, startIndex) => {
  newListeners(item, listenerList, changeDataFn, startIndex);
}, []);

const handleSave = React.useCallback(async (item, currentTableData) => {
  return listenersPatch(item, currentTableData);
}, []);
```

---

## 依赖文档参考

### MultiRowFormEditorV2

用于批量新建子对象的表单编辑器。

**设计文档**: `MultiRowFormEditorV2Design.md`

- 概述与设计目标
- 架构设计
- 核心实现
- 支持的字段类型
- 对话框配置

**使用示例**: `MultiRowFormEditorV2Usage.md`

- 基础用法
- 进阶用法
- 验证功能
- 重复检测
- 行为配置
- 完整示例

### MultiRowForm

MultiRowFormEditorV2 的核心组件,提供多行表单逻辑。

**设计文档**: `MultiRowForm.md`

- 概述与设计目标
- 架构设计
- 核心实现
- 字段类型支持

**使用示例**: `MultiRowFormUsage.md`

- 基础用法
- 进阶用法
- 验证功能
- 动态行为

---

## 快速参考: 虚拟子对象实现检查清单

### 必须实现的内容

- [ ] 定义状态常量(AVAILABLE, NEW, DELETED)
- [ ] 实现 `createXXXObject` 函数
  - [ ] 包含 `jsonData.spec.status` 字段
  - [ ] 包含 `changeDataFn` 回调
  - [ ] 实现 `isEqual` 方法
- [ ] 实现 `getXXXs` 函数
  - [ ] 从父对象提取子对象
  - [ ] 处理空数组/undefined
  - [ ] 传入 `changeDataFn`
- [ ] 实现 `newXXXs` 函数
  - [ ] 创建状态为 `new` 的虚拟对象
  - [ ] 追加到现有列表
- [ ] 实现 `deleteXXX` 函数
  - [ ] 标记状态为 `deleted`
  - [ ] 调用 `changeDataFn`
- [ ] 实现 `deleteXXXs` 函数
  - [ ] 批量标记状态为 `deleted`
  - [ ] 一次性更新数据
- [ ] 实现 `xxxPatch` 函数
  - [ ] 过滤 `deleted` 状态的对象
  - [ ] 提取实际数据字段
  - [ ] 调用父对象 `patch`

### 常见错误排查

| 问题               | 可能原因                | 解决方案                                      |
| ------------------ | ----------------------- | --------------------------------------------- |
| UI 不更新          | 未调用 `changeDataFn`   | 在所有状态变更操作中调用 `changeDataFn`       |
| 删除了错误的项     | `isEqual` 实现错误      | 使用正确的唯一标识字段比较                    |
| patch 后数据未保存 | 未过滤 `deleted` 对象   | 在 `xxxPatch` 中过滤掉 `status === 'deleted'` |
| 新增对象未保存     | 状态未标记为 `new`      | 在 `newXXXs` 中设置状态为 `new`               |
| 批量删除性能差     | 多次调用 `changeDataFn` | 使用一次 `changeDataFn` 更新所有项            |

### 代码片段: 快速复制

```typescript
// 状态常量
export const XXX_STATUS = {
  AVAILABLE: 'available',
  NEW: 'new',
  DELETED: 'deleted',
} as const;

// 创建虚拟对象
function createXXXObject(data, changeDataFn, status = XXX_STATUS.AVAILABLE) {
  return {
    jsonData: { spec: { ...data, status } },
    changeDataFn,
    isEqual(other) {
      return this.jsonData.spec.uniqueKey === other.jsonData.spec.uniqueKey;
    },
  };
}

// 获取列表
function getXXXs(item, changeDataFn) {
  return (item.spec.xxxs || []).map(x => createXXXObject(x, changeDataFn));
}

// 新建
function newXXXs(item, list, changeDataFn) {
  const newList = list.map(x => createXXXObject(x, changeDataFn, XXX_STATUS.NEW));
  changeDataFn(prev => [...prev, ...newList]);
}

// 删除
function deleteXXX(item) {
  item.jsonData.spec.status = XXX_STATUS.DELETED;
  if (item.changeDataFn) {
    item.changeDataFn(prev => prev.map(x => (x.isEqual(item) ? item : x)));
  }
}

// 批量删除
function deleteXXXs(items) {
  if (!items?.length) return;
  items.forEach(x => (x.jsonData.spec.status = XXX_STATUS.DELETED));
  items[0].changeDataFn?.(prev => prev.map(x => items.find(d => d.isEqual(x)) ?? x));
}

// 应用
function xxxPatch(parent, items) {
  const xxxs = items
    .filter(x => x.jsonData.spec.status !== XXX_STATUS.DELETED)
    .map(x => ({ uniqueKey: x.jsonData.spec.uniqueKey }));
  return parent.patch({ spec: { xxxs } });
}
```

---

## 快速添加按钮 (无需确认对话框)

### 15. 快速添加按钮

对于一些简单的子对象,可以直接添加而无需弹出确认对话框。

#### 15.1 创建快速添加按钮组件

```typescript
import { Button } from '@mui/material';
import { Icon } from '@iconify/react';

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
```

#### 15.2 使用快速添加按钮

```tsx
// 原来:使用需要确认的添加按钮
addRuleButton={(props: any) => <AddRuleButton {...props} resName={t('Rule')} />}

// 改为:使用快速添加按钮(无需确认)
addRuleButton={(props: any) => <QuickAddRuleButton {...props} resName={t('Rule')} />}
```

#### 15.3 适用场景

快速添加按钮适用于以下场景:

1. **简单对象**: 子对象结构简单,无需用户填写初始数据
2. **默认值合理**: `newXXXs` 函数能根据空对象自动创建合理的默认值
3. **快速操作**: 频繁添加对象,弹出对话框影响效率
4. **后期编辑**: 对象创建后立即可以编辑详细信息

#### 15.4 实现原理

```typescript
// newRules 函数处理空对象
function newRules(routeItem, ruleList, changeDataFn, startIndex) {
  // ruleList 格式: [{}, ...] 空对象即可,不需要配置初始数据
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
```

**要点**:

- 快速添加按钮传入 `[{}]` (包含一个空对象的数组)
- `newRules` 函数接收空对象,使用模板创建默认的 Rule
- 新创建的 Rule 标记为 `NEW` 状态
- 用户可以在列表中展开 Rule,添加 matches 和 backendRefs

---

## 注意事项

1. **子对象方法命名**: 建议使用 `get` / `new` / `delete` / `patch` 前缀
2. **状态管理**: 确保子对象的 `changeDataFn` 正确传递和使用
3. **变更检测**: 使用 `isEqual` 方法正确比较子对象
4. **批量操作**: 批量删除时一次性更新数据,避免多次渲染
5. **验证逻辑**: 在 `onSave` 方法中进行验证,确保数据正确性
6. **错误处理**: 使用 `try-catch` 处理异步操作和错误

---

## 总结

`ItemsDialog` 提供了一种灵活的方式来管理 Kubernetes 资源中的一层嵌套子对象:

1. **子对象虚拟化**: 将嵌套对象抽象为虚拟 KubeObject
2. **状态管理**: 通过 `status` 字段跟踪变更
3. **批量操作**: 集成 `MultiRowFormEditorV2` 实现批量创建
4. **行操作**: 支持删除、编辑等操作
5. **组件复用**: 基于 `ResourceListView` 构建复用现有 UI
6. **快速添加**: 支持无需确认的快速添加按钮,提高操作效率

通过遵循本文档的示例和最佳实践,可以快速实现各种子对象管理场景。
