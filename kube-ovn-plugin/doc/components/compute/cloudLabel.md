# Cloud Label (云标签) 设计文档

## 1. 概述

Cloud Label 是一个用于管理云实例标签的组件，允许为每个 VPC 创建和管理自定义标签。标签采用 key-value 形式存储，并通过 Kubernetes ConfigMap 进行持久化。

### 主要特性
- 支持 VPC 级别的标签管理
- 标签以 key-value 形式存储
- 基于 ConfigMap 实现数据持久化
- 支持标签的增删改查操作

## 2. 数据结构设计

### 2.1 ConfigMap 存储结构

每个 VPC 对应一个 ConfigMap，存储该 VPC 的标签信息。

**命名规范：**
- 命名空间：`cloud-instance-labels`
- ConfigMap 名称：`label-{uuid}`
- 通过 annotation `cloud.res.label.vpc` 关联 VPC

**数据格式：**
```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: label-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  namespace: cloud-instance-labels
  annotations:
    cloud.res.label.vpc: "vpc-name"
data:
  labels: '["key1=value1","key2=value2","key3=value3"]'
```

**data.labels 字段说明：**
- 类型：JSON 字符串数组
- 格式：`["key=value", ...]`
- 示例：`'["app=nginx","env=prod","version=1.0"]'`

### 2.2 内部数据结构

#### CloudLabelInterface
```typescript
interface CloudLabelInterface {
  spec: {
    key: string;      // 标签键
    value: string;    // 标签值
    status: string;   // 标签状态: new/available/deleted
  };
}
```

**字段说明：**
- `key`: 标签键，用于标识标签
- `value`: 标签值，存储具体的标签内容
- `status`: 标签状态
  - `new`: 新创建的标签
  - `available`: 可用的标签
  - `deleted`: 已删除的标签

## 3. 核心函数说明

### 3.1 getLabels()

**功能：** 从 ConfigMap 的 data 字段中解析标签

**实现原理：**
```typescript
function getLabels(labelsString: string): Array<{key: string; value: string}> {
  const labels = JSON.parse(labelsString);
  return labels.map((label: string) => {
    const [key, value] = label.split('=');
    return { key, value };
  });
}
```

**处理流程：**
1. 接收 ConfigMap 的 data.labels 字符串
2. 使用 JSON.parse 解析为数组
3. 对每个元素按 `=` 分割，提取 key 和 value
4. 返回对象数组

### 3.2 configMapLabelsPath()

**功能：** 构建 ConfigMap 的 resource path

**实现原理：**
```typescript
function configMapLabelsPath(name: string): string {
  return `/api/v1/namespaces/cloud-instance-labels/configmaps/${name}`;
}
```

**用途：** 用于 API 请求的 URL 构建

### 3.3 CloudLabel 类

封装了标签的完整操作逻辑。

**主要方法：**

#### 3.3.1 构造函数
```typescript
constructor(vpc: string) {
  this.vpc = vpc;
  this.labels = [];
}
```

#### 3.3.2 addLabel()
```typescript
addLabel(key: string, value: string): void {
  this.labels.push({ key, value });
}
```

#### 3.3.3 removeLabel()
```typescript
removeLabel(index: number): void {
  this.labels.splice(index, 1);
}
```

#### 3.3.4 save()
```typescript
async save(): Promise<void> {
  // 1. 转换为存储格式
  const labelsString = JSON.stringify(
    this.labels.map(l => `${l.key}=${l.value}`)
  );

  // 2. 更新或创建 ConfigMap
  await this.updateConfigMap(labelsString);
}
```

## 4. 实现原理

### 4.1 标签生命周期

#### 创建流程
```
用户输入 → 验证 key/value → 添加到内存 → 保存到 ConfigMap
```

**详细步骤：**
1. 用户在界面输入标签的 key 和 value
2. 前端验证输入格式
3. 将标签添加到组件的 state 中
4. 调用 API 更新 ConfigMap
5. 后端持久化存储

#### 读取流程
```
ConfigMap → API 获取 → 解析 JSON → 渲染 UI
```

