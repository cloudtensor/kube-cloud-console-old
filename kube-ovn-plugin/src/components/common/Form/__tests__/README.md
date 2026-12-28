# JsonInputForm 单元测试

## 测试文件说明

本目录包含 `JsonInputForm` 组件及其相关 Hook 的单元测试。

### 文件列表

| 文件                        | 描述                                                        |
| --------------------------- | ----------------------------------------------------------- |
| `setupTests.ts`             | 测试环境初始化配置，Mock react-i18next 和 window.matchMedia |
| `validationRules.test.ts`   | 验证规则测试（required, email, number, ipv4 等）            |
| `useFormValidation.test.ts` | 表单验证 Hook 测试                                          |
| `useJsonAssembly.test.ts`   | JSON 组装 Hook 测试                                         |
| `JsonInputForm.test.tsx`    | 主组件渲染和交互测试                                        |
| `SelectFields.test.tsx`     | Select 字段测试（静态、动态、单选、多选）                   |
| `FieldFactory.test.tsx`     | 字段工厂测试                                                |

## 运行测试

### 运行所有测试

```bash
npm test
```

### 监听模式

```bash
npm run test:watch
```

### 生成覆盖率报告

```bash
npm run test:coverage
```

### 运行特定测试文件

```bash
npm test validationRules.test.ts
npm test JsonInputForm.test.tsx
```

## 测试覆盖范围

详细测试场景请查看 `docs/TEST_COVERAGE.md`。

### 核心功能覆盖

- ✅ 验证规则系统（required, email, number, minLength, maxLength, ipv4Cidr, ipv4, port）
- ✅ 表单验证 Hook（单字段验证、全表单验证、错误状态、触摸状态）
- ✅ JSON 组装 Hook（类型转换、占位符替换、嵌套路径、多选、键值对象、postProcessor）
- ✅ 主组件渲染和交互（字段渲染、验证、预览、互斥、动态功能、Grid 布局）
- ✅ 静态 Select 数据（从 resRecord 获取）
- ✅ 动态 SelectFetch（FetchDataProvider、dependsOn、数据缓存）
- ✅ 多选功能（array/object 格式、maxSelectCount、键值对）
- ✅ 字段工厂路由（所有字段类型路由、值传递、事件处理）

## 测试框架

- **Jest**: 测试运行器
- **React Testing Library**: React 组件测试工具
- **@testing-library/jest-dom**: Jest DOM 匹配器

## Mock 配置

测试环境已配置以下 Mock：

### react-i18next

```typescript
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translationMap = {
        'formField.required': '此字段不能为空',
        'formField.email': '请输入有效的邮箱地址',
        // ... 更多翻译
      };
      return translationMap[key] || key;
    },
  }),
}));
```

### window.matchMedia

```typescript
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
  })),
});
```

## 编写新测试

1. 在 `__tests__` 目录下创建新的测试文件
2. 命名规范: `<文件名>.test.tsx` (组件) 或 `<文件名>.test.ts` (工具/Hook)
3. 导入 `setupTests.ts` 自动应用测试配置
4. 使用 `describe` 和 `it` 组织测试用例

### 测试模板

```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { YourComponent } from '../YourComponent';

describe('YourComponent', () => {
  it('should do something', () => {
    render(<YourComponent />);
    expect(screen.getByText('expected text')).toBeInTheDocument();
  });

  it('should handle user interaction', async () => {
    const onChange = jest.fn();
    render(<YourComponent onChange={onChange} />);

    const button = screen.getByRole('button');
    fireEvent.click(button);

    await waitFor(() => {
      expect(onChange).toHaveBeenCalled();
    });
  });
});
```

## 最佳实践

1. **测试用户行为**: 测试用户如何使用组件，而不是实现细节
2. **使用语义化选择器**: 优先使用 `getByLabelText`, `getByRole` 等语义化选择器
3. **异步测试**: 使用 `waitFor` 处理异步操作
4. **Mock 外部依赖**: Mock API 调用、外部库等
5. **边界测试**: 测试正常情况和边界情况

## 常见问题

### 测试失败: "findDOMNode is deprecated"

这是 `@mui/material` 的警告，不影响测试结果。可以通过配置 Jest 忽略:

```javascript
// jest.config.js
module.exports = {
  // ...
  testEnvironmentOptions: {
    customExportConditions: [''],
  },
};
```

### 测试超时

某些测试使用了 `500ms` 防抖，需要调整超时时间:

```typescript
await waitFor(
  () => {
    expect(onChange).toHaveBeenCalled();
  },
  { timeout: 1000 }
);
```

### i18n 翻译问题

如果测试中遇到翻译问题，检查 `setupTests.ts` 中的翻译映射是否完整。
