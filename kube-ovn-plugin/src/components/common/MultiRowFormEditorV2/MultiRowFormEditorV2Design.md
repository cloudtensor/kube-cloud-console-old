# MultiRowFormEditorV2 设计与原理

## 概述

`MultiRowFormEditorV2` 是对原 `MultiRowFormEditor` 组件的重写版本，核心目标是复用 `MultiRowForm` 的能力，同时保持与原组件的接口兼容性。

---

## 设计目标

1. **复用 `MultiRowForm`**：完全使用 `MultiRowForm` 的核心逻辑，避免重复实现
2. **保持接口兼容**：props 与原 `MultiRowFormEditor` 保持一致
3. **扩展字段类型**：支持 `selectFetch`、`multiSelect` 等更丰富的字段类型
4. **简化代码**：移除重复的状态管理和渲染逻辑
5. **优化多行布局**：在多行模式下使用表头+数据行的表格式布局，提升空间利用率和可读性

---

## 架构设计

### 组件层次结构

```
MultiRowFormEditorV2 (Dialog 包装)
└── MultiRowForm (核心表单)
    ├── RowRenderer (行渲染)
    │   └── FieldFactory (字段渲染)
    └── useMultiRowForm (状态管理)
```

### 组件职责

| 组件                   | 职责                                                         |
| ---------------------- | ------------------------------------------------------------ |
| `MultiRowFormEditorV2` | Dialog 包装、按钮渲染                                        |
| `MultiRowForm`         | 多行表单核心逻辑、行管理、验证、重复检测、输出配置、表头渲染 |
| `RowRenderer`          | 单行渲染、字段布局（支持隐藏标签）                           |
| `FieldFactory`         | 字段类型渲染（支持 `showLabel` 控制）                        |
| `useMultiRowForm`      | 状态管理（rows, errors, duplicates）                         |

---

## 核心实现

### 1. 字段配置映射

原 `RowFieldConfig` 到 `InputFieldConfig` 的映射：

| 原 RowFieldConfig                      | InputFieldConfig     | 说明         |
| -------------------------------------- | -------------------- | ------------ |
| `key`                                  | `id`                 | 字段唯一标识 |
| `type`                                 | `type` / `inputType` | 字段类型     |
| `label`                                | `label`              | 显示标签     |
| `gridXs`, `gridSm`, `gridMd`, `gridLg` | 同上                 | 布局配置     |
| `defaultValue`                         | `defaultValue`       | 默认值       |
| `options`                              | `selectFn`           | Select 选项  |
| `required`                             | `required`           | 必填         |
| `placeholder`                          | `placeholder`        | 占位符       |
| `hidden`                               | `hidden`             | 隐藏         |
| `disabled`                             | `disabled`           | 禁用         |
| `multiline`                            | `multiline`          | 多行         |
| `rows`                                 | `rows`               | 行数         |
| `helperText`                           | `helperText`         | 帮助文本     |

**已支持的高级功能**：

- `dynamicDisabled`：基于表单值的动态禁用
- `dynamicHelperText`：基于表单值的动态帮助文本
- `validation`（跨字段版本）：通过 `validation` 函数的 `context` 参数实现
- **表头式布局**：多行模式下显示统一的表头，数据行隐藏标签，提升空间利用率和对齐效果

### 2. Dialog 包装

`MultiRowFormEditorV2` 负责：

1. 渲染触发按钮（`ActionButton` 或普通 `Button`）
2. 管理 Dialog 的打开/关闭状态
3. 计算对话框尺寸（预设或自定义）
4. 渲染 `MultiRowForm` 在 Dialog 内容中
5. 处理确认/取消回调
6. **在 DialogActions 中显示按钮**（取消在左，提交在右）
7. 通过 `ref` 调用 `MultiRowForm` 的 `handleConfirm` 方法
8. **在 MultiRowForm 中自动渲染表头行，标签居中显示**

**按钮布局**：

- `DialogActions` 右下角并排显示
- 左侧：取消按钮
- 右侧：提交按钮
- "添加新行"按钮保持原位置（`MultiRowForm` 内部底部）

```tsx
<MultiRowFormEditorV2
  fields={fields}
  buttonLabel="Add Item"
  title="Edit Items"
  dialogSize="large"
  onConfirm={handleConfirm}
/>
```

### 3. 数据流

```
用户点击按钮
    ↓
打开 Dialog
    ↓
渲染 MultiRowForm
    ↓
用户编辑字段
    ↓
updateRowField (useMultiRowForm)
    ↓
验证字段 (如果 touched)
    ↓
检测重复
    ↓
用户点击提交 (DialogActions)
    ↓
调用 MultiRowForm.handleConfirm
    ↓
validateAllRows (useMultiRowForm)
    ↓
标记所有字段为 touched 并显示错误
    ↓
如果验证失败，显示错误信息
    ↓
如果验证成功，applyOutputConfig
    ↓
onConfirm(data)
    ↓
关闭 Dialog

**布局说明**：
- 表头行：显示所有字段标签，居中对齐，底部有分隔线
- 数据行：只显示输入框，不显示标签，与表头列对齐
```

