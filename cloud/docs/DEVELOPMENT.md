# 云资源管理插件 - 开发规范文档

> **版本**: v1.0  
> **日期**: 2026-03-13

---

## 一、代码规范

### 1.1 TypeScript 规范

#### 1.1.1 类型定义

```typescript
// ✅ 正确：使用接口定义对象形状
interface VPC {
  name: string;
  cidr: string;
  subnets?: Subnet[];
}

// ✅ 正确：使用类型别名定义联合类型
type Status = 'available' | 'pending' | 'error';

// ❌ 错误：避免使用 any
type Data = any;

// ✅ 正确：使用 unknown 替代 any
type Data = unknown;
```

#### 1.1.2 函数定义

```typescript
// ✅ 正确：明确返回类型
function getVPCName(vpc: VPC): string {
  return vpc.name;
}

// ✅ 正确：使用箭头函数
const handleSubmit = (values: FormValues): Promise<void> => {
  return api.createVPC(values);
};

// ✅ 正确：异步函数
async function fetchVPCs(): Promise<VPC[]> {
  const response = await api.getVPCs();
  return response.items;
}
```

### 1.2 React 组件规范

#### 1.2.1 组件结构

```typescript
// ✅ 正确：函数组件 + Hooks
import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

interface VPCListProps {
  vpcs: VPC[];
  onCreate: () => void;
}

export const VPCList: React.FC<VPCListProps> = ({ vpcs, onCreate }) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  const handleRefresh = useCallback(() => {
    setLoading(true);
    // ...
  }, []);

  return (
    <div>
      {/* ... */}
    </div>
  );
};

// ✅ 正确：默认导出
export default VPCList;
```

#### 1.2.2 Hooks 使用规范

```typescript
// ✅ 正确：Hooks 调用顺序
const Component = () => {
  const { t } = useTranslation();
  const [state, setState] = useState();
  const ref = useRef();
  
  useEffect(() => {
    // ...
  }, []);

  const callback = useCallback(() => {
    // ...
  }, []);

  return <div />;
};

// ❌ 错误：条件调用 Hooks
const Component = () => {
  if (condition) {
    const [state, setState] = useState(); // ❌
  }
};
```

### 1.3 命名规范

| 类型           | 规范           | 示例              |
| -------------- | -------------- | ----------------- |
| 组件           | PascalCase     | `VPCList`         |
| 函数/变量      | camelCase      | `getVPCName`      |
| 常量           | UPPER_SNAKE    | `MAX_RETRY_COUNT` |
| 接口/类型      | PascalCase     | `VPCInterface`    |
| 枚举           | PascalCase     | `StatusEnum`      |
| 文件(组件)     | PascalCase     | `VPCList.tsx`     |
| 文件(工具)     | camelCase      | `apiClient.ts`    |

---

## 二、项目结构规范

### 2.1 目录结构

```
src/
├── components/              # 组件目录
│   ├── common/             # 通用组件
│   │   ├── Form/          # 表单组件
│   │   ├── Table/         # 表格组件
│   │   └── Dialog/        # 对话框组件
│   ├── networking/         # 网络模块
│   │   ├── vpc/
│   │   │   ├── index.tsx       # 入口导出
│   │   │   ├── VPCList.tsx     # 列表组件
│   │   │   ├── VPCDetail.tsx   # 详情组件
│   │   │   ├── VPCForm.tsx     # 表单组件
│   │   │   └── types.ts        # 类型定义
│   │   └── subnet/
│   ├── compute/            # 计算模块
│   └── ...
├── hooks/                  # 自定义 Hooks
│   ├── useVPC.ts
│   ├── useSubnet.ts
│   └── useForm.ts
├── utils/                  # 工具函数
│   ├── api.ts             # API 封装
│   ├── format.ts          # 格式化工具
│   └── validation.ts      # 验证工具
├── types/                  # 全局类型
│   ├── vpc.ts
│   ├── subnet.ts
│   └── index.ts
├── constants/              # 常量
│   ├── labels.ts
│   └── crd.ts
└── i18n/                   # 国际化
    ├── zh/
    └── en/
```

### 2.2 文件组织

