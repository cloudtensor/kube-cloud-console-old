# MultiRowFormEditor - 通用多行表单编辑器

一个灵活的 React 组件，用于创建和管理多行表单数据。

## 功能特性

- ✅ 支持多种字段类型：text, select, number, boolean, hidden
- ✅ 动态添加/删除行
- ✅ 实时验证：字段级别和行级别验证
- ✅ 重复检测：可自定义检测字段或使用自定义逻辑
- ✅ 灵活的输出配置：数据转换、字段重命名、字段排除
- ✅ 支持隐藏字段：UI 不显示但参与数据组装
- ✅ 可配置的最小/最大行数限制
- ✅ 完全可自定义的 UI 和行为

## 基本用法

```tsx
import { MultiRowFormEditor, RowFieldConfig } from './MultiRowFormEditor';

const fields: RowFieldConfig[] = [
  {
    key: 'name',
    type: 'text',
    label: 'Name',
    gridXs: 6,
    required: true,
  },
  {
    key: 'value',
    type: 'text',
    label: 'Value',
    gridXs: 6,
    required: true,
  },
];

function MyComponent() {
  return (
    <MultiRowFormEditor
      fields={fields}
      title="Add Items"
      buttonLabel="Items"
      onConfirm={data => console.log(data)}
    />
  );
}
```

## API 文档

### RowFieldConfig

字段配置对象，定义每行的输入字段。

| 属性           | 类型                                                      | 默认值   | 说明                                |
| -------------- | --------------------------------------------------------- | -------- | ----------------------------------- |
| `key`          | `string`                                                  | -        | **必填**。字段唯一标识              |
| `type`         | `'text' \| 'select' \| 'number' \| 'boolean' \| 'hidden'` | `'text'` | 字段类型                            |
| `label`        | `string`                                                  | -        | 字段显示标签                        |
| `gridXs`       | `number`                                                  | -        | Grid xs 布局宽度                    |
| `defaultValue` | `any`                                                     | -        | 字段默认值                          |
| `options`      | `string[]`                                                | -        | select 类型的选项                   |
| `required`     | `boolean`                                                 | `false`  | 是否必填                            |
| `placeholder`  | `string`                                                  | -        | 占位文本                            |
| `hidden`       | `boolean`                                                 | `false`  | 是否隐藏（UI 不显示但参与数据组装） |
| `validation`   | `(value: any) => string \| null`                          | -        | 自定义验证函数，返回错误信息或 null |
| `disabled`     | `boolean`                                                 | `false`  | 是否禁用                            |
| `multiline`    | `boolean`                                                 | `false`  | 是否多行文本（仅 text 类型）        |
| `rows`         | `number`                                                  | -        | 多行文本的行数                      |
| `helperText`   | `string`                                                  | -        | 帮助文本                            |

### DuplicateConfig

重复检测配置对象。

| 属性          | 类型                                    | 默认值 | 说明                                 |
| ------------- | --------------------------------------- | ------ | ------------------------------------ |
| `enabled`     | `boolean`                               | `true` | 是否启用重复检测                     |
| `fields`      | `string[]`                              | -      | 用于检测重复的字段数组，默认全部字段 |
| `customCheck` | `(records: RowRecord[]) => Set<string>` | -      | 自定义重复检测逻辑                   |

### OutputConfig

输出数据配置对象。

| 属性            | 类型                              | 默认值 | 说明                      |
| --------------- | --------------------------------- | ------ | ------------------------- |
| `transform`     | `(records: RowRecord[]) => any[]` | -      | 自定义数据转换函数        |
| `excludeFields` | `string[]`                        | -      | 输出时排除的字段（如 id） |
| `renameFields`  | `Record<string, string>`          | -      | 字段重命名映射            |

### BehaviorConfig

行为配置对象。

