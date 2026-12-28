# Form 组件使用指南

## 目录

1. [快速开始](#快速开始)
2. [基础示例](#基础示例)
3. [输入类型详解](#输入类型详解)
4. [Select 类型详解](#select-类型详解)
5. [验证规则](#验证规则)
6. [高级功能](#高级功能)
7. [布局配置](#布局配置)
8. [事件处理](#事件处理)
9. [完整示例](#完整示例)
10. [FAQ](#faq)

## 快速开始

### 安装

组件位于 `src/components/common/Form`，直接导入使用：

```typescript
import { JsonInputForm } from '@/components/common/Form';
import type { InputFieldConfig } from '@/components/common/Form';
```

### 基础用法

```typescript
function MyComponent() {
  const fields: InputFieldConfig[] = [
    {
      id: 'name',
      label: '名称',
      required: true,
    },
    {
      id: 'email',
      label: '邮箱',
      type: 'email',
    },
  ];

  const handleChange = (json: string) => {
    console.log('JSON:', json);
  };

  return <JsonInputForm fields={fields} onChange={handleChange} showPreview />;
}
```

## 基础示例

### 1. 文本输入

```typescript
{
  id: 'description',
  label: '描述',
  placeholder: '请输入描述',
  helperText: '最多 200 个字符',
  multiline: true,
  rows: 3,
  maxLength: 200,
}
```

### 2. 数字输入

```typescript
{
  id: 'replicas',
  label: '副本数',
  type: 'number',
  required: true,
  defaultValue: 1,
  placeholder: '请输入副本数（1-10）',
  validation: (value) => {
    const num = Number(value);
    if (num < 1 || num > 10) {
      return { isValid: false, message: '副本数必须在 1-10 之间' };
    }
    return { isValid: true };
  },
}
```

### 3. 布尔值

```typescript
{
  id: 'enabled',
  label: '是否启用',
  type: 'boolean',
  defaultValue: true,
  required: true,
}
```

## 输入类型详解

### Text 类型

```typescript
{
  id: 'username',
  label: '用户名',
  type: 'text',
  required: true,
  placeholder: '请输入用户名',
  helperText: '用户名长度 3-20 个字符',
}
```

支持属性：

- `type`: 'text'
- `placeholder`: 占位符
- `helperText`: 帮助文本
- `multiline`: 是否多行
- `rows`: 多行行数

### Number 类型

```typescript
{
  id: 'port',
  label: '端口',
  type: 'number',
  required: true,
  placeholder: '1-65535',
  validation: (value) => {
    const port = Number(value);
    if (port < 1 || port > 65535) {
      return { isValid: false, message: '端口范围 1-65535' };
    }
    return { isValid: true };
  },
}
```

支持属性：

- `type`: 'number'
- `defaultValue`: 默认数字值

### Email 类型

```typescript
{
  id: 'email',
  label: '邮箱',
  type: 'email',
  required: true,
  validation: (value) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return { isValid: false, message: '邮箱格式不正确' };
    }
    return { isValid: true };
  },
}
```

### Boolean 类型

```typescript
{
  id: 'enabled',
  label: '启用',
  type: 'boolean',
  defaultValue: false,
}
```

## Select 类型详解

### 1. 静态 Select（select）

```typescript
{
  id: 'size',
  label: '规格',
  inputType: 'select',
  resKey: 'sizes',  // 数据源 key
  required: true,
  getMenuItemContent: (key, value) => {
    return `${key} (${value} CPU)`;
  },
}
```

数据来源（通过 `resRecord` prop 传递）：

```typescript
<JsonInputForm
  fields={fields}
  resRecord={{
    sizes: {
      small: '2核4G',
      medium: '4核8G',
      large: '8核16G',
    },
  }}
  onChange={handleChange}
/>
```

#### 数据传递机制

静态 Select 的数据通过 `resRecord` prop 传递给 `JsonInputForm`，然后自动传递给各个 Select 字段组件。数据流如下：

1. 父组件定义 `resRecord` 对象
2. 通过 `JsonInputForm` 的 `resRecord` prop 传入
3. `JsonInputForm` 内部通过 `FieldProps` 传递给各字段组件
4. `SelectField` 根据 `field.resKey` 从 `resRecord` 中提取对应数据
5. 渲染选项列表

### 2. 动态 Select（selectFetch）- 基础用法

```typescript
import { MyDataProvider } from './MyDataProvider';

{
  id: 'namespace',
  label: '命名空间',
  inputType: 'selectFetch',
  FetchDataProvider: MyDataProvider,
  required: true,
}
```

#### 数据传递机制

动态 Select 使用 `FetchDataProvider` 组件获取数据，并通过 `setResRecord` 回调将数据存储到 `fetchedDataCache` 中：

```typescript
// FetchDataProvider 的实现
export const MyDataProvider: React.FC<FetchDataProviderProps> = ({
  setResRecord, // 这个回调会将数据存储到 useForm 的 fetchedDataCache
  dependValue,
  children,
}) => {
  useEffect(() => {
    fetchNamespaces().then(data => {
      // 数据被存储到 fetchedDataCache['namespaces']
      setResRecord({ namespaces: data });
    });
  }, []);

  return <>{children}</>;
};
```

数据流：

1. `JsonInputForm` 通过 `useForm` hook 管理 `fetchedDataCache` 状态
2. `FetchDataProvider` 组件通过 `setResRecord` 回调将数据存入 `fetchedDataCache`
3. `JsonInputForm` 将 `getSelectDataSource` 函数通过 `FieldProps` 传递给各字段组件
4. 字段组件调用 `getSelectDataSource(field)` 从 `fetchedDataCache` 中提取数据
5. 渲染选项列表

### 3. 级联 Select

```typescript
// 第一级选择
{
  id: 'region',
  label: '区域',
  inputType: 'selectFetch',
  FetchDataProvider: RegionProvider,
  required: true,
}

// 第二级选择（依赖第一级）
{
  id: 'zone',
  label: '可用区',
  inputType: 'selectFetch',
  dependsOn: 'region',  // 依赖 region 字段
  FetchDataProvider: ZoneProvider,
  fetchDataKey: 'zones',
  required: true,
}
```

#### 级联数据传递机制

级联选择通过 `dependsOn` 字段配置依赖关系，数据传递流程如下：

```typescript
// ZoneProvider 会接收到 dependValue 参数
const ZoneProvider: React.FC<FetchDataProviderProps> = ({
  setResRecord,
  dependValue, // region 字段的当前值（如 'us-west'）
  children,
}) => {
  useEffect(() => {
    if (dependValue) {
      // 根据 dependValue 获取对应区域的数据
      fetchZones(dependValue).then(data => {
        // 存储到 fetchedDataCache['us-west'] 或 fetchedDataCache['us-westzones']
        setResRecord({ [dependValue]: data });
      });
    }
  }, [dependValue]);

  return <>{children}</>;
};
```

数据缓存 key 的生成规则：

- 如果设置了 `fetchDataKey`（如 `'zones'`）：cacheKey = `${dependValue}${fetchDataKey}`
  - 示例：`'us-west' + 'zones'` → `'us-westzones'`
- 如果没有设置 `fetchDataKey`：cacheKey = `dependValue`
  - 示例：`'us-west'` → `'us-west'`

当 `region` 字段的值发生变化时：

1. `JsonInputForm` 检测到 `formValues.region` 变化
2. 使用新的 `region` 值作为 `key` 重新渲染 `FetchDataProvider`
3. `ZoneProvider` 重新获取数据并更新 `fetchedDataCache`
4. `zone` 字段根据新的 `dependValue` 从 `fetchedDataCache` 中获取对应数据
5. 重新渲染选项列表

### 4. 多选（MultiSelect）

```typescript
{
  id: 'tags',
  label: '标签',
  inputType: 'select',
  resKey: 'availableTags',
  multiSelect: true,
  maxSelectCount: 5,
  multiValueFormat: 'array',  // 或 'object'
  required: true,
}
```

多选字段同样支持动态数据获取（`selectFetch` 类型），数据通过 `getSelectDataSource` 统一获取。

输出格式：

- `'array'`: `['tag1', 'tag2', 'tag3']`
- `'object'`: `{ 'tag1': 'Tag 1', 'tag2': 'Tag 2', 'tag3': 'Tag 3' }`

## 验证规则

### 使用内置验证规则

```typescript
import { createValidationRules } from '@/components/common/Form';

const { t } = useTranslation();
const rules = createValidationRules(t);

// 必填
{
  id: 'name',
  label: '名称',
  required: true,  // 使用 required 规则
}

// 邮箱
{
  id: 'email',
  label: '邮箱',
  validation: rules.email,
}

// 端口
{
  id: 'port',
  label: '端口',
  type: 'number',
  validation: rules.port,
}

// IPv4 CIDR
{
  id: 'cidr',
  label: 'CIDR',
  validation: rules.ipv4Cidr,
}
```

### 组合验证规则

```typescript
import { composeValidators } from '@/components/common/Form';

{
  id: 'username',
  label: '用户名',
  required: true,
  validation: composeValidators(
    rules.required,
    rules.minLength(3),
    rules.maxLength(20)
  ),
}
```

### 自定义验证规则

```typescript
{
  id: 'password',
  label: '密码',
  type: 'password',
  required: true,
  validation: (value) => {
    if (!value || value.length < 8) {
      return {
        isValid: false,
        message: '密码长度至少 8 位',
      };
    }
    if (!/[A-Z]/.test(value)) {
      return {
        isValid: false,
        message: '密码必须包含大写字母',
      };
    }
    return { isValid: true };
  },
}
```

## 高级功能

### 1. 字段互斥（Mutual Exclusion）

两个字段只能设置其中一个：

```typescript
{
  id: 'fixedIP',
  label: '固定 IP',
  mutuallyExclusiveWith: 'subnet',
}

{
  id: 'subnet',
  label: '子网',
  mutuallyExclusiveWith: 'fixedIP',
}
```

### 2. withValues 占位符

将字段值映射到不同的 JSON 路径：

```typescript
{
  id: 'replicas',
  label: '副本数',
  type: 'number',
  withValues: {
    // 直接使用当前值
    'spec.replicas': '$thisValue',

    // 引用其他字段
    'metadata.labels.app': '{{$name}}',
    'metadata.annotations.replicas': 'replicas={{replicas}}',

    // 键也可以使用占位符
    'metadata.labels.{{namespace}}': 'app',
  },
}
```

### 3. 键值对象（KeyValueObject）

输入格式：`key=value`，输出格式：对象

```typescript
{
  id: 'env',
  label: '环境变量',
  valueType: 'keyValueObject',
  keyValueObjectConfig: {
    keyValueSeparator: '=',  // 默认 '='
    jsonPath: '$.spec.env',   // 输出路径
  },
}
```

输入：`NODE_ENV=production`

输出：

```json
{
  "spec": {
    "env": {
      "NODE_ENV": "production"
    }
  }
}
```

### 4. JSON 路径

使用 JSON 路径作为字段 ID：

```typescript
{
  id: '$.metadata.name',
  label: '名称',
}

{
  id: '$.spec.replicas',
  label: '副本数',
}

{
  id: '$.spec.containers[0].image',
  label: '镜像',
}
```

### 5. 忽略字段

字段 ID 中包含 `IGNORED_VALUE` 常量的字段不会出现在最终 JSON 中：

```typescript
import { IGNORED_VALUE } from '@/constants';

{
  id: `${IGNORED_VALUE}.tempField`,
  label: '临时字段',
}
```

## JSON 后处理

### 基本用法

`postProcessor` 允许在 JSON 组装完成后对数据进行自定义处理：

```typescript
const postProcessor: JsonPostProcessor = jsonData => {
  // 添加时间戳
  jsonData.metadata = jsonData.metadata || {};
  jsonData.metadata.annotations = jsonData.metadata.annotations || {};
  jsonData.metadata.annotations['created-at'] = new Date().toISOString();

  return jsonData;
};

<JsonInputForm fields={fields} postProcessor={postProcessor} onChange={handleChange} />;
```

### 常见场景

#### 1. 条件添加字段

根据已有数据动态添加字段：

```typescript
const postProcessor = jsonData => {
  // 如果设置了副本数，添加注解
  if (jsonData.spec?.replicas && jsonData.spec.replicas > 1) {
    jsonData.metadata = jsonData.metadata || {};
    jsonData.metadata.annotations = jsonData.metadata.annotations || {};
    jsonData.metadata.annotations['high-availability'] = 'true';
  }

  return jsonData;
};
```

#### 2. 删除字段

删除不需要的字段：

```typescript
const postProcessor = jsonData => {
  // 删除临时字段
  if (jsonData.temp) {
    delete jsonData.temp;
  }

  // 删除空对象
  if (jsonData.metadata && Object.keys(jsonData.metadata).length === 0) {
    delete jsonData.metadata;
  }

  return jsonData;
};
```

#### 3. 修改字段值

对字段值进行转换：

```typescript
const postProcessor = jsonData => {
  // 将名称转为小写
  if (jsonData.metadata?.name) {
    jsonData.metadata.name = jsonData.metadata.name.toLowerCase();
  }

  // 转换数字格式
  if (jsonData.spec?.port) {
    jsonData.spec.port = Number(jsonData.spec.port);
  }

  return jsonData;
};
```

#### 4. 复合字段处理

根据多个字段生成新字段：

```typescript
const postProcessor = jsonData => {
  // 根据配置生成标签
  const labels = [];
  if (jsonData.metadata?.name) {
    labels.push(`app=${jsonData.metadata.name}`);
  }
  if (jsonData.spec?.environment) {
    labels.push(`env=${jsonData.spec.environment}`);
  }

  if (labels.length > 0) {
    jsonData.metadata = jsonData.metadata || {};
    jsonData.metadata.labels = labels.join(',');
  }

  return jsonData;
};
```

#### 5. 数据格式转换

将一种格式转换为另一种格式：

```typescript
const postProcessor = jsonData => {
  // 将扁平化配置转换为嵌套结构
  const { cpu, memory, disk } = jsonData.spec?.resources || {};

  if (cpu || memory || disk) {
    jsonData.spec.resources = {
      requests: {
        ...(cpu && { cpu }),
        ...(memory && { memory }),
      },
      limits: {
        ...(disk && { storage: disk }),
      },
    };
  }

  return jsonData;
};
```

### 完整示例

结合多个处理逻辑：

```typescript
const advancedPostProcessor = jsonData => {
  // 1. 标准化数据
  if (jsonData.metadata?.name) {
    jsonData.metadata.name = jsonData.metadata.name.trim().toLowerCase();
  }

  // 2. 条件添加字段
  if (jsonData.spec?.replicas && jsonData.spec.replicas > 1) {
    jsonData.metadata = jsonData.metadata || {};
    jsonData.metadata.annotations = jsonData.metadata.annotations || {};
    jsonData.metadata.annotations['high-availability'] = 'true';
  }

  // 3. 删除临时字段
  const tempFields = ['temp', 'draft', 'debug'];
  tempFields.forEach(field => {
    if (jsonData[field]) {
      delete jsonData[field];
    }
  });

  // 4. 添加默认值
  jsonData.metadata = jsonData.metadata || {};
  jsonData.metadata.labels = jsonData.metadata.labels || {};
  if (!jsonData.metadata.labels.version) {
    jsonData.metadata.labels.version = 'v1';
  }

  // 5. 数据验证和清理
  if (jsonData.spec?.ports && Array.isArray(jsonData.spec.ports)) {
    jsonData.spec.ports = jsonData.spec.ports
      .filter(port => port && port.containerPort)
      .map(port => ({
        containerPort: Number(port.containerPort),
        ...(port.protocol && { protocol: port.protocol }),
      }));
  }

  return jsonData;
};
```

### 注意事项

1. **不要修改原对象引用**（可选）：如果需要保留原始数据，可以先深拷贝：

   ```typescript
   const postProcessor = jsonData => {
     const copy = JSON.parse(JSON.stringify(jsonData));
     // 处理 copy...
     return copy;
   };
   ```

2. **返回值必须存在**：后处理函数必须返回处理后的对象。

3. **类型安全**：访问嵌套属性时使用可选链操作符 (`?.`) 避免错误。

4. **性能考虑**：避免在每次表单变化时执行耗时操作，可以使用 `useMemo` 缓存处理器。

## 布局配置

```typescript
import { IGNORED_VALUE } from '@/constants';

{
  id: `${IGNORED_VALUE}.tempField`,
  label: '临时字段',
}
```

## 布局配置

### Grid 系统

使用 Material-UI Grid 系统：

```typescript
{
  id: 'field1',
  label: '字段 1',
  gridXs: 12,  // 超小屏幕，占整行
  gridSm: 6,    // 小屏幕，占半行
  gridMd: 4,    // 中等屏幕，占 1/3
  gridLg: 3,    // 大屏幕，占 1/4
  gridXl: 2,    // 超大屏幕，占 1/6
}
```

### 输入框宽度

```typescript
{
  id: 'name',
  label: '名称',
  inputWidth: '50%',  // 或 '200px', '300px' 等
}
```

## 事件处理

### onChange

表单值变化时触发（防抖 500ms）：

```typescript
const handleChange = (json: string | undefined) => {
  if (json) {
    const data = JSON.parse(json);
    console.log('表单数据:', data);
  }
};

<JsonInputForm fields={fields} onChange={handleChange} />;
```

### canSubmit

表单是否可以提交：

```typescript
const [canSubmit, setCanSubmit] = useState(false);

<JsonInputForm
  fields={fields}
  canSubmit={setCanSubmit}
/>

<Button
  disabled={!canSubmit}
  onClick={handleSubmit}
>
  提交
</Button>
```

### onValidationChange

验证状态变化：

```typescript
const handleValidationChange = (isValid: boolean) => {
  console.log('表单验证:', isValid ? '通过' : '失败');
};

<JsonInputForm fields={fields} onValidationChange={handleValidationChange} />;
```

## 完整示例

### 创建 Kubernetes Deployment

```typescript
import React from 'react';
import { JsonInputForm } from '@/components/common/Form';
import type { InputFieldConfig } from '@/components/common/Form';

const CreateDeployment: React.FC = () => {
  const [json, setJson] = useState<string | undefined>();
  const [canSubmit, setCanSubmit] = useState(false);

  const fields: InputFieldConfig[] = [
    // 基本信息部分
    {
      id: '$.metadata.name',
      label: '部署名称',
      required: true,
      gridMd: 6,
    },
    {
      id: '$.metadata.namespace',
      label: '命名空间',
      inputType: 'select',
      resKey: 'namespaces',
      required: true,
      gridMd: 6,
    },
    {
      id: '$.spec.replicas',
      label: '副本数',
      type: 'number',
      defaultValue: 1,
      required: true,
      gridMd: 6,
    },
    {
      id: '$.spec.strategy.type',
      label: '更新策略',
      inputType: 'select',
      resKey: 'strategies',
      defaultValue: 'RollingUpdate',
      gridMd: 6,
    },
    // 容器配置
    {
      id: 'imageName',
      label: '镜像',
      required: true,
      helperText: '例如：nginx:latest',
      withValues: {
        '$.spec.template.spec.containers[0].name': '{{$metadata.name}}',
        '$.spec.template.spec.containers[0].image': '$thisValue',
      },
    },
    {
      id: 'port',
      label: '容器端口',
      type: 'number',
      withValues: {
        '$.spec.template.spec.containers[0].ports[0].containerPort': '$thisValue',
      },
    },
    // 资源限制
    {
      id: 'cpuRequest',
      label: 'CPU 请求',
      type: 'number',
      withValues: {
        '$.spec.template.spec.containers[0].resources.requests.cpu': '$thisValue m',
      },
    },
    {
      id: 'memoryRequest',
      label: '内存请求',
      withValues: {
        '$.spec.template.spec.containers[0].resources.requests.memory': '$thisValue Mi',
      },
    },
  ];

  const handleSubmit = () => {
    if (json && canSubmit) {
      const data = JSON.parse(json);
      // 提交到 API
      console.log('提交数据:', data);
    }
  };

  return (
    <div>
      <JsonInputForm
        fields={fields}
        resRecord={{
          namespaces: {
            default: '默认命名空间',
            production: '生产环境',
            staging: '测试环境',
          },
          strategies: {
            RollingUpdate: '滚动更新',
            Recreate: '重建',
          },
        }}
        onChange={setJson}
        canSubmit={setCanSubmit}
        showPreview
      />

      <Button variant="contained" disabled={!canSubmit} onClick={handleSubmit} sx={{ mt: 2 }}>
        创建部署
      </Button>
    </div>
  );
};

export default CreateDeployment;
```

输出 JSON 示例：

```json
{
  "metadata": {
    "name": "my-app",
    "namespace": "default"
  },
  "spec": {
    "replicas": 3,
    "strategy": {
      "type": "RollingUpdate"
    },
    "template": {
      "spec": {
        "containers": [
          {
            "name": "my-app",
            "image": "nginx:latest",
            "ports": [
              {
                "containerPort": 80
              }
            ],
            "resources": {
              "requests": {
                "cpu": "500 m",
                "memory": "256 Mi"
              }
            }
          }
        ]
      }
    }
  }
}
```

## FAQ

### Q: 如何实现条件显示字段？

A: 使用 `hidden` 属性结合状态控制：

```typescript
const [showAdvanced, setShowAdvanced] = useState(false);

const fields = computedFields(() => [
  // 基本字段
  { id: 'name', label: '名称' },
  // 高级字段
  {
    id: 'advanced',
    label: '高级选项',
    hidden: !showAdvanced,
  },
]);
```

### Q: 如何处理表单重置？

A: 改变 `initialData` 或 key 触发重新初始化：

```typescript
const [resetKey, setResetKey] = useState(0);

const handleReset = () => {
  setResetKey(prev => prev + 1);
};

<JsonInputForm key={resetKey} fields={fields} initialData={{}} />;
```

### Q: SelectFetch 的数据如何更新？

A: 数据会自动缓存，如果需要刷新，可以：

1. 修改 `dependValue`（级联场景）
2. 卸载并重新挂载组件
3. 在 Provider 中实现刷新逻辑

### Q: resRecord 和 fetchedDataCache 有什么区别？

A: 它们分别用于不同类型的 Select 字段，但都通过 `getSelectDataSource` 函数统一访问：

- **resRecord**：用于静态数据，由父组件直接传入
  ```typescript
  <JsonInputForm resRecord={{ sizes: { small: '2核4G' } }} />
  ```
- **fetchedDataCache**：用于动态数据，由 `FetchDataProvider` 通过 `setResRecord` 回调填充
  ```typescript
  // 在 FetchDataProvider 中
  useEffect(() => {
    fetchData().then(data => setResRecord({ key: data }));
  }, []);
  ```

字段组件无需关心数据来源，只需调用 `getSelectDataSource(field)` 即可获取对应的数据源。

### Q: 级联 Select 的数据缓存 key 是如何生成的？

A: 级联 Select 的缓存 key 生成规则如下：

```typescript
// 如果设置 fetchDataKey
cacheKey = formValues[dependsOn] + fetchDataKey;
// 示例：'us-west' + 'zones' → 'us-westzones'

// 如果未设置 fetchDataKey
cacheKey = formValues[dependsOn];
// 示例：'us-west' → 'us-west'
```

这样每个 region 的 zone 数据会单独缓存，避免数据覆盖。

### Q: 如何自定义验证消息？

A: 在验证规则中返回自定义消息：

```typescript
validation: value => ({
  isValid: false,
  message: '自定义错误消息',
});
```

### Q: 多选的值格式如何控制？

A: 使用 `multiValueFormat` 属性：

```typescript
{
  multiValueFormat: 'array',  // ['a', 'b', 'c']
  // 或
  multiValueFormat: 'object',  // { a: 'A', b: 'B', c: 'C' }
}
```

### Q: 如何禁用整个表单？

A: 在所有字段上设置 `disabled: true`：

```typescript
const disabledFields = fields.map(f => ({ ...f, disabled: true }));
```

### Q: JSON 预览的格式如何自定义？

A: 使用 `assembleJsonData` 手动控制：

```typescript
const { assembleJsonData } = useForm(...);
const json = assembleJsonData();

// 自定义格式化
const formatted = JSON.stringify(JSON.parse(json), null, 4);
```