```typescript
// 1. 导入 (按顺序)
import React from 'react';                                    // React
import { useParams } from 'react-router-dom';                // 路由
import { useTranslation } from 'react-i18next';              // 国际化
import { Button } from 'antd';                                // UI 库
import { VPCList } from '@components/networking/vpc';        // 内部组件
import { useVPC } from '@hooks/useVPC';                       // Hooks
import { VPC } from '@types/vpc';                             // 类型
import { VPC_LABEL } from '@constants/labels';                // 常量

// 2. 类型定义
interface Props {
  // ...
}

// 3. 组件定义
export const Component: React.FC<Props> = () => {
  // ...
};

// 4. 默认导出
export default Component;
```

---

## 三、表单开发规范

### 3.1 表单配置

```typescript
// ✅ 正确：使用配置驱动表单
const formConfig: FormConfig = {
  fields: [
    {
      id: 'metadata.name',
      label: t('vpc.name'),
      type: 'text',
      required: true,
      validation: [
        { type: 'required', message: t('validation.required') },
        { type: 'pattern', pattern: /^vpc-/, message: t('vpc.namePattern') },
      ],
    },
    {
      id: 'spec.cidr',
      label: t('vpc.cidr'),
      type: 'text',
      required: true,
      validation: [
        { type: 'cidr', message: t('validation.cidr') },
      ],
    },
  ],
  onSubmit: async values => {
    await createVPC(values);
  },
};
```

### 3.2 表单验证

```typescript
// ✅ 正确：验证函数返回标准格式
interface ValidationResult {
  isValid: boolean;
  message?: string;
}

const validateCIDR = (value: string): ValidationResult => {
  const cidrPattern = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/;
  if (!cidrPattern.test(value)) {
    return { isValid: false, message: 'CIDR 格式不正确' };
  }
  return { isValid: true };
};
```

---

## 四、API 调用规范

### 4.1 API 封装

```typescript
// ✅ 正确：统一封装 API
class VPCApi {
  private readonly basePath = '/apis/kubeovn.io/v1/vpcs';

  async list(labelSelector?: string): Promise<VPCList> {
    const params = new URLSearchParams();
    if (labelSelector) {
      params.append('labelSelector', labelSelector);
    }
    return request(`${this.basePath}?${params}`);
  }

  async get(name: string): Promise<VPC> {
    return request(`${this.basePath}/${name}`);
  }

  async create(vpc: VPC): Promise<VPC> {
    return request(this.basePath, {
      method: 'POST',
      body: JSON.stringify(vpc),
    });
  }

  async update(name: string, vpc: Partial<VPC>): Promise<VPC> {
    return request(`${this.basePath}/${name}`, {
      method: 'PUT',
      body: JSON.stringify(vpc),
    });
  }

  async patch(name: string, patch: PatchOperation[]): Promise<VPC> {
    return request(`${this.basePath}/${name}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json-patch+json' },
      body: JSON.stringify(patch),
    });
  }

  async delete(name: string): Promise<void> {
    return request(`${this.basePath}/${name}`, {
      method: 'DELETE',
    });
  }
}

export const vpcApi = new VPCApi();
```

### 4.2 错误处理

```typescript
// ✅ 正确：统一错误处理
try {
  await vpcApi.create(vpcData);
  message.success(t('common.createSuccess'));
} catch (error) {
  if (error.status === 409) {
    message.error(t('vpc.alreadyExists'));
  } else if (error.status === 403) {
    message.error(t('common.noPermission'));
  } else {
    message.error(t('common.createFailed', { message: error.message }));
  }
  console.error('Create VPC failed:', error);
}
```

---

## 五、国际化规范

### 5.1 翻译键命名

```typescript
// ✅ 正确：分层命名
{
  "vpc": {
    "title": "VPC 网络",
    "create": "创建 VPC",
    "name": "VPC 名称",
    "cidr": "网段",
    "detail": {
      "title": "VPC 详情",
      "subnets": "关联子网"
    }
  },
  "common": {
    "create": "创建",
    "edit": "编辑",
    "delete": "删除",
    "confirm": "确认",
    "cancel": "取消"
  },
  "validation": {
    "required": "此字段不能为空",
    "cidr": "请输入正确的 CIDR 格式"
  }
}
```

### 5.2 使用方式

```typescript
const { t } = useTranslation();

// ✅ 正确：使用翻译键
<Button>{t('common.create')}</Button>

