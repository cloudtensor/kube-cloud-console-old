# Load Balancer (负载均衡器) 设计文档

## 1. 概述

Load Balancer 是一个用于管理 Kubernetes 负载均衡器的组件，基于 Kube-OVN 的 `switch-lb-rules.kubeovn.io` CRD 实现。支持负载均衡器的创建、查看、编辑和删除，并提供端口管理、VPC 选择、标签选择等高级功能。

### 主要特性
- 负载均衡器列表展示和详情查看
- 支持创建和编辑负载均衡器
- 端口管理（添加、删除、编辑）
- VPC 选择（通过 DataProvider 动态加载）
- 标签选择（通过 DataProvider 动态加载）
- 支持多端口配置
- 基于 ItemsDialog 的端口管理界面

## 2. 数据结构设计

### 2.1 CRD: switch-lb-rules.kubeovn.io

**API Version:** `kubeovn.io/v1`
**Kind:** `SwitchLBRules`

**资源结构：**
```yaml
apiVersion: kubeovn.io/v1
kind: SwitchLBRules
metadata:
  name: my-load-balancer
  namespace: default
spec:
  vpc: default
  selector:
    app: nginx
    env: prod
  ports:
    - name: http
      protocol: TCP
      port: 80
      targetPort: 8080
    - name: https
      protocol: TCP
      port: 443
      targetPort: 8443
status:
  ...
```

**字段说明：**

| 字段 | 类型 | 描述 |
|------|------|------|
| `vpc` | string | 关联的 VPC 名称 |
| `selector` | object | 标签选择器，用于选择后端 Pod |
| `ports` | array | 端口配置数组 |
| `ports[].name` | string | 端口名称 |
| `ports[].protocol` | string | 协议类型（TCP/UDP） |
| `ports[].port` | number | 服务端口 |
| `ports[].targetPort` | number | 目标端口 |

### 2.2 VPC CRD: vpcs.kubeovn.io

**API Version:** `kubeovn.io/v1`
**Kind:** `Vpc`

用于提供可选择的 VPC 列表。

### 2.3 标签存储 ConfigMap

**命名空间：** `cloud-instance-labels`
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
  labels: '["app=nginx","env=prod"]'
```

### 2.4 内部数据结构

#### LoadBalancerInterface
```typescript
interface LoadBalancerInterface {
  spec: {
    vpc: string;           // VPC 名称
    selector: object;      // 标签选择器
    ports: Port[];         // 端口数组
  };
  status?: {
    // 状态信息
  };
}

interface Port {
  name: string;           // 端口名称
  protocol: string;       // 协议（TCP/UDP）
  port: number;           // 服务端口
  targetPort: number;     // 目标端口
}
```

#### VirtualPortInterface
```typescript
interface VirtualPortInterface {
  name: string;           // 端口名称
  protocol: string;       // 协议
  port: string;           // 服务端口（字符串形式）
  targetPort: string;     // 目标端口（字符串形式）
}
```

**注意：** VirtualPort 的端口字段使用字符串类型，以适应表单编辑场景。

## 3. 核心函数说明

### 3.1 LoadBalancer 类

继承自 `KubeObject<LoadBalancerInterface>`，封装了负载均衡器的完整操作逻辑。

```typescript
export class LoadBalancer extends KubeObject<LoadBalancerInterface> {
  static readonly kind = 'SwitchLBRules';
  static readonly apiName = 'switchlbrules';
  static readonly apiBase = '/apis/kubeovn.io/v1';
  static readonly namespaced = true;
  static readonly isNamespaced = true;
  static readonly isScalable = true;
}
```

### 3.2 VirtualPort 类

虚拟端口类，继承自 `KubeObject<VirtualPortInterface>`，用于在 ItemsDialog 中管理端口状态。

```typescript
export class VirtualPort extends KubeObject<VirtualPortInterface> {
  static readonly kind = 'VirtualPort';
  static readonly apiName = 'ports';
  static readonly isNamespaced = false;
  static readonly isScalable = false;

  constructor(data: VirtualPortInterface) {
    super(data);
  }

  static fromPort(port: Port): VirtualPort {
    return new VirtualPort({
      name: port.name,
      protocol: port.protocol,
      port: port.port.toString(),
      targetPort: port.targetPort.toString(),
    });
  }

