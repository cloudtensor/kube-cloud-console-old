import { JSONPath } from 'jsonpath-plus';
import React, { useMemo, useState } from 'react';

/**
 * 根据 JSONPath 路径和值构建 JSON 对象
 * @param jsonpath JSONPath 路径，例如 '$.a.b.c' 或 '$[0].name'
 * @param value 要设置的值
 * @returns 构建的 JSON 对象
 */
export function buildJsonFromPath(jsonpath: string, value: any): any {
  // 如果路径是根节点 '$' 或 '$' 后无内容，直接返回值
  if (jsonpath === '$' || jsonpath === '') {
    return value;
  }

  // 移除开头的 '$' 字符
  let path = jsonpath;
  if (path.startsWith('$')) {
    path = path.substring(1);
  }

  // 如果路径以 . 开头，移除开头的点
  if (path.startsWith('.')) {
    path = path.substring(1);
  }

  // 如果没有路径，直接返回值
  if (!path) {
    return value;
  }

  // 解析路径
  const segments = parsePathSegments(path);

  // 从内向外构建对象
  let result = value;
  for (let i = segments.length - 1; i >= 0; i--) {
    const segment = segments[i];
    if (segment.type === 'object') {
      result = { [segment.key]: result };
    } else if (segment.type === 'array') {
      const arr = new Array(segment.index + 1).fill(undefined);
      arr[segment.index] = result;
      result = arr;
    }
  }

  return result;
}

/**
 * 解析路径段
 */
function parsePathSegments(
  path: string
): Array<{ type: 'object' | 'array'; key: string; index: number }> {
  const segments: Array<{ type: 'object' | 'array'; key: string; index: number }> = [];
  const parts = path.split(/\.(?![^\[]*\])/g); // 分割路径，但不分割方括号内的点

  for (const part of parts) {
    // 处理数组索引，例如 [0], [1]
    const arrayMatch = part.match(/^([a-zA-Z0-9_-]+)?\[(\d+)\]$/);
    if (arrayMatch) {
      const key = arrayMatch[1];
      const index = parseInt(arrayMatch[2], 10);

      if (key) {
        segments.push({ type: 'object', key, index: -1 });
      }
      segments.push({ type: 'array', key: '', index });
    }
    // 处理对象属性
    else if (part.match(/^[a-zA-Z_-][a-zA-Z0-9_-]*$/)) {
      segments.push({ type: 'object', key: part, index: -1 });
    }
    // 处理带引号的属性名，例如 ['prop-name'], ["prop.name"]
    else if (part.match(/^['"][^'"]+['"]$/)) {
      const key = part.substring(1, part.length - 1);
      segments.push({ type: 'object', key, index: -1 });
    }
  }

  return segments;
}

/**
 * 合并多个 JSONPath 和值的组合
 * @param items 包含 jsonpath 和 value 的对象数组
 * @returns 合并后的 JSON 对象
 */
export function mergeJsonFromPaths(items: Array<{ jsonpath: string; value: any }>): any {
  let result = {};

  for (const item of items) {
    const partialJson = buildJsonFromPath(item.jsonpath, item.value);
    result = deepMerge(result, partialJson);
  }

  return result;
}

/**
 * 深度合并对象
 */
function deepMerge2(target: any, source: any): any {
  if (Array.isArray(source) && Array.isArray(target)) {
    // 合并数组
    const result = [...target];
    source.forEach((item, index) => {
      if (index < result.length) {
        if (
          typeof item === 'object' &&
          item !== null &&
          typeof result[index] === 'object' &&
          result[index] !== null
        ) {
          result[index] = deepMerge(result[index], item);
        } else {
          result[index] = item;
        }
      } else {
        result.push(item);
      }
    });
    return result;
  } else if (
    typeof source === 'object' &&
    source !== null &&
    typeof target === 'object' &&
    target !== null
  ) {
    // 合并对象
    const result = { ...target };
    Object.keys(source).forEach(key => {
      if (key in result && typeof source[key] === 'object' && source[key] !== null) {
        result[key] = deepMerge(result[key], source[key]);
      } else {
        result[key] = source[key];
      }
    });
    return result;
  } else {
    return source;
  }
}

