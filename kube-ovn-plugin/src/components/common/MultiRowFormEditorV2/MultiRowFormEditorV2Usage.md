# MultiRowFormEditorV2 使用示例

## 概述

`MultiRowFormEditorV2` 是一个基于 `MultiRowForm` 的多行表单编辑器组件，提供 Dialog 包装和灵活的 UI 配置。

**新特性**：多行模式下采用表头+数据行的表格式布局，标签仅在表头显示并居中对齐，数据行只显示输入框，有效提升空间利用率和视觉效果。

---

## 基础用法

### 1. 简单的多行文本编辑

```tsx
import { MultiRowFormEditorV2 } from '@kinvolk/headlamp-plugin/lib';

const fields: InputFieldConfig[] = [
  {
    id: 'name',
    label: 'Name',
    type: 'text',
    required: true,
    gridXs: 12,
    gridMd: 6,
  },
  {
    id: 'age',
    label: 'Age',
    type: 'number',
    gridXs: 12,
    gridMd: 6,
  },
];

function MyComponent() {
  const handleConfirm = (data: any[]) => {
    console.log('Submitted data:', data);
  };

  return <MultiRowFormEditorV2 fields={fields} onConfirm={handleConfirm} />;
}
```

### 2. 使用 ActionButton 触发

```tsx
<MultiRowFormEditorV2
  fields={fields}
  buttonLabel="Add User"
  buttonIcon="mdi:account-plus"
  buttonDescription="Add a new user"
  onConfirm={handleConfirm}
/>
```

### 2.1 按钮风格配置

支持多种按钮风格，通过 `buttonStyle` 属性配置：

```tsx
// Tab 区域顶部创建按钮（推荐默认）
<MultiRowFormEditorV2
  fields={fields}
  buttonStyle="contained"
  buttonLabel="Create Subnet"
  buttonIcon="mdi:plus"
  onConfirm={handleConfirm}
/>

// InfoCard 内的操作按钮
<MultiRowFormEditorV2
  fields={fields}
  buttonStyle="outlined"
  buttonLabel="Add Item"
  buttonIcon="mdi:plus"
  onConfirm={handleConfirm}
/>

// 工具栏图标按钮
<MultiRowFormEditorV2
  fields={fields}
  buttonStyle="icon"
  buttonIcon="mdi:plus-circle"
  buttonDescription="Add new item"
  onConfirm={handleConfirm}
/>
```

**按钮风格说明**：

| buttonStyle | 渲染组件 | variant | color | size | fullWidth | 说明 |
|-------------|----------|---------|-------|------|-----------|------|
| `contained` | `Button` | contained | primary | small | true | 实心按钮，显示 buttonLabel 文本，全宽（默认） |
| `outlined` | `Button` | outlined | primary | small | false | 轮廓按钮，显示 buttonLabel 文本 |
| `icon` | `IconButton` | - | primary | medium | false | 图标按钮，带 Tooltip |
| `button` | `Button` | contained | primary | medium | false | 实心按钮，显示 "Add" 文本 |

**推荐使用场景**：

- `contained`：Tab 区域顶部创建按钮（推荐默认）
- `outlined`：InfoCard 内的操作按钮
- `icon`：工具栏或紧凑空间的操作按钮
- `button`：通用场景的创建按钮

### 3. 带初始数据

```tsx
const initialData: RowRecord[] = [
  { id: '1', name: 'Alice', age: 25 },
  { id: '2', name: 'Bob', age: 30 },
];

<MultiRowFormEditorV2 fields={fields} initialRows={initialData} onConfirm={handleConfirm} />;
```

### 4. 设置默认行值

```tsx
const defaultRow = {
  status: 'active',
  role: 'user',
};

<MultiRowFormEditorV2 fields={fields} defaultRow={defaultRow} onConfirm={handleConfirm} />;
```

### 5. 使用 defaultValuePrefix 生成唯一默认值

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'networkName',
    label: 'Network Name',
    type: 'text',
    defaultValuePrefix: 'net-',
  },
  {
    id: 'subnetName',
    label: 'Subnet Name',
    type: 'text',
    defaultValuePrefix: 'subnet-',
  },
];
```

**说明**：

- `defaultValuePrefix` 只针对 `string` 类型生效
- 不会对 `number` 和 `boolean` 类型生效
- 新增行时自动生成：`net-a1b2c3d4` 这样的唯一值
- **初始化时也会生效**：第一行或初始数据中的空字段也会自动生成默认值
- `defaultValue` 优先级更高，如果设置了 `defaultValue`，`defaultValuePrefix` 不会生效

---

## 进阶用法

### 6. 使用下拉选择

#### 6.1 静态下拉选择

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'country',
    label: 'Country',
    inputType: 'select',
    selectFn: () => ['China', 'USA', 'Japan', 'Germany'],
    required: true,
  },
  {
    id: 'city',
    label: 'City',
    type: 'text',
  },
];
```