  toPort(): Port {
    return {
      name: this.jsonData.name,
      protocol: this.jsonData.protocol,
      port: parseInt(this.jsonData.port),
      targetPort: parseInt(this.jsonData.targetPort),
    };
  }
}
```

**关键方法：**

- `fromPort()`: 将 Port 对象转换为 VirtualPort 对象
- `toPort()`: 将 VirtualPort 对象转换回 Port 对象

### 3.3 VPCDataProvider

提供 VPC 列表的数据提供者。

```typescript
export const VPCDataProvider = new CRIListProvider({
  apiBase: '/apis/kubeovn.io/v1',
  apiName: 'vpcs',
  apiKind: 'Vpc',
  isNamespaced: false,
  title: 'VPC',
  dataExtractor: (data: any[]) => data.map(item => ({
    name: item.metadata.name,
    value: item.metadata.name,
  })),
});
```

**功能：**
- 从 `vpcs.kubeovn.io` CRD 获取 VPC 列表
- 提供名称和值用于下拉选择

### 3.4 LabelDataProvider

提供标签列表的数据提供者，支持根据 VPC 动态过滤。

```typescript
export const LabelDataProvider = new ConfigMapListProvider({
  namespace: 'cloud-instance-labels',
  title: 'Label',
  dataExtractor: (data: any[]) => {
    const labels = data.flatMap(cm => parseLabelsFromConfigMap(cm));
    return labels.map(label => ({
      name: `${label.key}=${label.value}`,
      value: `${label.key}=${label.value}`,
    }));
  },
});
```

**parseLabelsFromConfigMap 函数：**
```typescript
export function parseLabelsFromConfigMap(configMap: any): Array<{key: string; value: string}> {
  const labelsString = configMap.data?.labels || '[]';
  const labelsArray = JSON.parse(labelsString);
  return labelsArray.map((labelStr: string) => {
    const [key, value] = labelStr.split('=');
    return { key, value };
  });
}
```

### 3.5 getAuthorization()

获取负载均衡器的授权信息。

```typescript
function getAuthorization(props: any, obj: any): any {
  return {
    delete: props.api.delete(obj),
    update: props.api.update(obj),
    patch: props.api.patch(obj),
  };
}
```

### 3.6 lbDisplayComponent

负载均衡器的列表显示组件。

```typescript
export function lbDisplayComponent(props: any): JSX.Element {
  return (
    <KubeObjectListLayout
      className="lb"
      columns={[
        ...defaultColumns,
      ]}
      createButton={() => lbCreateComponent()}
      getAuthorization={getAuthorization}
      ...
    />
  );
}
```

### 3.7 lbDetailComponent

负载均衡器的详情页面组件，包含端口管理功能。

```typescript
export function lbDetailComponent(props: any): JSX.Element {
  const [portDialogOpen, setPortDialogOpen] = useState(false);
  const [ports, setPorts] = useState<Port[]>(obj.spec.ports || []);

  return (
    <Details>
      {/* 基本信息 */}
      {/* 端口列表 */}
      {/* 操作按钮 */}
      {portDialogOpen && (
        <ItemsDialog
          open={portDialogOpen}
          items={virtualPorts}
          itemClass={VirtualPort}
          onClose={() => setPortDialogOpen(false)}
          onSave={(updatedPorts) => handleSavePorts(updatedPorts)}
          ...
        />
      )}
    </Details>
  );
}
```

### 3.8 lbInputFields

负载均衡器的表单输入字段定义。

```typescript
export const lbInputFields: InputFormField<LoadBalancer>[] = [
  {
    name: 'spec.vpc',
    label: 'VPC',
    component: (props) => (
      <Select
        dataProvider={VPCDataProvider}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    ),
  },
  {
    name: 'spec.selector',
    label: 'Label',
    component: (props) => (
      <Select
        dataProvider={LabelDataProvider}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        dependsOn={[{field: 'spec.vpc', provider: VPCDataProvider}]}
      />
    ),
  },
];
```

## 4. 实现原理

### 4.1 负载均衡器生命周期

#### 创建流程
```
用户点击创建 → 填写表单 → 选择 VPC → 选择 Label → 添加端口 → 提交 → 创建 SwitchLBRules 资源
```

**详细步骤：**
1. 用户点击"Create Load Balancer"按钮
2. 打开创建对话框，显示表单字段
3. 用户填写基本信息（名称、VPC、Label）
4. 通过 ItemsDialog 配置端口信息
5. 用户点击提交
6. `extraJsonData` 将表单数据转换为正确的资源格式
7. 调用 API 创建 `SwitchLBRules` 资源

#### 读取流程
```
API 请求 → 解析资源 → 提取 spec 字段 → 渲染 UI
```

**详细步骤：**
1. 页面加载时请求 `SwitchLBRules` 列表
2. 遍历列表，解析每个资源的 spec 和 status
3. 提取 vpc、selector、ports 等字段
4. 渲染到列表和详情页面

#### 更新流程
```
编辑端口 → ItemsDialog 修改 → 转换为 Port[] → 更新资源 → API 调用
```

#### 删除流程
```
用户确认 → API 删除 → 移除资源
```

### 4.2 端口管理机制

端口管理使用 `ItemsDialog` 组件，结合 `VirtualPort` 类实现。

#### 端口转换流程
```
Port[] → VirtualPort[] → ItemsDialog 编辑 → VirtualPort[] → Port[]
```

**转换代码：**
```typescript
// 加载时转换为 VirtualPort
const virtualPorts = ports.map((port: Port) => VirtualPort.fromPort(port));

