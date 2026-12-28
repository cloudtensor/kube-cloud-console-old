# MultiRowForm 原理与设计

## 概述

`MultiRowForm` 是一个通用的多行表单编辑组件，设计目标是：

1. **复用现有 Form 组件的能力**：使用相同的 `FieldFactory` 进行字段渲染
2. **支持多行数据管理**：提供行的增删改功能
3. **灵活的验证机制**：支持行内验证和跨行验证
4. **重复检测**：自动检测并标记重复行
5. **与 JsonInputForm 保持一致的 API 设计**

## 架构设计

### 组件结构

```
Form/
├── components/
│   ├── JsonInputForm.tsx        # 单行表单组件
│   ├── MultiRowForm.tsx         # 多行表单组件（新增）
│   ├── RowRenderer.tsx          # 单行渲染器（新增）
│   └── JsonPreview.tsx          # JSON 预览
├── hooks/
│   ├── useForm.ts               # 单行表单 Hook
│   └── useMultiRowForm.ts       # 多行表单 Hook（新增）
├── fields/
│   └── FieldFactory.tsx         # 字段工厂（共用）
├── types.ts                     # 单行表单类型
└── types-multirow.ts           # 多行表单类型（新增）
```

### 核心组件说明

#### 1. MultiRowForm（主组件）

主组件负责：

- 管理多行数据的整体布局
- 渲染所有行
- 提供添加/确认按钮
- 显示重复警告

```tsx
<MultiRowForm
  fields={fields}              // 字段配置
  initialRows={initialData}   // 初始数据
  behavior={{ minRows: 1 }}   // 行为配置
  duplicateConfig={...}       // 重复检测配置
  onConfirm={handleConfirm}   // 确认回调
/>
```

#### 2. RowRenderer（行渲染器）

每行的渲染器，负责：

- 使用 `FieldFactory` 渲染所有字段
- 显示行序号
- 提供删除按钮
- 处理 `selectFetch` 的 `FetchDataProvider`

```tsx
<RowRenderer
  rowId={row.id}
  fields={fields}
  values={rowData}
  errors={rowErrors}
  touched={rowTouched}
  onChange={handleChange}
  onBlur={handleBlur}
  onRemove={handleRemove}
  resRecord={resRecord}
  fetchedDataCache={fetchedDataCache}
/>
```

#### 3. useMultiRowForm（状态管理 Hook）

Hook 负责所有状态管理逻辑：

- 行数据状态 (`rows`)
- 错误状态 (`errors`)
- 触摸状态 (`touched`)
- 重复行状态 (`duplicates`)
- 行操作 (`addRow`, `removeRow`, `updateRowField`)
- 验证逻辑 (`validateAllRows`, `validateRowInternal`)

```tsx
const {
  rows,
  errors,
  duplicates,
  addRow,
  removeRow,
  updateRowField,
  validateAllRows,
  getRowProps, // 获取单行所需的 props
} = useMultiRowForm(fields, initialRows, options);
```

## 设计原则

### 1. 复用优先

**直接复用 FieldFactory**：`RowRenderer` 内部直接使用 `FieldFactory` 渲染字段，避免重复实现字段组件。

```tsx
// RowRenderer.tsx
<FieldFactory
  field={field}
  value={values[field.id]}
  onChange={val => onChange(field.id, val)}
  onBlur={() => onBlur(field.id)}
  error={touched[field.id] ? errors[field.id] : undefined}
  touched={touched[field.id]}
  resRecord={resRecord}
  fetchedDataCache={fetchedDataCache}
  formValues={values}
/>
```

### 2. 关注点分离

- **Hook 管理状态**：`useMultiRowForm` 专注于状态逻辑
- **组件管理 UI**：`MultiRowForm` 和 `RowRenderer` 专注于渲染

### 3. 状态标识

每行使用唯一 ID 进行标识：

```ts
export interface RowRecord {
  id: string; // 唯一标识符
  [key: string]: any;
}
```

ID 生成方式：`row_${Date.now()}_${randomString}`

### 4. 验证分层

| 层级   | 验证内容             | 实现方式                 |
| ------ | -------------------- | ------------------------ |
| 字段级 | required、自定义验证 | `validateField`          |
| 行级   | 行内跨字段验证       | `validateRow` (外部回调) |
| 全局级 | 重复检测、跨行验证   | `validateAll` (外部回调) |

### 5. 布局配置