#### 6.2 级联下拉（依赖其他字段）

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'category',
    label: 'Category',
    inputType: 'select',
    selectFn: () => ['Electronics', 'Clothing', 'Food'],
    gridXs: 12,
    gridMd: 6,
  },
  {
    id: 'subcategory',
    label: 'Subcategory',
    inputType: 'select',
    dependsOn: 'category',
    resKey: 'subcategories',
    gridXs: 12,
    gridMd: 6,
  },
];

// 外部提供数据源
const resRecord = {
  subcategories: {
    Electronics: 'Phone,Laptop,Tablet',
    Clothing: 'Shirt,Pants,Shoes',
    Food: 'Fruit,Vegetable,Meat',
  },
};

<MultiRowFormEditorV2 fields={fields} resRecord={resRecord} onConfirm={handleConfirm} />;
```

#### 6.3 动态数据下拉 (selectFetch)

```tsx
import { useNamespaces } from '@kinvolk/headlamp-plugin/lib';

// 创建数据提供组件
const NamespaceDataProvider: React.FC<{
  dependValue?: string;
  setResRecord: (data: Record<string, any>) => void;
  children?: React.ReactNode;
}> = ({ dependValue, setResRecord, children }) => {
  const { namespaces } = useNamespaces();

  React.useEffect(() => {
    if (namespaces) {
      const namespaceMap: Record<string, string> = {};
      namespaces.forEach(ns => {
        namespaceMap[ns.metadata.name] = ns.metadata.name;
      });
      setResRecord({ namespaces: namespaceMap });
    }
  }, [namespaces, setResRecord]);

  return <>{children}</>;
};

const fields: InputFieldConfig[] = [
  {
    id: 'namespace',
    label: 'Namespace',
    inputType: 'selectFetch',
    fetchDataKey: 'namespaces',
    FetchDataProvider: NamespaceDataProvider,
    required: true,
  },
  {
    id: 'podName',
    label: 'Pod Name',
    type: 'text',
  },
];

<MultiRowFormEditorV2 fields={fields} onConfirm={handleConfirm} />;
```

### 7. 多选字段

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'tags',
    label: 'Tags',
    inputType: 'select',
    multiSelect: true,
    selectFn: () => ['production', 'staging', 'development', 'test'],
    maxSelectCount: 3,
    required: true,
  },
  {
    id: 'description',
    label: 'Description',
    type: 'text',
    multiline: true,
    rows: 3,
  },
];
```

### 8. 布局配置

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'firstName',
    label: 'First Name',
    type: 'text',
    gridXs: 12,
    gridSm: 6,
    gridMd: 4,
  },
  {
    id: 'lastName',
    label: 'Last Name',
    type: 'text',
    gridXs: 12,
    gridSm: 6,
    gridMd: 4,
  },
  {
    id: 'email',
    label: 'Email',
    type: 'email',
    gridXs: 12,
    gridSm: 12,
    gridMd: 4,
  },
  {
    id: 'address',
    label: 'Address',
    type: 'text',
    multiline: true,
    gridXs: 12,
    gridMd: 12,
  },
];
```

---

## 验证功能

### 9. 必填字段验证

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'username',
    label: 'Username',
    type: 'text',
    required: true,
  },
  {
    id: 'password',
    label: 'Password',
    type: 'password',
    required: true,
  },
];
```

### 10. 自定义字段验证

```tsx
import { createValidationRules } from '@kinvolk/headlamp-plugin/lib';

const validationRules = createValidationRules();

const fields: InputFieldConfig[] = [
  {
    id: 'email',
    label: 'Email',
    type: 'email',
    validation: validationRules.email,
  },
  {
    id: 'ip',
    label: 'IP Address',
    type: 'text',
    validation: validationRules.ipv4,
  },
];
```

### 11. 行级自定义验证

```tsx
const validateRow = (row: RowRecord, allRows: RowRecord[]): Record<string, string> => {
  const errors: Record<string, string> = {};

  // 检查同一行中，开始时间必须小于结束时间
  if (row.startTime && row.endTime) {
    if (new Date(row.startTime) >= new Date(row.endTime)) {
      errors.endTime = 'End time must be after start time';
    }
  }

  return errors;
};

<MultiRowFormEditorV2 fields={fields} validateRow={validateRow} onConfirm={handleConfirm} />;
```