**详细步骤：**
1. 根据 VPC 名称查找对应的 ConfigMap
2. 通过 API 获取 ConfigMap 数据
3. 解析 data.labels 字段
4. 转换为内部数据结构
5. 渲染到 UI

#### 更新流程
```
修改标签 → 更新内存 → 重新保存 → ConfigMap 更新
```

#### 删除流程
```
选择标签 → 从内存移除 → 保存 → ConfigMap 更新
```

### 4.2 VPC 与标签的关联

通过 ConfigMap 的 annotation 实现 VPC 与标签的关联：

```typescript
// 获取 VPC 的标签 ConfigMap
async function getVpcLabels(vpcName: string) {
  const configMaps = await api.listConfigMaps('cloud-instance-labels');
  return configMaps.find(cm =>
    cm.metadata.annotations?.['cloud.res.label.vpc'] === vpcName
  );
}
```

**关联方式：**
- ConfigMap metadata.annotations 中添加 `cloud.res.label.vpc` 字段
- 值为关联的 VPC 名称
- 查询时根据此 annotation 过滤

### 4.3 数据持久化机制

#### 写入流程
```typescript
async function saveLabels(vpcName: string, labels: Label[]) {
  const labelsString = JSON.stringify(
    labels.map(l => `${l.key}=${l.value}`)
  );

  const configMap = {
    apiVersion: 'v1',
    kind: 'ConfigMap',
    metadata: {
      name: `label-${uuid()}`,
      namespace: 'cloud-instance-labels',
      annotations: {
        'cloud.res.label.vpc': vpcName
      }
    },
    data: {
      labels: labelsString
    }
  };

  await api.createConfigMap(configMap);
}
```

#### 读取流程
```typescript
async function loadLabels(vpcName: string) {
  const configMap = await getVpcLabels(vpcName);
  if (!configMap) return [];

  return getLabels(configMap.data.labels);
}
```

### 4.4 前端状态管理

```typescript
const [labels, setLabels] = useState<CloudLabelInterface[]>([]);
const [editing, setEditing] = useState(false);

// 添加标签
const handleAdd = (key: string, value: string) => {
  setLabels([...labels, {
    spec: { key, value, status: 'new' }
  }]);
};

// 删除标签
const handleDelete = (index: number) => {
  setLabels(labels.filter((_, i) => i !== index));
};

// 保存标签
const handleSave = async () => {
  await saveLabels(vpcName, labels);
  setEditing(false);
};
```

## 5. 使用示例

### 5.1 创建标签

```typescript
const cloudLabel = new CloudLabel('my-vpc');
cloudLabel.addLabel('app', 'nginx');
cloudLabel.addLabel('env', 'production');
await cloudLabel.save();
```

### 5.2 查询标签

```typescript
const labels = await loadLabels('my-vpc');
console.log(labels);
// 输出: [{ key: 'app', value: 'nginx' }, { key: 'env', value: 'production' }]
```

### 5.3 更新标签

```typescript
const labels = await loadLabels('my-vpc');
labels[0].value = 'nginx-2.0';
await saveLabels('my-vpc', labels);
```

### 5.4 删除标签

```typescript
let labels = await loadLabels('my-vpc');
labels = labels.filter(l => l.key !== 'env');
await saveLabels('my-vpc', labels);
```

## 6. 注意事项

1. **命名空间限制：** 标签 ConfigMap 必须在 `cloud-instance-labels` 命名空间中
2. **唯一性：** 每个 VPC 只能有一个对应的标签 ConfigMap
3. **标签格式：** 必须遵循 `key=value` 格式，key 和 value 不能包含 `=` 字符
4. **并发控制：** 需要处理并发更新场景，避免数据覆盖
5. **性能考虑：** 大量标签时，考虑分页或懒加载

## 7. 相关文件

- `/src/components/compute/cloudLabel.tsx` - 主要实现文件
- `/src/utils/displayClos.tsx` - 显示相关工具函数
- `/src/cloud/index.tsx` - 云资源接口定义

## 8. 参考链接

- [Kubernetes ConfigMap 文档](https://kubernetes.io/docs/concepts/configuration/configmap/)