function deepMerge(
  target: any,
  source: any,
  options: {
    removeEmptyString?: boolean; // 是否删除空字符串节点
    removeNull?: boolean; // 是否删除 null 节点
    removeUndefined?: boolean; // 是否删除 undefined 节点
    removeEmptyArray?: boolean; // 是否删除空数组节点
    removeEmptyObject?: boolean; // 是否删除空对象节点
  } = {}
): any {
  const {
    removeEmptyString = true,
    removeNull = true,
    removeUndefined = true,
    removeEmptyArray = false,
    removeEmptyObject = false,
  } = options;

  // 判断是否需要删除当前节点
  const shouldRemove = (value: any): boolean => {
    if (value === null && removeNull) return true;
    if (value === undefined && removeUndefined) return true;
    if (value === '' && removeEmptyString) return true;
    if (Array.isArray(value) && value.length === 0 && removeEmptyArray) return true;
    if (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      Object.keys(value).length === 0 &&
      removeEmptyObject
    )
      return true;
    return false;
  };

  // 处理空值
  if (shouldRemove(source)) {
    return target;
  }

  // 如果 target 是空值，用 source 替换
  if (target == null) {
    return source;
  }

  // 数组合并
  if (Array.isArray(source) && Array.isArray(target)) {
    const result = [...target];

    source.forEach((item, index) => {
      if (index < result.length) {
        // 如果 source 当前元素需要删除
        if (shouldRemove(item)) {
          // 从数组中删除这个元素
          result.splice(index, 1);
        } else if (
          typeof item === 'object' &&
          item !== null &&
          typeof result[index] === 'object' &&
          result[index] !== null
        ) {
          // 递归合并对象
          result[index] = deepMerge(result[index], item, options);
        } else {
          result[index] = item;
        }
      } else {
        // 只添加不需要删除的元素
        if (!shouldRemove(item)) {
          result.push(item);
        }
      }
    });

    return result;
  }

  // 对象合并
  if (
    typeof source === 'object' &&
    source !== null &&
    typeof target === 'object' &&
    target !== null
  ) {
    const result = { ...target };

    Object.keys(source).forEach(key => {
      const sourceValue = source[key];

      // 如果源值是空值，从结果中删除这个属性
      if (shouldRemove(sourceValue)) {
        delete result[key];
      } else if (
        key in result &&
        typeof sourceValue === 'object' &&
        sourceValue !== null &&
        typeof result[key] === 'object' &&
        result[key] !== null
      ) {
        // 递归合并嵌套对象
        result[key] = deepMerge(result[key], sourceValue, options);
      } else {
        result[key] = sourceValue;
      }
    });

    // 清理目标对象中可能存在的空值
    Object.keys(result).forEach(key => {
      if (shouldRemove(result[key])) {
        delete result[key];
      }
    });

    return result;
  }

  // 原始值，用 source 替换 target
  return source;
}

/**
 * 使用 jsonpath-plus 查询并验证构建结果
 */
export function validateJsonpath(json: any, jsonpath: string, expectedValue?: any): boolean {
  try {
    const result = JSONPath({ path: jsonpath, json });

    if (expectedValue !== undefined) {
      return JSON.stringify(result) === JSON.stringify([expectedValue]);
    }

    return result.length > 0;
  } catch (error) {
    return false;
  }
}

// React Hook 版本

export function useJsonBuilder(configs: Array<{ jsonpath: string; value: any }>): any {
  return useMemo(() => {
    return mergeJsonFromPaths(configs);
  }, [configs]);
}

// 示例组件

interface JsonBuilderProps {
  configs: Array<{ jsonpath: string; value: any }>;
  onJsonChange?: (json: any) => void;
}

export const JsonBuilder: React.FC<JsonBuilderProps> = ({ configs, onJsonChange }) => {
  const json = useJsonBuilder(configs);

  React.useEffect(() => {
    onJsonChange?.(json);
  }, [json, onJsonChange]);

  return (
    <div>
      <h3>生成的 JSON:</h3>
      <pre
        style={{
          backgroundColor: '#f5f5f5',
          padding: '1rem',
          borderRadius: '4px',
          overflow: 'auto',
        }}
      >
        {JSON.stringify(json, null, 2)}
      </pre>

      <h4>验证 JSONPath:</h4>
      <ul>
        {configs.map((config, index) => (
          <li key={index} style={{ margin: '0.5rem 0' }}>
            <code>{config.jsonpath}</code>:
            <span
              style={{
                color: validateJsonpath(json, config.jsonpath, config.value) ? 'green' : 'red',
                marginLeft: '0.5rem',
              }}
            >
              {validateJsonpath(json, config.jsonpath, config.value) ? '✓ 验证通过' : '✗ 验证失败'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const App: React.FC = () => {
  const [configs] = useState([
    { jsonpath: '$.user.name', value: 'John' },
    { jsonpath: '$.user.age', value: 30 },
    { jsonpath: '$.user.address.city', value: 'New York' },
    { jsonpath: '$.items[0].id', value: 1 },
    { jsonpath: '$.items[0].name', value: 'Item 1' },
    { jsonpath: '$.items[1].id', value: 2 },
  ]);

  const handleJsonChange = (json: any) => {
    console.log('生成的 JSON:', json);
  };

  return (
    <div>
      <h1>JSONPath Builder 示例</h1>

      {/* 使用组件 */}
      <JsonBuilder configs={configs} onJsonChange={handleJsonChange} />

      {/* 或者使用函数式调用 */}
      <button
        onClick={() => {
          const json = mergeJsonFromPaths(configs);
          console.log('函数式生成的 JSON:', json);

          // 或者单独构建
          const singleJson = buildJsonFromPath('$.data.users[0].name', 'Alice');
          console.log('单一路径构建:', singleJson);
        }}
      >
        生成 JSON
      </button>
    </div>
  );
};