### 12. 全局自定义验证

```tsx
const validateAll = (rows: RowRecord[]): boolean => {
  // 确保至少有一行
  if (rows.length === 0) {
    return false;
  }

  // 确保所有行的状态都是 active
  const allActive = rows.every(row => row.status === 'active');
  if (!allActive) {
    return false;
  }

  return true;
};

<MultiRowFormEditorV2 fields={fields} validateAll={validateAll} onConfirm={handleConfirm} />;
```

---

## 重复检测

### 13. 基础重复检测

```tsx
const duplicateConfig: DuplicateConfig = {
  keys: ['email'],
  message: 'Duplicate email found',
};

<MultiRowFormEditorV2
  fields={fields}
  duplicateConfig={duplicateConfig}
  onConfirm={handleConfirm}
/>;
```

### 14. 多字段组合重复检测

```tsx
const duplicateConfig: DuplicateConfig = {
  keys: ['firstName', 'lastName'],
  message: 'Duplicate name found',
};
```

---

## 行为配置

### 15. 限制行数范围

```tsx
const behavior: BehaviorConfig = {
  minRows: 1,
  maxRows: 10,
  showAddButton: true,
  addButtonText: 'Add Person',
};

<MultiRowFormEditorV2 fields={fields} behavior={behavior} onConfirm={handleConfirm} />;
```

### 16. 自定义按钮文本

```tsx
const behavior: BehaviorConfig = {
  addButtonText: '+ Add New Item',
  confirmButtonText: 'Save All Items',
  removeButtonText: 'Remove this item',
};

<MultiRowFormEditorV2 fields={fields} behavior={behavior} onConfirm={handleConfirm} />;
```

---

## 对话框配置

### 17. 使用预设尺寸

```tsx
<MultiRowFormEditorV2
  fields={fields}
  dialogSize="small" // 'small' | 'medium' | 'large' | 'full'
  onConfirm={handleConfirm}
/>
```

### 18. 自定义对话框尺寸

```tsx
<MultiRowFormEditorV2
  fields={fields}
  dialogSize={{
    preset: 'medium',
    width: '80vw',
    maxWidth: '1200px',
  }}
  onConfirm={handleConfirm}
/>
```

### 19. 自定义对话框标题和描述

```tsx
<MultiRowFormEditorV2
  fields={fields}
  title="Edit User Information"
  description="Please fill in all required fields marked with *"
  onConfirm={handleConfirm}
/>
```

---

## 输出配置

### 20. 排除字段

```tsx
const outputConfig: OutputConfig = {
  excludeFields: ['id', 'internalField'],
};

<MultiRowFormEditorV2 fields={fields} outputConfig={outputConfig} onConfirm={handleConfirm} />;
```

### 21. 字段重命名

```tsx
const outputConfig: OutputConfig = {
  renameFields: {
    userName: 'username',
    emailAddress: 'email',
  },
};
```

### 22. 自定义数据转换

```tsx
const outputConfig: OutputConfig = {
  transform: rows => {
    return rows.map(row => ({
      ...row,
      createdAt: new Date().toISOString(),
      fullName: `${row.firstName} ${row.lastName}`,
    }));
  },
};
```

### 23. 组合输出配置

```tsx
const outputConfig: OutputConfig = {
  excludeFields: ['id', 'internalField'],
  renameFields: {
    userName: 'username',
    emailAddress: 'email',
  },
  transform: rows => {
    return rows.map(row => ({
      ...row,
      metadata: {
        createdAt: new Date().toISOString(),
        version: '1.0',
      },
    }));
  },
};
```

---

## 完整示例

### 24. 完整的用户信息编辑器