// ✅ 正确：带参数的翻译
message.success(t('vpc.createSuccess', { name: vpcName }));

// ✅ 正确：嵌套键
title={t('vpc.detail.title')}
```

---

## 六、测试规范

### 6.1 单元测试

```typescript
// ✅ 正确：组件测试
import { render, screen, fireEvent } from '@testing-library/react';
import { VPCList } from './VPCList';

describe('VPCList', () => {
  const mockVPCs = [
    { name: 'vpc-1', cidr: '192.168.0.0/16' },
    { name: 'vpc-2', cidr: '10.0.0.0/8' },
  ];

  it('应渲染 VPC 列表', () => {
    render(<VPCList vpcs={mockVPCs} />);
    expect(screen.getByText('vpc-1')).toBeInTheDocument();
    expect(screen.getByText('vpc-2')).toBeInTheDocument();
  });

  it('应触发创建回调', () => {
    const onCreate = jest.fn();
    render(<VPCList vpcs={mockVPCs} onCreate={onCreate} />);
    fireEvent.click(screen.getByText('创建 VPC'));
    expect(onCreate).toHaveBeenCalled();
  });
});
```

### 6.2 测试覆盖率

- 核心功能测试覆盖率 ≥ 80%
- 组件渲染测试
- 用户交互测试
- 边界条件测试

---

## 七、Git 提交规范

### 7.1 提交信息格式

```
<type>(<scope>): <subject>

<body>

<footer>
```

### 7.2 类型说明

| 类型     | 说明                   |
| -------- | ---------------------- |
| feat     | 新功能                 |
| fix      | 修复 Bug               |
| docs     | 文档更新               |
| style    | 代码格式调整           |
| refactor | 重构                   |
| test     | 测试相关               |
| chore    | 构建/工具相关          |

### 7.3 示例

```
feat(vpc): 添加 VPC 创建表单

- 实现 VPC 创建对话框
- 添加表单验证逻辑
- 集成 API 调用

Closes #123
```

---

## 八、性能优化规范

### 8.1 渲染优化

```typescript
// ✅ 正确：使用 React.memo
export const VPCCard = React.memo<VPCCardProps>(({ vpc }) => {
  return <div>{vpc.name}</div>;
});

// ✅ 正确：使用 useMemo
const filteredVPCs = useMemo(() => {
  return vpcs.filter(vpc => vpc.name.includes(searchText));
}, [vpcs, searchText]);

// ✅ 正确：使用 useCallback
const handleDelete = useCallback((name: string) => {
  deleteVPC(name);
}, []);
```

### 8.2 数据获取优化

```typescript
// ✅ 正确：使用缓存
const { data: vpcs, isLoading } = useQuery({
  queryKey: ['vpcs', labelSelector],
  queryFn: () => vpcApi.list(labelSelector),
  staleTime: 30000, // 30秒内不重新获取
});
```

---

## 九、安全规范

### 9.1 输入验证

```typescript
// ✅ 正确：前端验证 + 后端验证
const handleSubmit = async (values: FormValues) => {
  // 前端验证
  const validation = validateForm(values);
  if (!validation.isValid) {
    return;
  }
  
  // 提交后端
  await api.create(values);
};
```

### 9.2 XSS 防护

```typescript
// ✅ 正确：不要直接渲染用户输入
// ❌ 错误
dangerouslySetInnerHTML={{ __html: userInput }}

// ✅ 正确：使用转义
import DOMPurify from 'dompurify';
const clean = DOMPurify.sanitize(userInput);
```

---

## 十、文档规范

### 10.1 代码注释

```typescript
/**
 * VPC 列表组件
 * @param vpcs - VPC 数据列表
 * @param onCreate - 创建回调
 * @param onEdit - 编辑回调
 * @param onDelete - 删除回调
 */
interface VPCListProps {
  vpcs: VPC[];
  onCreate: () => void;
  onEdit: (vpc: VPC) => void;
  onDelete: (vpc: VPC) => void;
}

// 计算可用 IP 数量
const calculateAvailableIPs = (cidr: string): number => {
  // ...
};
```

### 10.2 README 规范

每个模块应包含 README.md:

```markdown
# 模块名称

## 功能说明

## 组件列表

## 使用示例

## API 文档
```
