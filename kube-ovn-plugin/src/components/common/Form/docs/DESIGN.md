# Form 组件设计文档

## 目录

1. [组件概述](#组件概述)
2. [目录结构](#目录结构)
3. [核心概念](#核心概念)
4. [类型定义](#类型定义)
5. [验证规则](#验证规则)
6. [自定义 Hooks](#自定义-hooks)
7. [字段组件](#字段组件)
8. [数据流](#数据流)
9. [JSON 组装](#json-组装)
10. [JSON 后处理](#json-后处理)
11. [性能优化](#性能优化)
12. [扩展性](#扩展性)

## 组件概述

`JsonInputForm` 是一个灵活的、可配置的表单组件，用于构建动态表单并自动将其转换为 JSON 输出。该组件特别适用于 Kubernetes 资源创建场景，支持：

- 多种输入类型（文本、数字、布尔、单选、多选等）
- 实时验证
- 级联选择（依赖其他字段的动态数据获取）
- 字段互斥
- JSON 路径组装
- 预览功能

## 目录结构

```
src/components/common/Form/
├── index.ts                          # 主入口文件
├── types.ts                          # 类型定义
├── validationRules.ts                # 验证规则模块
├── hooks/
│   └── useForm.ts                    # 自定义 hooks
├── components/
│   ├── JsonInputForm.tsx             # 主表单组件
│   ├── ValidationMessage.tsx        # 验证消息组件
│   └── JsonPreview.tsx               # JSON 预览组件
├── fields/
│   ├── index.ts                      # 字段组件导出
│   ├── FieldFactory.tsx              # 字段渲染工厂
│   ├── TextField.tsx                 # 文本输入
│   ├── NumberField.tsx               # 数字输入
│   ├── BooleanField.tsx             # 布尔输入
│   ├── SelectField.tsx               # 静态单选
│   ├── SelectFetchField.tsx         # 动态单选（带数据获取）
│   ├── MultiSelectField.tsx         # 多选
│   └── KeyValueField.tsx            # 键值对象输入
└── docs/
    ├── DESIGN.md                     # 本文档
    └── USAGE.md                      # 使用文档
```

## 核心概念

### 1. 字段配置（InputFieldConfig）

每个表单字段通过 `InputFieldConfig` 接口配置：

```typescript
interface InputFieldConfig {
  id: string; // 字段唯一标识符，也作为 JSON 路径
  label: string; // 字段标签
  type?: 'text' | 'number' | 'email' | 'password' | 'boolean';
  inputType?: 'select' | 'selectFetch'; // 特殊输入类型
  required?: boolean; // 是否必填
  validation?: ValidationRule; // 自定义验证规则
  // ... 更多配置项
}
```

### 2. 验证规则（ValidationRule）

验证规则是一个函数，接收任意值并返回验证结果：

```typescript
type ValidationRule = (value: any) => ValidationResult;

interface ValidationResult {
  isValid: boolean;
  message?: string;
}
```

### 3. 数据提供者（FetchDataProvider）

用于动态获取选择框选项数据的组件：

```typescript
FetchDataProvider?: React.ComponentType<{
  setResRecord: (data: Record<string, any>) => void;
  dependValue?: string;
  children?: React.ReactNode;
}>;
```

### 5. JSON 路径

字段 ID 使用 JSON 路径语法，例如：

- `$.metadata.name` → 对象属性
- `$.spec.replicas` → 嵌套对象属性
- `$.spec.containers[0].name` → 数组元素属性

## 类型定义

### 输入类型

```typescript
export type InputType = 'text' | 'number' | 'email' | 'password' | 'boolean';
export type SelectInputType = 'select' | 'selectFetch';
export type MultiValueFormat = 'array' | 'object';
```

### 验证相关

```typescript
export interface ValidationResult {
  isValid: boolean;
  message?: string;
}

export type ValidationRule = (value: any) => ValidationResult;

export interface ValidationRules {
  required: ValidationRule;
  email: ValidationRule;
  number: ValidationRule;
  minLength: (min: number) => ValidationRule;
  maxLength: (max: number) => ValidationRule;
  ipv4Cidr: ValidationRule;
  ipv4: ValidationRule;
  port: ValidationRule;
}
```

### 配置接口

详细定义见 `types.ts`，包括：

- `InputFieldConfig`: 字段配置
- `ValidationError`: 错误状态
- `JsonInputFormProps`: 表单组件属性
- `FieldProps`: 字段组件属性

## 验证规则

### 内置验证规则

1. **required**: 必填验证
2. **email**: 邮箱格式验证
3. **number**: 数字验证
4. **minLength**: 最小长度验证
5. **maxLength**: 最大长度验证
6. **ipv4Cidr**: IPv4 CIDR 格式验证
7. **ipv4**: IPv4 地址验证
8. **port**: 端口验证（1-65535）

### 使用示例

```typescript
import { createValidationRules, composeValidators } from './validationRules';

const t = useTranslation();
const rules = createValidationRules(t);

// 单个验证器
const field = {
  id: 'email',
  label: 'Email',
  required: true,
  validation: rules.email,
};

// 组合验证器
const field2 = {
  id: 'username',
  label: 'Username',
  required: true,
  validation: composeValidators(rules.required, rules.minLength(3), rules.maxLength(20)),
};
```

### 自定义验证规则

```typescript
const customValidator = (value: any): ValidationResult => {
  if (!value || value.length < 8) {
    return {
      isValid: false,
      message: '密码长度至少 8 位',
    };
  }
  return { isValid: true };
};
```

## 自定义 Hooks

### 1. useFormValidation

负责表单验证逻辑：

```typescript
const {
  errors, // 错误对象
  touched, // 是否触碰过
  isFormValid, // 表单是否有效
  hasTouched, // 是否有字段被触碰
  validateField, // 验证单个字段
  validateForm, // 验证整个表单
  setErrors, // 设置错误
  setTouched, // 设置触碰状态
} = useFormValidation(fields, validationRules, onValidationChange);
```

**特性：**

- 实时验证单个字段
- 失焦时触发验证
- 支持必填、自定义验证
- 多选字段特殊处理

### 2. useJsonAssembly

负责 JSON 数据组装：

```typescript
const { assembleJsonData } = useJsonAssembly(fields, formValues);

const json = assembleJsonData(); // 返回格式化的 JSON 字符串
```

**功能：**

- 将表单值转换为 JSON
- 处理 JSON 路径
- 支持 withValues 占位符替换
- 处理多选字段格式
- 过滤空值和忽略字段

### 3. useForm

主 Hook，整合所有功能：

```typescript
const {
  formValues, // 表单值
  errors, // 错误
  touched, // 触碰状态
  isFormValid, // 表单有效性
  hasTouched, // 是否触碰
  fetchedDataCache, // 获取的数据缓存
  handleFieldChange, // 处理字段变化
  handleBlur, // 处理失焦
  getDisplayValue, // 获取显示值
  isFieldDisabledByMutualExclusion, // 检查互斥禁用
  setFetchedDataCache, // 设置数据缓存
  assembleJsonData, // 组装 JSON
} = useForm(
  fields,
  validationRules,
  initialData,
  onChange,
  canSubmit,
  onValidationChange,
  resRecord
);
```

## 字段组件

### FieldFactory

字段渲染工厂，根据字段配置选择合适的组件：

```typescript
export const FieldFactory: React.FC<FieldProps> = ({ field, ...props }) => {
  if (field.multiSelect) return <MultiSelectField field={field} {...props} />;
  if (field.inputType === 'select') return <SelectField field={field} {...props} />;
  if (field.inputType === 'selectFetch') return <SelectFetchField field={field} {...props} />;
  if (field.type === 'boolean') return <BooleanField field={field} {...props} />;
  if (field.type === 'number') return <NumberField field={field} {...props} />;
  if (field.valueType === 'keyValueObject') return <KeyValueField field={field} {...props} />;
  return <TextFieldComponent field={field} {...props} />;
};
```

### TextField

基础文本输入字段：

- 支持单行、多行
- 支持占位符、帮助文本
- 支持禁用、隐藏

### NumberField

数字输入字段：

- 自动类型转换
- 空值处理
- 范围验证（通过自定义验证规则）

### BooleanField

布尔值输入字段：

- 使用 Select 组件
- 选项：True / False

### SelectField

静态单选字段：

- 内部实现 `getSelectDataSource` 获取数据源
- 从 `resRecord` 获取静态数据
- 支持自定义选项内容渲染

### SelectFetchField

动态单选字段：

- 内部实现 `getSelectDataSource` 获取数据源
- 从 `fetchedDataCache` 获取动态数据
- 支持依赖字段（级联）
- 数据缓存机制
- 内部委托给 SelectField 渲染

### MultiSelectField

多选字段：

- 内部实现 `getSelectDataSource` 获取数据源
- 使用 Autocomplete 组件
- 支持最多选择数量限制
- 支持 checkbox 渲染
- 支持 array/object 两种输出格式

### KeyValueField

键值对输入字段：

- 支持自定义分隔符（默认 '='）
- 输出为对象格式

## 数据流

```
用户输入
   ↓
FieldFactory (根据字段类型选择组件)
   ↓
FieldComponent (onChange)
   ↓
useForm (handleFieldChange)
   ↓
setFormValues (更新状态)
   ↓
useEffect (debounced)
   ↓
validateForm (验证)
   ↓
assembleJsonData (组装 JSON)
   ↓
onChange (外部回调)
```

### 数据源传递机制

为了支持 Select 类型字段的数据获取和渲染，系统采用了 Props 传递的方式，将数据源相关参数直接传递给字段组件，由各字段组件内部实现数据源获取逻辑。

#### 数据源流向

```typescript
// 1. JsonInputForm 组件持有数据源
<JsonInputForm
  resRecord={staticData}         // 静态选择框数据源
  initialData={...}
/>

// 2. useForm hook 管理动态数据缓存和表单值
const {
  formValues,                    // 表单所有字段值
  fetchedDataCache,              // 动态数据缓存
  setFetchedDataCache,
  // ...
} = useForm(...)

// 3. JsonInputForm 将数据源传递给 FieldFactory
<FieldFactory
  field={field}
  value={formValues[field.id]}
  onChange={val => handleFieldChange(field.id, val)}
  onBlur={handleBlur(field.id)}
  error={touched[field.id] ? errors[field.id] : undefined}
  touched={touched[field.id]}
  disabled={field.disabled || isFieldDisabledByMutualExclusion(field.id)}
  resRecord={resRecord}          // 静态数据源
  fetchedDataCache={fetchedDataCache}  // 动态数据缓存
  formValues={formValues}        // 表单所有字段值（用于级联）
/>

// 4. FieldFactory 通过扩展的 FieldProps 传递数据源
interface FieldProps {
  field: InputFieldConfig;
  value: string | number | boolean | string[];
  onChange: (value: any) => void;
  onBlur: () => void;
  error?: string | null;
  touched?: boolean;
  disabled?: boolean;
  // 数据源相关参数
  resRecord?: Record<string, Record<string, string>>;
  fetchedDataCache?: Record<string, Record<string, any>>;
  formValues?: Record<string, string | number | boolean | string[]>;
}

// 5. 各字段组件接收数据源参数并内部实现获取逻辑
export const SelectField: React.FC<FieldProps> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  resRecord,
  fetchedDataCache,
  formValues,
}) => {
  // 内部实现数据源获取逻辑
  const getSelectDataSource = (): Record<string, any> | null => {
    if (field.inputType === 'select') {
      const realResKey = field.dependsOn
        ? (formValues?.[field.dependsOn] as string)
        : field.resKey;
      return resRecord?.[realResKey] || null;
    } else if (field.inputType === 'selectFetch') {
      let cacheKey = field.dependsOn
        ? (formValues?.[field.dependsOn] as string)
        : field.resKey || field.id;
      if (field.fetchDataKey) {
        cacheKey += field.fetchDataKey;
      }
      return fetchedDataCache?.[cacheKey] || null;
    }
    return null;
  };

  const dataSource = getSelectDataSource();
  // ... 渲染逻辑
}
```

#### 设计优势

1. **职责分离**：数据源获取逻辑下沉到具体字段组件，`useForm` Hook 专注于表单状态管理
2. **Props 传递**：不引入 Context，保持现有的数据传递模式
3. **组件独立**：`SelectField`、`MultiSelectField` 可以独立使用，不依赖外部函数
4. **易于测试**：每个字段组件的数据源逻辑可以单独测试
5. **类型安全**：通过 TypeScript 类型定义确保数据源参数正确传递

## JSON 组装

### 基本流程

1. 遍历所有字段
2. 处理不同类型的值：
   - 多选：根据格式转换为 array 或 object
   - 数字：转换为数字或 null
   - 布尔：保留原值
   - 字符串：保留原值，空值转为 null
3. 处理 withValues 占位符
4. 应用 JSON 路径
5. 合并为最终 JSON

### withValues 语法

```typescript
withValues: {
  'spec.replicas': '$thisValue',  // 使用当前字段值
  'metadata.labels.{{fieldId}}': 'fixed-value',  // 字段引用
  'metadata.annotations.{{namespace}}': '{{name}}-annotation',  // 多个引用
}
```

### JSON 路径示例

```typescript
fields: [
  { id: '$.metadata.name', label: 'Name' },
  { id: '$.spec.replicas', label: 'Replicas' },
  { id: '$.spec.containers[0].image', label: 'Image' },
];
```

输出：

```json
{
  "metadata": {
    "name": "my-app"
  },
  "spec": {
    "replicas": 3,
    "containers": [
      {
        "image": "nginx:latest"
      }
    ]
  }
}
```

## JSON 后处理

### 功能说明

JSON 后处理函数 `postProcessor` 允许在 JSON 组装完成后对最终数据进行自定义处理。它接收组装好的 JSON 对象，返回处理后的对象。

### 使用方式

```typescript
const postProcessor: JsonPostProcessor = jsonData => {
  // 添加新字段
  if (jsonData.spec?.replicas) {
    jsonData.metadata.annotations = {
      ...jsonData.metadata.annotations,
      'replica-count': String(jsonData.spec.replicas),
    };
  }

  // 删除字段
  if (jsonData.temp) {
    delete jsonData.temp;
  }

  // 修改字段值
  if (jsonData.metadata?.name) {
    jsonData.metadata.name = jsonData.metadata.name.toLowerCase();
  }

  return jsonData;
};

<JsonInputForm fields={fields} postProcessor={postProcessor} onChange={handleChange} />;
```

### 执行时机

JSON 后处理在 `mergeJsonFromPaths` 返回组装结果之后，`JSON.stringify` 之前执行：

```typescript
const retObj = mergeJsonFromPaths(jsonList);
const processedObj = postProcessor ? postProcessor(retObj) : retObj;
return JSON.stringify(processedObj, null, 2);
```

### 与 withValues 的区别

| 特性     | withValues (字段级)       | postProcessor (全局级) |
| -------- | ------------------------- | ---------------------- |
| 作用范围 | 单个字段                  | 整个 JSON 数据         |
| 数据来源 | 表单字段值 (`formValues`) | 已组装的 JSON 对象     |
| 执行时机 | 字段值处理时              | JSON 组装完成后        |
| 使用场景 | 字段值转换/映射           | 复杂数据处理逻辑       |

### 参数传播

```
JsonInputForm (postProcessor prop)
  → useForm (透传 postProcessor)
    → useJsonAssembly (执行后处理)
```

## 性能优化

### 1. useMemo / useCallback

所有计算密集型操作都使用 `useMemo`，事件处理函数使用 `useCallback`：

```typescript
const assembleJsonData = useCallback(() => {
  // JSON 组装逻辑
}, [formValues, fields, getWithValues]);

const handleFieldChange = useCallback(
  (fieldId, value) => {
    // 处理逻辑
  },
  [fields, touched, validateField]
);
```

### 2. 防抖（Debounce）

表单变化时使用 500ms 防抖：

```typescript
useEffect(() => {
  if (onChange) {
    window.clearTimeout(lastOnChange.current);
    lastOnChange.current = window.setTimeout(() => {
      // onChange 回调
    }, 500);
  }
}, [formValues]);
```

### 3. 数据缓存

通过 `fetchedDataCache` 缓存动态获取的数据，避免重复请求。

### 4. 条件渲染

使用 `hidden` 属性而不是卸载组件来隐藏字段，保持表单状态。

## 扩展性

### 添加新的输入类型

1. 在 `types.ts` 中添加新类型
2. 创建对应的字段组件（如 `DateField.tsx`）
3. 在 `FieldFactory` 中添加渲染逻辑
4. 更新 `fields/index.ts` 导出

### 添加新的验证规则

1. 在 `validationRules.ts` 中添加验证函数
2. 在 `ValidationRules` 接口中声明类型
3. 在 `createValidationRules` 工厂函数中注册

### 自定义数据提供者

实现符合 `FetchDataProvider` 接口的组件：

```typescript
const CustomDataProvider: React.FC<FetchDataProviderProps> = ({
  setResRecord,
  dependValue,
  children,
}) => {
  useEffect(() => {
    // 获取数据
    fetchData(dependValue).then(data => {
      setResRecord({ [dependValue || 'default']: data });
    });
  }, [dependValue]);

  return <>{children}</>;
};
```

### 自定义字段组件

实现符合 `FieldProps` 接口的组件：

```typescript
const CustomField: React.FC<FieldProps & { extraProp: string }> = ({
  field,
  value,
  onChange,
  onBlur,
  error,
  disabled,
  extraProp,
}) => {
  return (
    <div>
      <label>{field.label}</label>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        onBlur={onBlur}
        disabled={disabled}
      />
      {error && <span className="error">{error}</span>}
    </div>
  );
};
```