// 保存时转换回 Port
const updatedPorts = (items as VirtualPort[]).map((vp: VirtualPort) => vp.toPort());
```

#### ItemsDialog 配置
```typescript
<ItemsDialog
  open={open}
  items={virtualPorts}
  itemClass={VirtualPort}
  title="Manage Ports"
  description="Add, edit, or delete ports for the load balancer."
  columns={[
    {
      header: 'Name',
      field: 'name',
      type: 'text',
      required: true,
    },
    {
      header: 'Protocol',
      field: 'protocol',
      type: 'select',
      options: ['TCP', 'UDP'],
      required: true,
    },
    {
      header: 'Port',
      field: 'port',
      type: 'number',
      required: true,
    },
    {
      header: 'Target Port',
      field: 'targetPort',
      type: 'number',
      required: true,
    },
  ]}
  onSave={onSave}
  onClose={onClose}
/>
```

### 4.3 DataProvider 动态加载

#### VPC 选择
- 使用 `CRIListProvider` 从 `vpcs.kubeovn.io` CRD 加载
- 自动同步 VPC 列表
- 下拉选择时显示 VPC 名称

#### Label 选择
- 使用 `ConfigMapListProvider` 从 `cloud-instance-labels` 命名空间加载
- 通过 `parseLabelsFromConfigMap` 解析标签
- 支持动态过滤（基于 VPC）

#### dependsOn 机制
```typescript
{
  name: 'spec.selector',
  dependsOn: [
    {
      field: 'spec.vpc',
      provider: VPCDataProvider,
    }
  ],
}
```

当 VPC 字段变化时，Label 数据提供者会根据所选 VPC 过滤标签。

### 4.4 表单数据转换

使用 `extraJsonData` 将表单数据转换为 Kubernetes 资源格式。

```typescript
launchCreateResourceDialog({
  item: new LoadBalancer({
    apiVersion: 'kubeovn.io/v1',
    kind: 'SwitchLBRules',
    metadata: {
      name: '',
      namespace: namespace,
    },
    spec: {
      vpc: '',
      selector: {},
      ports: [],
    },
  }),
  fields: lbInputFields,
  extraJsonData: (values: any) => ({
    spec: {
      vpc: values['spec.vpc'],
      selector: parseSelector(values['spec.selector']),
      ports: parsePorts(values.spec.ports),
    },
  }),
});
```

**parseSelector 函数：**
```typescript
function parseSelector(selectorStr: string): object {
  if (!selectorStr) return {};
  const parts = selectorStr.split(',');
  const selector: any = {};
  parts.forEach(part => {
    const [key, value] = part.split('=');
    selector[key] = value;
  });
  return selector;
}
```

**parsePorts 函数：**
```typescript
function parsePorts(ports: any[]): Port[] {
  return ports.map(port => ({
    name: port.name,
    protocol: port.protocol,
    port: parseInt(port.port),
    targetPort: parseInt(port.targetPort),
  }));
}
```

### 4.5 权限控制

通过 `getAuthorization` 函数控制用户操作权限：

```typescript
{
  delete: props.api.delete(obj),   // 删除权限
  update: props.api.update(obj),   // 更新权限
  patch: props.api.patch(obj),     // 补丁权限
}
```

### 4.6 路由注册

在路由配置中注册负载均衡器组件：

```typescript
// /src/cloud/networking/loadBalancer.tsx
import { lbDisplayComponent } from '../components/networking/loadBalancer';