`MultiRowForm` 使用 MUI `Grid` 组件进行布局，支持响应式设计：

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'name',
    label: 'Name',
    type: 'text',
    gridXs: 12, // 默认占满整行
    gridSm: 6, // 小屏幕占半行
    gridMd: 4, // 中等屏幕占 1/3 行
    gridLg: 3, // 大屏幕占 1/4 行
  },
];
```

**说明**：

- 默认情况下，字段默认 `gridXs=12`，即占满整行（一行显示一个字段）
- 用户可以通过 `gridXs`、`gridSm`、`gridMd`、`gridLg`、`gridXl` 自行配置每行显示的字段数量
- 例如，想让两个字段并排显示，设置 `gridXs=6` 或 `gridMd=6`

### 6. 错误提示机制

`MultiRowForm` 提供了自动显示错误的功能：

1. **字段失去焦点时**：显示该字段的错误
2. **提交验证时**：自动标记所有字段为 `touched`，显示所有错误

```tsx
// validateAllRows 会自动：
// 1. 验证所有行和字段
// 2. 标记所有字段为 touched
// 3. 显示所有错误信息
validateAllRows();
```

**优势**：用户提交时如果验证失败，能立即看到所有错误，无需逐个点击字段。

## 数据流

### 1. 初始化

```
initialRows -> useMultiRowForm
              ↓
        补充 id -> rows 状态
              ↓
        应用 defaultRow
```

### 2. 字段更新

```
用户输入 -> onChange -> updateRowField
                        ↓
                   更新 rows
                        ↓
                   验证字段 (如果 touched)
                        ↓
                   检测重复
                        ↓
                   触发 onChange
```

### 3. 验证流程

```
validateAllRows -> 遍历所有行
                  ↓
              validateRowInternal
                  ↓
              1. 字段验证
              2. 自定义验证
              3. 重复检测
              4. 全局验证
                  ↓
              更新 errors 状态
```

## 支持的字段类型

`MultiRowForm` 继承了 `Form` 的所有字段类型：

| 类型        | 说明     | 配置示例                                               |
| ----------- | -------- | ------------------------------------------------------ |
| text        | 文本输入 | `{ type: 'text' }`                                     |
| number      | 数字输入 | `{ type: 'number' }`                                   |
| boolean     | 布尔开关 | `{ type: 'boolean' }`                                  |
| select      | 静态下拉 | `{ inputType: 'select', selectFn: () => [...] }`       |
| selectFetch | 动态下拉 | `{ inputType: 'selectFetch', FetchDataProvider: ... }` |
| multiSelect | 多选     | `{ inputType: 'select', multiSelect: true }`           |

## 与 JsonInputForm 的对比

| 特性         | JsonInputForm        | MultiRowForm         |
| ------------ | -------------------- | -------------------- |
| 数据模型     | 单对象 `{}`          | 多行数组 `[{}]`      |
| 字段渲染     | FieldFactory         | FieldFactory (复用)  |
| 状态管理     | useForm              | useMultiRowForm      |
| 行管理       | 不适用               | addRow, removeRow    |
| 重复检测     | 不适用               | duplicateConfig      |
| 动态禁用     | ✅ dynamicDisabled   | ✅ dynamicDisabled   |
| 动态帮助文本 | ✅ dynamicHelperText | ✅ dynamicHelperText |
| 跨字段验证   | ✅ validation        | ✅ validation        |
| 输出转换     | ✅ postProcessor     | ✅ outputConfig      |
| selectFetch  | ✅                   | ✅                   |
| multiSelect  | ✅                   | ✅                   |

## 限制与注意事项

### 1. selectFetch 的数据处理

当前版本 `MultiRowForm` 中 `selectFetch` 的数据获取仍需要进一步支持：

```tsx
// RowRenderer.tsx 中
<field.FetchDataProvider
  setResRecord={() => {
    // TODO: Handle fetched data for multi-row form
  }}
>
```

这是因为 `selectFetch` 依赖于全局的 `fetchedDataCache`，而多行场景下可能需要更细粒度的数据管理。

### 2. defaultValuePrefix 支持

`MultiRowForm` 支持 `defaultValuePrefix` 属性，可以为字符串类型的字段生成带前缀的唯一默认值：

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'networkName',
    label: 'Network Name',
    type: 'text',
    defaultValuePrefix: 'net-',
  },
];
```

**说明**：

