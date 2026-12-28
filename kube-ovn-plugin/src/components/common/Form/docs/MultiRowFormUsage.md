# MultiRowForm 使用案例

## 基础用法

### 1. 简单多行表单

```tsx
const fields: InputFieldConfig[] = [
  { id: 'name', label: 'Name', type: 'text', required: true, gridMd: 6 },
  { id: 'age', label: 'Age', type: 'number', gridMd: 6 },
];

<MultiRowForm fields={fields} onConfirm={data => console.log(data)} />;
```

### 2. 初始数据与默认值

```tsx
<MultiRowForm
  fields={fields}
  initialRows={[{ id: '1', name: 'Alice', age: 25 }]}
  defaultRow={{ age: 18 }}
  onConfirm={handleConfirm}
/>
```

### 2.1 使用 defaultValuePrefix 生成唯一默认值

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

## 进阶用法

### 3. 下拉选择

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'country',
    label: 'Country',
    inputType: 'select',
    selectFn: () => ['China', 'USA', 'Japan'],
  },
  { id: 'city', label: 'City', type: 'text' },
];

// 级联下拉
const cascadingFields: InputFieldConfig[] = [
  {
    id: 'category',
    label: 'Category',
    inputType: 'select',
    selectFn: () => ['Electronics', 'Clothing'],
  },
  {
    id: 'subcategory',
    label: 'Subcategory',
    inputType: 'select',
    dependsOn: 'category',
    resKey: 'subcategories',
  },
];

const resRecord = {
  subcategories: { Electronics: 'Phone,Laptop', Clothing: 'Shirt,Pants' },
};
```

### 4. 多选字段

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'tags',
    label: 'Tags',
    inputType: 'select',
    multiSelect: true,
    selectFn: () => ['prod', 'dev', 'test'],
    maxSelectCount: 3,
  },
];
```

## 动态功能 (新增)

### 5. 动态禁用字段

根据其他字段值决定是否禁用：

```tsx
const fields: InputFieldConfig[] = [
  { id: 'type', label: 'Type', inputType: 'select', selectFn: () => ['static', 'dynamic'] },
  {
    id: 'url',
    label: 'URL',
    type: 'text',
    dynamicDisabled: ({ formValues }) => formValues.type !== 'dynamic',
    helperText: 'Only for dynamic type',
  },
];
```

### 6. 动态帮助文本

根据其他字段值显示不同提示：

```tsx
const fields: InputFieldConfig[] = [
  { id: 'protocol', label: 'Protocol', inputType: 'select', selectFn: () => ['HTTP', 'HTTPS'] },
  {
    id: 'port',
    label: 'Port',
    type: 'number',
    dynamicHelperText: ({ formValues }) => {
      if (formValues.protocol === 'HTTP') return 'Default: 80';
      if (formValues.protocol === 'HTTPS') return 'Default: 443';
      return null;
    },
  },
];
```

### 7. 跨字段验证

验证时访问同一行的其他字段：

```tsx
const fields: InputFieldConfig[] = [
  { id: 'startTime', label: 'Start Time', type: 'text' },
  {
    id: 'endTime',
    label: 'End Time',
    type: 'text',
    validation: (value, context) => {
      if (context.formValues.startTime) {
        if (new Date(value) <= new Date(context.formValues.startTime)) {
          return { isValid: false, message: 'End time must be after start time' };
        }
      }
      return { isValid: true };
    },
  },
];
```

**注意**：验证函数支持向后兼容，旧的单参数签名仍然有效。

### 8. 输出转换 (outputConfig)

对提交数据进行转换、重命名、排除字段（仅 MultiRowForm）：

```tsx
<MultiRowForm
  fields={fields}
  outputConfig={{
    excludeFields: ['id', '__tempField'],
    renameFields: { userName: 'username', firstName: 'fname' },
    transform: rows =>
      rows.map(row => ({
        ...row,
        updatedAt: new Date().toISOString(),
      })),
  }}
  onConfirm={data => console.log('Transformed data:', data)}
/>
```

处理顺序：exclude → rename → transform

## 验证功能

### 9. 必填与自定义验证

```tsx
const fields: InputFieldConfig[] = [
  { id: 'email', label: 'Email', type: 'email', required: true },
  {
    id: 'password',
    label: 'Password',
    type: 'password',
    validation: value => {
      if (value.length < 8) {
        return { isValid: false, message: 'Password must be at least 8 characters' };
      }
      return { isValid: true };
    },
  },
];
```

### 10. 行级与全局验证

```tsx
const validateRow = (row: RowRecord, allRows: RowRecord[]) => {
  const errors: Record<string, string> = {};
  if (row.role === 'Admin' && !row.department) {
    errors.department = 'Admin must specify a department';
  }
  return errors;
};

const validateAll = (rows: RowRecord[]) => {
  return rows.length > 0 && rows.every(r => r.active);
};

<MultiRowForm
  fields={fields}
  validateRow={validateRow}
  validateAll={validateAll}
  onConfirm={handleConfirm}
/>;
```

## 重复检测

### 11. 重复检测配置