### 4. 对话框尺寸配置

支持预设和自定义配置：

```tsx
// 预设配置
dialogSize: 'small' | 'medium' | 'large' | 'full'

// 自定义配置
dialogSize: {
  preset?: 'medium',
  width?: '80vw',
  maxWidth?: '1200px',
}
```

预设尺寸映射：

| 预设   | width | maxWidth |
| ------ | ----- | -------- |
| small  | 50vw  | 600px    |
| medium | 70vw  | 900px    |
| large  | 90vw  | 1600px   |
| full   | 95vw  | none     |

### 5. 按钮风格配置

支持多种按钮风格，通过 `buttonStyle` 属性配置：

```tsx
// 按钮风格配置
buttonStyle: 'icon' | 'button' | 'outlined' | 'contained';
```

按钮风格说明：

| buttonStyle | 渲染组件     | variant   | color   | size   | fullWidth | 说明                                  |
| ----------- | ------------ | --------- | ------- | ------ | --------- | ------------------------------------- |
| `icon`      | `IconButton` | -         | primary | medium | false     | 图标按钮，带 Tooltip（默认）          |
| `button`    | `Button`     | contained | primary | medium | false     | 实心按钮，显示 "Add" 文本             |
| `outlined`  | `Button`     | outlined  | primary | small  | false     | 轮廓按钮，显示 buttonLabel 文本       |
| `contained` | `Button`     | contained | primary | small  | true      | 实心按钮，显示 buttonLabel 文本，全宽 |

**推荐使用场景**：

- `contained`：Tab 区域顶部创建按钮（推荐默认）
- `outlined`：InfoCard 内的操作按钮
- `icon`：工具栏或紧凑空间的操作按钮
- `button`：通用场景的创建按钮

**示例**：

```tsx
// Tab 区域顶部创建按钮（推荐）
<MultiRowFormEditorV2
  buttonStyle="contained"
  buttonLabel="Create Subnet"
  buttonIcon="mdi:plus"
  ...
/>

// InfoCard 内的操作按钮
<MultiRowFormEditorV2
  buttonStyle="outlined"
  buttonLabel="Add Item"
  buttonIcon="mdi:plus"
  ...
/>

// 工具栏图标按钮
<MultiRowFormEditorV2
  buttonStyle="icon"
  buttonIcon="mdi:plus-circle"
  buttonDescription="Add new item"
  ...
/>
```

---

## 支持的字段类型

完全复用 `MultiRowForm` 的字段类型：

| 类型        | 说明     | 配置示例                                               |
| ----------- | -------- | ------------------------------------------------------ |
| text        | 文本输入 | `{ type: 'text' }`                                     |
| number      | 数字输入 | `{ type: 'number' }`                                   |
| email       | 邮箱输入 | `{ type: 'email' }`                                    |
| password    | 密码输入 | `{ type: 'password' }`                                 |
| boolean     | 布尔开关 | `{ type: 'boolean' }`                                  |
| select      | 静态下拉 | `{ inputType: 'select', selectFn: () => [...] }`       |
| selectFetch | 动态下拉 | `{ inputType: 'selectFetch', FetchDataProvider: ... }` |
| multiSelect | 多选     | `{ inputType: 'select', multiSelect: true }`           |
| hidden      | 隐藏字段 | `{ hidden: true }`                                     |

---

## 与原组件对比

| 特性       | MultiRowFormEditor                     | MultiRowFormEditorV2                        |
| ---------- | -------------------------------------- | ------------------------------------------- |
| 核心组件   | 自实现                                 | MultiRowForm                                |
| 字段类型   | text, select, number, boolean, hidden  | + email, password, selectFetch, multiSelect |
| 字段验证   | validation (跨字段)                    | validation (跨字段) + validateRow (行级)    |
| 重复检测   | enabled, fields, customCheck           | keys, allow, message                        |
| 动态行为   | dynamicDisabled, dynamicHelperText     | ✅ 完全支持                                 |
| 输出配置   | transform, excludeFields, renameFields | ✅ 完全支持                                 |
| 对话框尺寸 | ✅                                     | ✅                                          |
| 行管理     | addRow, removeRow                      | ✅ (复用)                                   |
| 验证       | validateRecord (内置) + validateRow    | validateField (内置) + validateRow          |

---

## 性能考虑

### 1. 状态管理

`MultiRowForm` 的状态由 `useMultiRowForm` Hook 管理，`MultiRowFormEditorV2` 只管理 Dialog 状态。

### 2. 渲染优化

- `FieldFactory` 已优化，避免不必要的重渲染
- Dialog 关闭时不卸载内容，保持用户输入

### 3. 大数据量

当行数 > 100 时，建议：

- 设置 `maxRows` 限制
- 考虑虚拟滚动（未来扩展）

---

## 扩展性

### 1. 添加新的对话框尺寸