- `defaultValuePrefix` 只针对 `string` 类型生效
- 不会对 `number` 和 `boolean` 类型生效
- 生成的默认值为：`defaultValuePrefix + generateShort8Uuid()`（8 位随机十六进制字符串）
- 与 `defaultValue` 的关系：`defaultValue` 优先，如果设置了 `defaultValue`，`defaultValuePrefix` 不会生效
- **初始化时生效**：`defaultValuePrefix` 不仅在新增行时生效，在初始化时也会为空字段生成默认值

### 2. 行 ID 的持久化

如果需要持久化行数据，建议将 ID 保存到后端，而不是每次重新生成。

### 3. 性能考虑

当行数较多时（如 > 100 行），建议：

- 使用虚拟滚动
- 限制最大行数 (`behavior.maxRows`)

## 扩展性

### 添加新的行级操作

可以在 `useMultiRowForm` 中添加新方法：

```ts
const copyRow = (id: string) => {
  const row = rows.find(r => r.id === id);
  if (row) {
    setRows(prev => [...prev, { ...row, id: generateId() }]);
  }
};
```

### 自定义行渲染

可以扩展 `RowRenderer` 的 props 来支持自定义渲染：

```ts
export interface RowRendererProps {
  // ... 现有 props
  customRender?: (field: InputFieldConfig, value: any) => React.ReactNode;
}
```

## 高级功能

### 1. 动态禁用 (dynamicDisabled)

根据表单数据动态决定字段是否禁用。

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'type',
    label: 'Type',
    inputType: 'select',
    selectFn: () => ['static', 'dynamic'],
  },
  {
    id: 'url',
    label: 'URL',
    type: 'text',
    dynamicDisabled: ({ formValues }) => formValues.type !== 'dynamic',
  },
];
```

**说明**：

- `dynamicDisabled` 返回 `true` 时字段禁用
- 与静态 `disabled` 是 OR 关系（任一为 true 即禁用）
- 可访问 `formValues`（当前行/表单数据）和 `allRows`（所有行数据，仅 MultiRowForm）

### 2. 动态帮助文本 (dynamicHelperText)

根据表单数据动态显示不同的帮助文本。

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'protocol',
    label: 'Protocol',
    inputType: 'select',
    selectFn: () => ['HTTP', 'HTTPS'],
  },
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

**说明**：

- 返回 `null` 或 `undefined` 时使用静态 `helperText`
- 返回字符串时显示动态帮助文本
- 优先级：dynamicHelperText > helperText

### 3. 跨字段验证 (validation 扩展)

验证函数现在支持访问表单上下文。

```tsx
const fields: InputFieldConfig[] = [
  {
    id: 'startTime',
    label: 'Start Time',
    type: 'text',
  },
  {
    id: 'endTime',
    label: 'End Time',
    type: 'text',
    validation: (value, context) => {
      if (context.formValues.startTime) {
        const start = new Date(context.formValues.startTime);
        const end = new Date(value);
        if (end <= start) {
          return { isValid: false, message: 'End time must be after start time' };
        }
      }
      return { isValid: true };
    },
  },
];
```

**说明**：

- 新签名：`validation: (value: any, context?) => ValidationResult`
- 向后兼容：单参数签名仍然有效
- `context` 包含 `formValues` 和 `allRows`（仅 MultiRowForm）

### 4. 输出转换 (outputConfig)

对提交数据进行转换、重命名、排除等操作（仅 MultiRowForm）。

```tsx
<MultiRowForm
  fields={fields}
  outputConfig={{
    excludeFields: ['id', '__internalField'],
    renameFields: { userName: 'username' },
    transform: rows =>
      rows.map(row => ({
        ...row,
        createdAt: new Date().toISOString(),
      })),
  }}
  onConfirm={data => console.log(data)}
/>
```

**说明**：

- `excludeFields`：排除不需要的字段
- `renameFields`：字段重命名映射
- `transform`：自定义转换函数
- 处理顺序：exclude → rename → transform

## 总结

`MultiRowForm` 通过以下设计实现了与 `JsonInputForm` 的高度复用：

1. **共用 `FieldFactory`**：字段渲染逻辑完全一致
2. **类型兼容**：`InputFieldConfig` 直接复用
3. **API 一致性**：验证、数据源等配置方式保持一致
4. **Hook 模式**：状态管理逻辑分离到 Hook 中
5. **高级功能**：动态禁用、动态帮助文本、跨字段验证、输出转换

这样的设计既保证了代码复用，又提供了多行场景所需的额外功能。