| 属性                | 类型        | 默认值              | 说明             |
| ------------------- | ----------- | ------------------- | ---------------- |
| `minRows`           | `number`    | `1`                 | 最小行数         |
| `maxRows`           | `number`    | -                   | 最大行数         |
| `addButtonText`     | `string`    | `'Add Another Row'` | 添加按钮文本     |
| `removeButtonIcon`  | `ReactNode` | `'✕'`               | 删除按钮图标     |
| `showAddButton`     | `boolean`   | `true`              | 是否显示添加按钮 |
| `showDeleteButton`  | `boolean`   | `true`              | 是否显示删除按钮 |
| `confirmButtonText` | `string`    | `'Add'`             | 确认按钮文本     |
| `cancelButtonText`  | `string`    | `'Cancel'`          | 取消按钮文本     |

### MultiRowFormEditor Props

组件的主要属性。

| 属性                | 类型                                         | 必填 | 说明           |
| ------------------- | -------------------------------------------- | ---- | -------------- |
| `fields`            | `RowFieldConfig[]`                           | ✅   | 字段配置数组   |
| `initialRows`       | `RowRecord[]`                                | -    | 初始行数据     |
| `defaultRow`        | `Partial<RowRecord>`                         | -    | 新行的默认值   |
| `validateRow`       | `(row: RowRecord) => Record<string, string>` | -    | 单行验证函数   |
| `validateAll`       | `(rows: RowRecord[]) => boolean`             | -    | 全部行验证函数 |
| `duplicateConfig`   | `DuplicateConfig`                            | -    | 重复检测配置   |
| `outputConfig`      | `OutputConfig`                               | -    | 输出配置       |
| `behavior`          | `BehaviorConfig`                             | -    | 行为配置       |
| `onConfirm`         | `(data: any) => void`                        | -    | 确认回调       |
| `onCancel`          | `() => void`                                 | -    | 取消回调       |
| `onRowsChange`      | `(rows: RowRecord[]) => void`                | -    | 行数据变化回调 |
| `title`             | `string`                                     | -    | 对话框标题     |
| `description`       | `ReactNode`                                  | -    | 对话框描述     |
| `buttonLabel`       | `string`                                     | -    | 触发按钮标签   |
| `buttonIcon`        | `string`                                     | -    | 触发按钮图标   |
| `buttonDescription` | `string`                                     | -    | 触发按钮描述   |

## 使用示例

### 示例 1：基本用法

```tsx
const fields: RowFieldConfig[] = [
  {
    key: 'name',
    type: 'text',
    label: 'Name',
    gridXs: 6,
    required: true,
  },
  {
    key: 'age',
    type: 'number',
    label: 'Age',
    gridXs: 6,
    required: true,
  },
];

<MultiRowFormEditor
  fields={fields}
  buttonLabel="Users"
  onConfirm={data => {
    // data: [{ name: 'John', age: 25 }, ...]
  }}
/>;
```

### 示例 2：带重复检测

```tsx
const duplicateConfig: DuplicateConfig = {
  enabled: true,
  fields: ['name', 'email'], // 检查 name + email 组合是否重复
};

<MultiRowFormEditor fields={fields} duplicateConfig={duplicateConfig} onConfirm={data => {}} />;
```

### 示例 3：自定义验证

```tsx
const validateRow = (row: RowRecord) => {
  const errors: Record<string, string> = {};

  if (row.portMin > row.portMax) {
    errors.portMin = 'Port min must be less than or equal to port max';
  }

  return errors;
};

<MultiRowFormEditor fields={fields} validateRow={validateRow} onConfirm={data => {}} />;
```

### 示例 4：隐藏字段

```tsx
const fields: RowFieldConfig[] = [
  {
    key: 'visibleField',
    type: 'text',
    label: 'Visible Field',
    gridXs: 6,
  },
  {
    key: 'hiddenField',
    type: 'hidden', // UI 不显示
    defaultValue: 'fixed-value', // 但有默认值
  },
];

<MultiRowFormEditor
  fields={fields}
  outputConfig={{
    excludeFields: ['id'], // 排除内部 id 字段
  }}
  onConfirm={data => {
    // data: [{ visibleField: 'abc', hiddenField: 'fixed-value' }, ...]
  }}
/>;
```

### 示例 5：数据转换