export const loadBalancerRoute = {
  path: 'load-balancer',
  component: () => lbDisplayComponent({ api }),
  title: 'Load Balancer',
  description: 'Manage load balancers',
};
```

## 5. 使用示例

### 5.1 创建负载均衡器

```typescript
// 用户界面操作
1. 点击 "Create Load Balancer" 按钮
2. 填写名称：my-lb
3. 选择 VPC：default
4. 选择 Label：app=nginx
5. 点击 "Manage Ports"
6. 添加端口：
   - Name: http, Protocol: TCP, Port: 80, TargetPort: 8080
   - Name: https, Protocol: TCP, Port: 443, TargetPort: 8443
7. 点击 "Save"
8. 点击 "Create"
```

**生成的资源：**
```yaml
apiVersion: kubeovn.io/v1
kind: SwitchLBRules
metadata:
  name: my-lb
  namespace: default
spec:
  vpc: default
  selector:
    app: nginx
  ports:
    - name: http
      protocol: TCP
      port: 80
      targetPort: 8080
    - name: https
      protocol: TCP
      port: 443
      targetPort: 8443
```

### 5.2 查看负载均衡器

```typescript
// 列表展示
Load Balancers:
- my-lb (default) → VPC: default, Ports: 2
- another-lb (prod) → VPC: prod, Ports: 1

// 详情展示
Name: my-lb
Namespace: default
VPC: default
Selector: app=nginx
Ports:
  - http (TCP: 80 → 8080)
  - https (TCP: 443 → 8443)
```

### 5.3 编辑端口

```typescript
// 用户界面操作
1. 打开负载均衡器详情
2. 点击 "Manage Ports" 按钮
3. 在 ItemsDialog 中修改端口：
   - 选择端口 "http"
   - 修改 TargetPort: 8080 → 8090
4. 点击 "Save"
5. 点击 "Save Changes" 保存到资源
```

### 5.4 删除负载均衡器

```typescript
// 用户界面操作
1. 在列表中找到目标负载均衡器
2. 点击删除按钮
3. 确认删除
4. API 调用删除 SwitchLBRules 资源
```

## 6. 注意事项

1. **VPC 依赖：** 创建负载均衡器前必须确保目标 VPC 存在
2. **端口唯一性：** 同一负载均衡器中端口号不能重复
3. **协议限制：** 目前仅支持 TCP 和 UDP 协议
4. **端口范围：** 端口必须在 1-65535 范围内
5. **标签格式：** Label 选择器必须符合 Kubernetes 标签规范
6. **命名空间：** Load Balancer 是命名空间资源，每个命名空间独立管理
7. **并发控制：** 修改端口时需要处理并发更新场景

## 7. 性能优化

1. **数据缓存：** VPC 和 Label 数据提供者会缓存数据，减少 API 调用
2. **按需加载：** 列表采用虚拟滚动，支持大量数据展示
3. **批量操作：** ItemsDialog 支持批量添加和删除端口
4. **依赖过滤：** Label 选择器根据 VPC 动态过滤，减少无效选项

## 8. 相关文件

- `/src/components/networking/loadBalancer.tsx` - 主要实现文件
- `/src/components/networking/index.tsx` - 导出组件
- `/src/cloud/networking/loadBalancer.tsx` - 路由注册
- `/src/components/common/InputForm.tsx` - 表单输入组件
- `/src/utils/displayClos.tsx` - 显示相关工具函数

## 9. 参考链接

- [Kube-OVN 文档](https://kubeovn.github.io/docs/)
- [Kubernetes CRD 文档](https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definitions/)
- [Kubernetes 标签和选择器](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/)