```tsx
const duplicateConfig: DuplicateConfig = {
  keys: ['email'],
  allow: false,
  message: 'Duplicate email found',
};

// 多字段组合检测
const multiKeyConfig: DuplicateConfig = {
  keys: ['firstName', 'lastName'],
  message: 'Duplicate name',
};

<MultiRowForm fields={fields} duplicateConfig={duplicateConfig} onConfirm={handleConfirm} />;
```

## 行为配置

### 12. 行数限制与按钮文本

```tsx
const behavior: BehaviorConfig = {
  minRows: 1,
  maxRows: 10,
  addButtonText: '+ Add Item',
  confirmButtonText: 'Save All',
  removeButtonText: 'Delete',
};

<MultiRowForm fields={fields} behavior={behavior} onConfirm={handleConfirm} />;
```

## 完整示例

### 13. 用户管理器

```tsx
import { Box, Typography, Dialog, DialogTitle, DialogContent } from '@mui/material';

const userFields: InputFieldConfig[] = [
  { id: 'username', label: 'Username', type: 'text', required: true, gridSm: 6 },
  { id: 'email', label: 'Email', type: 'email', required: true, gridSm: 6 },
  {
    id: 'role',
    label: 'Role',
    inputType: 'select',
    selectFn: () => ['Admin', 'Editor'],
    gridSm: 4,
  },
  {
    id: 'active',
    label: 'Active',
    type: 'boolean',
    dynamicDisabled: ({ formValues }) => formValues.role !== 'Admin',
    gridSm: 4,
  },
  {
    id: 'notes',
    label: 'Notes',
    type: 'text',
    multiline: true,
    dynamicHelperText: ({ formValues }) =>
      formValues.role === 'Admin' ? 'Important admin notes' : 'Optional notes',
    gridSm: 12,
  },
];

const validateRow = (row: RowRecord) => {
  const errors: Record<string, string> = {};
  if (row.role === 'Admin' && !row.active) {
    errors.active = 'Admin must be active';
  }
  return errors;
};

function UserManager() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4">User Management</Typography>
      <MultiRowForm
        fields={userFields}
        validateRow={validateRow}
        duplicateConfig={{ keys: ['email'], message: 'Email must be unique' }}
        behavior={{ minRows: 1, maxRows: 5, addButtonText: 'Add User' }}
        outputConfig={{ excludeFields: ['id'] }}
        onConfirm={data => console.log('Saved:', data)}
      />
    </Box>
  );
}
```

## 布局配置

### 12. 响应式布局配置

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'firstName',
    label: 'First Name',
    type: 'text',
    required: true,
    gridXs: 12, // 手机端占满整行
    gridSm: 6, // 平板端占半行
    gridMd: 4, // 桌面端占 1/3 行
  },
  {
    id: 'lastName',
    label: 'Last Name',
    type: 'text',
    required: true,
    gridXs: 12,
    gridSm: 6,
    gridMd: 4,
  },
  {
    id: 'email',
    label: 'Email',
    type: 'email',
    required: true,
    gridXs: 12,
    gridSm: 12,
    gridMd: 4,
  },
];
```

**说明**：

- 默认 `gridXs=12`，即每个字段占满一行
- 使用 `gridXs`、`gridSm`、`gridMd` 等属性实现响应式布局
- 总和为 12 时占满一行（如两个 `gridMd=6` 的字段并排显示）

### 12.1 自动宽度控制（新特性）

`MultiRowForm` 组件会根据使用场景自动控制字段宽度：

- **在 MultiRowForm 中**：字段宽度自动设为 100%，充分利用 Grid 布局空间
- **在 JsonInputForm 中**：字段宽度保持 80%，为标签和输入框留出间距

```tsx
// MultiRowForm 示例 - 字段自动 100% 宽度
const fields: InputFieldConfig[] = [
  { id: 'name', label: 'Name', type: 'text', gridXs: 3 },
  { id: 'age', label: 'Age', type: 'number', gridXs: 2 },
  { id: 'email', label: 'Email', type: 'email', gridXs: 7 },
];
// gridXs 总和为 12，4 个字段将在同一行显示，每个字段自动 100% 填满其 Grid 单元格
```

**工作原理**：

- 通过 React Context (`FormContext`) 传递当前表单类型
- 字段组件 (`TextField`, `NumberField`, `SelectField`) 根据上下文自动选择宽度
- 用户可以通过 `inputWidth` 属性覆盖自动行为（不推荐）

**兼容性**：

- 完全向后兼容，现有代码无需修改
- `inputWidth` 属性优先级高于自动宽度控制

## 最佳实践

1. **初始化**：使用 `initialRows` 编辑数据，`defaultRow` 设置新行默认值
2. **验证**：字段级用 `required`，跨字段用 `validation`，行级用 `validateRow`
3. **重复检测**：明确指定 `keys` 和 `message`
4. **性能**：设置合理的 `maxRows`，大量数据时考虑分页
5. **布局**：使用 `gridXs`/`gridSm`/`gridMd` 优化响应式布局，默认占满整行，用户自行配置

## 注意事项

1. **向后兼容**：所有新功能都是可选的，旧代码无需修改
2. **类型安全**：TypeScript 提供完整的类型检查
3. **验证签名**：`validation` 支持新旧两种签名，单参数版本仍然有效
4. **宽度控制**：字段宽度由表单类型自动控制，`inputWidth` 可覆盖但不推荐