```tsx
const outputConfig: OutputConfig = {
  transform: rows => {
    return rows.map(row => ({
      user_name: row.name, // 重命名字段
      user_age: Number(row.age), // 类型转换
      created_at: new Date().toISOString(), // 添加额外字段
    }));
  },
  excludeFields: ['id'],
};

<MultiRowFormEditor
  fields={fields}
  outputConfig={outputConfig}
  onConfirm={data => {
    // data: [
    //   { user_name: 'John', user_age: 25, created_at: '2024-01-01T...' },
    //   ...
    // ]
  }}
/>;
```

### 示例 6：自定义重复检测

```tsx
const duplicateConfig: DuplicateConfig = {
  enabled: true,
  customCheck: records => {
    const duplicateIds = new Set<string>();

    // 自定义逻辑：忽略大小写比较
    const seen = new Set<string>();
    records.forEach(record => {
      const key = record.name.toLowerCase();
      if (seen.has(key)) {
        duplicateIds.add(record.id);
      }
      seen.add(key);
    });

    return duplicateIds;
  },
};

<MultiRowFormEditor fields={fields} duplicateConfig={duplicateConfig} onConfirm={data => {}} />;
```

### 示例 7：路由表（完整示例）

```tsx
const fields: RowFieldConfig[] = [
  {
    key: 'policy',
    type: 'select',
    label: 'Route Policy',
    gridXs: 3,
    options: ['policyDst', 'policySrc'],
    defaultValue: 'policyDst',
    required: true,
  },
  {
    key: 'cidr',
    type: 'text',
    label: 'Route CIDR',
    gridXs: 3.5,
    placeholder: '192.168.1.0/24',
    required: true,
    validation: value => {
      const cidrRegex =
        /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)(\/([0-9]|[1-2][0-9]|3[0-2]))$/;
      if (!cidrRegex.test(value)) {
        return 'Invalid CIDR format';
      }
      return null;
    },
  },
  {
    key: 'nextHopIP',
    type: 'text',
    label: 'Next Hop IP',
    gridXs: 3.5,
    placeholder: '192.168.1.1',
    required: true,
  },
];

const duplicateConfig: DuplicateConfig = {
  enabled: true,
  fields: ['policy', 'cidr', 'nextHopIP'],
};

const outputConfig: OutputConfig = {
  transform: rows =>
    rows.map(row => ({
      policy: row.policy,
      cidr: row.cidr,
      nextHopIP: row.nextHopIP,
    })),
};

<MultiRowFormEditor
  fields={fields}
  duplicateConfig={duplicateConfig}
  outputConfig={outputConfig}
  behavior={{
    minRows: 1,
    addButtonText: 'Add Another Route',
  }}
  title="Add Routes"
  buttonLabel="Routes"
  onConfirm={data => {
    console.log('Routes:', data);
  }}
/>;
```

## 迁移指南

从 `AddRouteButton copy.tsx` 迁移到通用组件：

### 原代码：

```tsx
// 大量重复的验证逻辑、状态管理、UI 渲染代码...
const [routes, setRoutes] = useState([...]);
const [errors, setErrors] = useState({...});
const [duplicates, setDuplicates] = useState(new Set());
// ... 300+ 行代码
```

### 新代码：

```tsx
const fields: RowFieldConfig[] = [
  { key: 'policy', type: 'select', ... },
  { key: 'cidr', type: 'text', ... },
  { key: 'nextHopIP', type: 'text', ... },
];

<MultiRowFormEditor
  fields={fields}
  onConfirm={(data) => afterConfirm(data)}
/>
```

**代码量减少 ~90%**

## 注意事项

1. **ID 字段**：每行自动生成唯一 ID，默认在输出时会排除
2. **隐藏字段**：`type: 'hidden'` 的字段不会在 UI 中显示，但会参与数据组装
3. **验证时机**：
   - 字段输入时实时验证
   - 点击确认时验证所有行
4. **重复检测**：默认使用所有可见字段，可以通过 `fields` 配置自定义检测字段
5. **数据类型**：输入值默认为字符串，需要在 `transform` 中进行类型转换

## 高级用法

参见 `MultiRowFormEditorExamples.tsx` 文件，包含以下完整示例：

- 端口列表配置
- 安全组规则（复杂验证）
- DNS 记录（自定义重复检测）
- 标签/元数据
- 环境变量（条件输出）

## License

MIT