```tsx
import { MultiRowFormEditorV2 } from '@kinvolk/headlamp-plugin/lib';
import {
  InputFieldConfig,
  RowRecord,
  DuplicateConfig,
  BehaviorConfig,
  OutputConfig,
} from '@kinvolk/headlamp-plugin/lib';
import { createValidationRules } from '@kinvolk/headlamp-plugin/lib';

// 字段配置
const userFields: InputFieldConfig[] = [
  {
    id: 'username',
    label: 'Username',
    type: 'text',
    required: true,
    gridXs: 12,
    gridSm: 6,
  },
  {
    id: 'email',
    label: 'Email',
    type: 'email',
    required: true,
    gridXs: 12,
    gridSm: 6,
  },
  {
    id: 'role',
    label: 'Role',
    inputType: 'select',
    selectFn: () => ['Admin', 'Editor', 'Viewer'],
    required: true,
    gridXs: 12,
    gridSm: 4,
  },
  {
    id: 'department',
    label: 'Department',
    inputType: 'select',
    selectFn: () => ['Engineering', 'Design', 'Marketing', 'Sales'],
    gridXs: 12,
    gridSm: 4,
  },
  {
    id: 'active',
    label: 'Active',
    type: 'boolean',
    gridXs: 12,
    gridSm: 4,
  },
  {
    id: 'notes',
    label: 'Notes',
    type: 'text',
    multiline: true,
    rows: 2,
    gridXs: 12,
  },
];

// 重复检测配置
const duplicateConfig: DuplicateConfig = {
  keys: ['email'],
  message: 'Duplicate email address is not allowed',
};

// 行为配置
const behavior: BehaviorConfig = {
  minRows: 1,
  maxRows: 5,
  addButtonText: 'Add User',
  confirmButtonText: 'Save Users',
};

// 输出配置
const outputConfig: OutputConfig = {
  excludeFields: ['id'],
  renameFields: {
    userName: 'username',
    emailAddress: 'email',
  },
  transform: rows => {
    return rows.map(row => ({
      ...row,
      createdAt: new Date().toISOString(),
    }));
  },
};

// 行级验证
const validateRow = (row: RowRecord): Record<string, string> => {
  const errors: Record<string, string> = {};

  // Admin 角色必须指定部门
  if (row.role === 'Admin' && !row.department) {
    errors.department = 'Admin users must specify a department';
  }

  return errors;
};

// 初始数据
const initialUsers: RowRecord[] = [
  {
    id: '1',
    username: 'john_doe',
    email: 'john@example.com',
    role: 'Admin',
    department: 'Engineering',
    active: true,
    notes: 'Senior admin',
  },
];

function UserEditor() {
  const handleConfirm = (data: any[]) => {
    console.log('Saving users:', data);
    // 发送到后端 API
  };

  return (
    <MultiRowFormEditorV2
      fields={userFields}
      initialRows={initialUsers}
      defaultRow={{ active: true }}
      behavior={behavior}
      duplicateConfig={duplicateConfig}
      outputConfig={outputConfig}
      validateRow={validateRow}
      buttonLabel="Edit Users"
      title="User Management"
      description="Add or edit user information below"
      dialogSize="large"
      onConfirm={handleConfirm}
    />
  );
}
```

### 25. 完整的资源标签编辑器

```tsx
import { MultiRowFormEditorV2 } from '@kinvolk/headlamp-plugin/lib';
import { useNamespaces } from '@kinvolk/headlamp-plugin/lib';

// Namespace 数据提供组件
const NamespaceDataProvider: React.FC<{
  dependValue?: string;
  setResRecord: (data: Record<string, any>) => void;
  children?: React.ReactNode;
}> = ({ setResRecord, children }) => {
  const { namespaces } = useNamespaces();

  React.useEffect(() => {
    if (namespaces) {
      const namespaceMap: Record<string, string> = {};
      namespaces.forEach(ns => {
        namespaceMap[ns.metadata.name] = ns.metadata.name;
      });
      setResRecord({ namespaces: namespaceMap });
    }
  }, [namespaces, setResRecord]);

  return <>{children}</>;
};

// 标签字段配置
const tagFields: InputFieldConfig[] = [
  {
    id: 'namespace',
    label: 'Namespace',
    inputType: 'selectFetch',
    fetchDataKey: 'namespaces',
    FetchDataProvider: NamespaceDataProvider,
    required: true,
    gridXs: 12,
    gridSm: 6,
  },
  {
    id: 'key',
    label: 'Key',
    type: 'text',
    required: true,
    gridXs: 12,
    gridSm: 6,
  },
  {
    id: 'value',
    label: 'Value',
    type: 'text',
    required: true,
    gridXs: 12,
    gridSm: 6,
  },
  {
    id: 'environment',
    label: 'Environment',
    inputType: 'select',
    multiSelect: true,
    selectFn: () => ['dev', 'staging', 'prod'],
    gridXs: 12,
    gridSm: 6,
  },
];

function TagEditor() {
  const handleConfirm = (rows: any[]) => {
    // 转换为标签格式
    const labels = rows.map(row => ({
      namespace: row.namespace,
      labels: {
        [row.key]: row.value,
      },
      environments: row.environment,
    }));

    console.log('Labels to apply:', labels);
  };

  return (
    <MultiRowFormEditorV2
      fields={tagFields}
      behavior={{
        minRows: 1,
        maxRows: 10,
        addButtonText: 'Add Label',
      }}
      duplicateConfig={{
        keys: ['namespace', 'key'],
        message: 'Duplicate namespace and key combination',
      }}
      outputConfig={{
        excludeFields: ['id'],
      }}
      buttonLabel="Edit Labels"
      title="Edit Resource Labels"
      description="Add or modify labels for your resources"
      dialogSize="medium"
      onConfirm={handleConfirm}
    />
  );
}
```

