# MultiRowForm 组件更新说明

## 概述

`MultiRowForm` 组件已完成重大功能扩展，新增了多项高级功能，可直接用于替代 `MultiRowFormEditorV2` 中的自定义实现。

## 新增功能

### 1. 动态禁用 (dynamicDisabled)

**功能**：根据同一行/表单中其他字段的值，动态决定某个字段是否禁用。

**适用范围**：`JsonInputForm` 和 `MultiRowForm`

**使用示例**：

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

- 静态 `disabled` 与动态 `dynamicDisabled` 是 OR 关系
- `formValues` 包含当前行/表单的所有字段值
- `MultiRowForm` 中还可以访问 `allRows` 参数

---

### 2. 动态帮助文本 (dynamicHelperText)

**功能**：根据表单数据动态显示不同的帮助文本。

**适用范围**：`JsonInputForm` 和 `MultiRowForm`

**使用示例**：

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
- 优先级：dynamicHelperText > helperText

---

### 3. 跨字段验证 (validation 扩展)

**功能**：验证函数现在支持访问表单上下文，实现跨字段验证。

**适用范围**：`JsonInputForm` 和 `MultiRowForm`

**使用示例**：

```tsx
const fields: InputFieldConfig[] = [
  { id: 'startTime', label: 'Start Time', type: 'text' },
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

**向后兼容**：

- 旧的单参数签名仍然有效：`validation: (value: any) => ValidationResult`
- 新签名：`validation: (value: any, context?) => ValidationResult`
- `context` 包含：
  - `formValues`: 当前行/表单数据
  - `allRows`: 所有行数据（仅 MultiRowForm）

---

### 4. 输出转换 (outputConfig)

**功能**：对提交的数据进行转换、字段重命名、排除字段等操作。

**适用范围**：仅 `MultiRowForm`

**使用示例**：

```tsx
<MultiRowForm
  fields={fields}
  outputConfig={{
    excludeFields: ['id', '__internalField'],
    renameFields: { userName: 'username', firstName: 'fname' },
    transform: rows =>
      rows.map(row => ({
        ...row,
        updatedAt: new Date().toISOString(),
      })),
  }}
  onConfirm={data => console.log('Transformed:', data)}
/>
```

**处理顺序**：

1. `excludeFields`: 排除指定字段
2. `renameFields`: 字段重命名
3. `transform`: 自定义转换

---

## 与 MultiRowFormEditorV2Plan.md 需求对照

| 需求              | 状态      | 说明                                             |
| ----------------- | --------- | ------------------------------------------------ |
| dynamicDisabled   | ✅ 已实现 | `InputFieldConfig` 新增 `dynamicDisabled` 属性   |
| dynamicHelperText | ✅ 已实现 | `InputFieldConfig` 新增 `dynamicHelperText` 属性 |
| 跨字段验证        | ✅ 已实现 | 扩展 `validation` 函数签名支持 context           |
| outputConfig      | ✅ 已实现 | `MultiRowFormProps` 新增 `outputConfig` 属性     |

## 迁移指南

### 从 MultiRowFormEditorV2 迁移到 MultiRowForm

如果你的 `MultiRowFormEditorV2` 实现了以下自定义功能，现在可以直接使用 `MultiRowForm`：

#### 1. 动态禁用字段

**之前**（自定义实现）：

```tsx
// MultiRowFormEditorV2 中手动实现
const isUrlDisabled = row => row.type !== 'dynamic';
```

**现在**（直接使用）：

```tsx
{
  id: 'url',
  label: 'URL',
  type: 'text',
  dynamicDisabled: ({ formValues }) => formValues.type !== 'dynamic',
}
```

#### 2. 动态帮助文本

**之前**（自定义实现）：

```tsx
// MultiRowFormEditorV2 中手动实现
const getPortHelperText = row => {
  if (row.protocol === 'HTTP') return 'Default: 80';
  if (row.protocol === 'HTTPS') return 'Default: 443';
  return null;
};
```

**现在**（直接使用）：

```tsx
{
  id: 'port',
  label: 'Port',
  type: 'number',
  dynamicHelperText: ({ formValues }) => {
    if (formValues.protocol === 'HTTP') return 'Default: 80';
    if (formValues.protocol === 'HTTPS') return 'Default: 443';
    return null;
  },
}
```

#### 3. 跨字段验证

**之前**（使用 validateRow）：

```tsx
const validateRow = row => {
  if (row.startTime && row.endTime) {
    if (new Date(row.endTime) <= new Date(row.startTime)) {
      return { endTime: 'End time must be after start time' };
    }
  }
  return {};
};
```

**现在**（使用 validation）：

```tsx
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
}
```

#### 4. 输出转换

**之前**（手动处理）：

```tsx
const handleConfirm = rows => {
  const processed = rows.map(row => {
    const { id, ...rest } = row;
    return {
      ...rest,
      username: row.userName,
      updatedAt: new Date().toISOString(),
    };
  });
  onSubmit(processed);
};
```

**现在**（使用 outputConfig）：

```tsx
<MultiRowForm
  fields={fields}
  outputConfig={{
    excludeFields: ['id'],
    renameFields: { userName: 'username' },
    transform: rows =>
      rows.map(row => ({
        ...row,
        updatedAt: new Date().toISOString(),
      })),
  }}
  onConfirm={data => onSubmit(data)}
/>
```

## API 变更

### InputFieldConfig 新增属性

```tsx
export interface InputFieldConfig {
  // ... 现有属性

  /** 动态禁用 - 根据表单/行数据决定是否禁用 */
  dynamicDisabled?: (context: {
    formValues: Record<string, any>;
    allRows?: RowRecord[];
  }) => boolean;

  /** 动态帮助文本 - 根据表单/行数据显示不同内容 */
  dynamicHelperText?: (context: {
    formValues: Record<string, any>;
    allRows?: RowRecord[];
  }) => string | null;
}
```

### ValidationRule 签名扩展

```tsx
export type ValidationRule = (
  value: any,
  context?: {
    formValues: Record<string, any>;
    allRows?: RowRecord[];
  }
) => ValidationResult;
```

### MultiRowFormProps 新增属性

```tsx
export interface MultiRowFormProps {
  // ... 现有属性

  /** 输出转换配置 */
  outputConfig?: {
    excludeFields?: string[];
    renameFields?: Record<string, string>;
    transform?: (rows: RowRecord[]) => RowRecord[];
  };
}
```

## 向后兼容性

所有新功能都是可选的，现有代码无需修改即可正常工作：

- ✅ 旧的 `validation` 单参数签名仍然有效
- ✅ 静态 `disabled` 和 `helperText` 保持不变
- ✅ 不使用 `outputConfig` 时行为与之前一致

## 文档资源

- [MultiRowForm 原理与设计](../Form/docs/MultiRowForm.md)
- [MultiRowForm 使用案例](../Form/docs/MultiRowFormUsage.md)
- [类型定义](../Form/types.ts)
- [多行类型定义](../Form/types-multirow.ts)

## 总结

`MultiRowForm` 现已支持 `MultiRowFormEditorV2Plan.md` 中列出的所有扩展需求：

1. ✅ **动态禁用** - 根据 formValues 动态禁用字段
2. ✅ **动态帮助文本** - 根据 formValues 动态显示帮助文本
3. ✅ **跨字段验证** - validation 函数支持访问 formValues 和 allRows
4. ✅ **输出转换** - outputConfig 支持排除、重命名、转换操作

你可以直接使用 `MultiRowForm` 组件来实现之前需要自定义的功能，减少代码量并保持 API 一致性。