在 `MultiRowFormEditorV2.tsx` 中修改 `DIALOG_SIZE_PRESETS`：

```tsx
const DIALOG_SIZE_PRESETS: Record<DialogSizePreset, { width: string; maxWidth: string }> = {
  // ... 现有预设
  xlarge: { width: '98vw', maxWidth: 'none' },
};
```

### 2. 自定义按钮渲染

可以通过扩展 `behavior` 配置支持自定义按钮：

```tsx
behavior?: {
  // ... 现有属性
  customActions?: (onConfirm: () => void, onClose: () => void) => React.ReactNode;
}
```

### 3. 自定义 Dialog 头部

可以扩展 props 支持自定义头部：

```tsx
interface MultiRowFormEditorV2Props {
  // ... 现有属性
  customHeader?: React.ReactNode;
}
```

---

## 类型定义

### 核心类型

```tsx
// 对话框尺寸预设
export type DialogSizePreset = 'small' | 'medium' | 'large' | 'full';

// 对话框尺寸配置
export interface DialogSizeConfig {
  preset?: DialogSizePreset;
  width?: string;
  maxWidth?: string;
}

// 输出配置（来自 MultiRowForm）
export interface OutputConfig {
  transform?: (records: RowRecord[]) => RowRecord[];
  excludeFields?: string[];
  renameFields?: Record<string, string>;
}

// 组件 Props
export interface MultiRowFormEditorV2Props {
  // 字段配置
  fields: InputFieldConfig[];

  // 行数据配置
  initialRows?: RowRecord[];
  defaultRow?: Partial<RowRecord>;

  // 验证配置
  validateRow?: (row: RowRecord, allRows: RowRecord[]) => Record<string, string>;
  validateAll?: (rows: RowRecord[]) => boolean;

  // 重复检测配置
  duplicateConfig?: DuplicateConfig;

  // 输出配置（预留）
  outputConfig?: OutputConfig;

  // 行为配置
  behavior?: BehaviorConfig;

  // 回调
  onConfirm?: (data: any) => void;
  onCancel?: () => void;
  onRowsChange?: (rows: RowRecord[]) => void;

  // UI 配置
  title?: string;
  description?: React.ReactNode;
  buttonLabel?: string;
  buttonIcon?: string;
  buttonDescription?: string;
  buttonStyle?: 'icon' | 'button' | 'outlined' | 'contained';
  dialogSize?: DialogSizePreset | DialogSizeConfig;
}
```

---

## 常见问题

### 1. ReferenceError: isMultiRowForm is not defined

**问题描述**：在使用 `MultiRowFormEditorV2` 时，如果在字段配置中使用了 `select` 类型的字段，可能会报错 `ReferenceError: isMultiRowForm is not defined`。

**问题原因**：`SelectField.tsx` 组件直接使用了 `isMultiRowForm` 变量，但没有通过 `useFormContext` 获取该值。

**解决方案**：在 `SelectField.tsx` 中添加 `useFormContext` 的导入和使用：

```tsx
import { useFormContext } from '../FormContext';

export const SelectField: React.FC<FieldProps> = ({ ... }) => {
  const { isMultiRowForm } = useFormContext();  // 添加这一行
  // ...
}
```

**修复位置**：

- 文件：`src/components/common/Form/fields/SelectField.tsx`
- 第 5 行：添加导入 `import { useFormContext } from '../FormContext';`
- 第 60 行：添加 `const { isMultiRowForm } = useFormContext();`

**验证**：修复后重新构建项目，错误应该消失。

---

## 使用示例

### 基础用法

```tsx
<MultiRowFormEditorV2
  fields={[
    {
      id: 'name',
      label: 'Name',
      type: 'text',
      required: true,
    },
    {
      id: 'type',
      label: 'Type',
      inputType: 'select',
      selectFn: () => ['A', 'B', 'C'],
    },
  ]}
  onConfirm={handleConfirm}
/>
```

### 完整配置

```tsx
<MultiRowFormEditorV2
  fields={fields}
  initialRows={initialData}
  defaultRow={{ status: 'active' }}
  behavior={{
    minRows: 1,
    maxRows: 10,
    addButtonText: 'Add Item',
  }}
  duplicateConfig={{
    keys: ['name'],
    message: 'Duplicate name',
  }}
  validateRow={validateRow}
  outputConfig={{
    excludeFields: ['id'],
  }}
  buttonLabel="Edit Items"
  title="Item Editor"
  dialogSize="large"
  onConfirm={handleConfirm}
/>
```

---

## 总结

`MultiRowFormEditorV2` 通过以下设计实现了对 `MultiRowForm` 的完整复用：

1. **零状态重复**：所有表单状态由 `useMultiRowForm` 管理
2. **字段类型完全一致**：直接使用 `InputFieldConfig`
3. **验证机制统一**：使用相同的验证逻辑
4. **UI 层分离**：Dialog 包装与表单逻辑分离

这样的设计既保证了代码复用，又提供了灵活的 UI 配置能力。