---

## 最佳实践

1. **使用 `initialRows` 编辑现有数据**，而不是手动设置 `defaultRow`
2. **重复检测**：使用明确的 `keys` 和 `message` 提供更好的用户体验
3. **行数限制**：设置合理的 `maxRows` 避免性能问题
4. **验证逻辑**：优先使用字段级 `required`，复杂的验证放在 `validateRow` 中
5. **布局优化**：使用 `gridXs`, `gridSm`, `gridMd` 等属性优化表单布局
6. **对话框尺寸**：根据字段数量和复杂度选择合适的 `dialogSize`

---

## 与原组件对比

| 功能                 | MultiRowFormEditor                    | MultiRowFormEditorV2                        |
| -------------------- | ------------------------------------- | ------------------------------------------- |
| 字段类型             | text, select, number, boolean, hidden | + email, password, selectFetch, multiSelect |
| dynamicDisabled      | ✅ 支持                               | ✅ 完全支持                                 |
| dynamicHelperText    | ✅ 支持                               | ✅ 完全支持                                 |
| validation（跨字段） | ✅ 支持                               | ✅ 完全支持                                 |
| outputConfig         | ✅ 支持                               | ✅ 完全支持                                 |
| 重复检测             | ✅ 支持                               | ✅ 支持（API 不同）                         |
| 对话框尺寸           | ✅ 支持                               | ✅ 支持（相同）                             |

---

## 注意事项

1. **selectFetch 数据获取**：当前版本中 `selectFetch` 的数据处理已支持，参考使用示例
2. **行 ID 管理**：如果需要持久化，请确保行 ID 与后端数据一致
3. **性能考虑**：当行数较多时（>50），考虑使用虚拟滚动或分页
4. **类型导入**：确保从正确的路径导入类型

## 布局控制

### 多行表头式布局

**默认行为**：

- 表头行：显示所有字段标签，标签居中对齐，底部有分隔线
- 数据行：只显示输入框，不显示标签，与表头列对齐
- 每个字段默认占满整行（`gridXs=12`）

**布局示例**：

```
┌─────────────────────────────────────────────────────────────────┐
│  表头：    Name    │    Age    │   Role   │    Status   │  删除 │
├─────────────────────────────────────────────────────────────────┤
│  数据行1：[John      │  30      │  Admin   │  Active     │  🗑️] │
├─────────────────────────────────────────────────────────────────┤
│  数据行2：[Alice     │  25      │  Editor  │  Active     │  🗑️] │
└─────────────────────────────────────────────────────────────────┘
```

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'name',
    label: 'Name',
    type: 'text',
    required: true,
    gridXs: 12,
    gridSm: 6,
    gridMd: 3,
  },
  {
    id: 'age',
    label: 'Age',
    type: 'number',
    gridXs: 12,
    gridSm: 6,
    gridMd: 3,
  },
  {
    id: 'role',
    label: 'Role',
    inputType: 'select',
    selectFn: () => ['Admin', 'Editor', 'Viewer'],
    gridXs: 12,
    gridSm: 6,
    gridMd: 3,
  },
  {
    id: 'status',
    label: 'Status',
    type: 'boolean',
    gridXs: 12,
    gridSm: 6,
    gridMd: 3,
  },
];
```

**自定义布局**：

- 通过 `gridXs`、`gridSm`、`gridMd` 等属性控制每行显示的字段数量
- 自动宽度控制：根据表单类型自动调整字段宽度（MultiRowForm 100%，JsonInputForm 80%）

### 错误提示优化

- **自动显示**：提交验证失败时，自动标记所有字段为 `touched` 并显示错误
- **实时反馈**：用户无需逐个点击字段即可看到所有错误

### defaultValuePrefix 支持

- **初始化生效**：不仅在新增行时生效，初始化时也会为空字段生成默认值
- **优先级**：`defaultValue` > `defaultValuePrefix`

### 按钮布局优化

- **DialogActions**：取消和提交按钮在 Dialog 右下角并排显示
- **顺序**：取消（左）| 提交（右）
- **添加行按钮**：保持原位置（MultiRowForm 内部底部）

```tsx
import { MultiRowFormEditorV2 } from '@kinvolk/headlamp-plugin/lib';
import {
  InputFieldConfig,
  RowRecord,
  DuplicateConfig,
  BehaviorConfig,
  OutputConfig,
} from '@kinvolk/headlamp-plugin/lib';
```
