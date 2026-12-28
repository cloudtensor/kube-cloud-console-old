# JSONPath 工具函数使用规范

## 函数定义位置

- 文件：`src/utils/jsonUtil.tsx`
- 行号：4-15

## 函数签名

```typescript
export function getJsonPathValue(item: { jsonData: object }, jsonPath: string): any;
```

## 功能说明

根据 JSONPath 路径从 `item.jsonData` 中提取值。

### 路径处理规则

- 如果传入的 `jsonPath` 不以 `$` 开头，函数会自动添加 `$` 前缀
- 例如：`.spec.rules[0]` → `$.spec.rules[0]`

## 返回值特点（重要）

**JSONPath 库总是返回一个数组**，即使只匹配到一个结果。

| 查询路径         | 返回值示例                                   |
| ---------------- | -------------------------------------------- |
| `.spec.rules[0]` | `[{ backend: "foo" }]`                       |
| `.spec.rules`    | `[[{ backend: "foo" }, { backend: "bar" }]]` |
| 查询失败         | `null`                                       |

这意味着：

- 外层是 JSONPath 统一返回的结果容器数组
- 内层才是原始查询到的数据
- 如果原始数据本身就是数组，会形成嵌套数组

## 使用示例

### 基础用法

```typescript
const item = {
  jsonData: {
    spec: {
      rules: [{ backend: 'foo' }, { backend: 'bar' }],
    },
  },
};

// 查询 .spec.rules[0]
const result = getJsonPathValue(item, '.spec.rules[0]');
// 返回: [{ backend: "foo" }]
// 需要通过 result[0] 获取实际对象

// 查询 .spec.rules
const result2 = getJsonPathValue(item, '.spec.rules');
// 返回: [[{ backend: "foo" }, { backend: "bar" }]]
```

### 配合解包逻辑使用

参考 `HttpRoute.tsx` 中的处理方式：

```typescript
let ruleData = getJsonPathValue(routeItem, '.spec.rules[0]');

// 解包多层嵌套数组
if (Array.isArray(ruleData)) {
  while (Array.isArray(ruleData) && ruleData.length > 0 && Array.isArray(ruleData[0])) {
    ruleData = ruleData[0];
  }
  if (Array.isArray(ruleData) && ruleData.length > 0 && !Array.isArray(ruleData[0])) {
    ruleData = ruleData[0];
  }
}
```

## 注意事项

1. **返回值始终是数组**：调用方需要根据实际情况解包，不要直接当作对象使用

2. **与 `getJsonPathValueStr` 的区别**：

   - `getJsonPathValue`: 返回原始值（数组包装）
   - `getJsonPathValueStr`: 返回字符串，但对对象数组调用 `toString()` 会得到 `"[object Object]"`

3. **异常处理**：查询失败时返回 `null`，不会抛出异常

4. **空结果**：查询无结果时返回空数组 `[]`
