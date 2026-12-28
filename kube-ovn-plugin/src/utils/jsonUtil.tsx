import { JSONPath } from 'jsonpath-plus';
import { useMemo } from 'react';

export function getJsonPathValue(item: { jsonData: object }, jsonPath: string) {
  // let value: string | undefined;
  try {
    // Extract the value from the json item
    const realPath = jsonPath.startsWith('$') ? jsonPath : '$' + jsonPath;
    const value = JSONPath({ path: realPath, json: item.jsonData });
    return value;
  } catch (err) {
    console.error(`Failed to get value from JSONPath ${jsonPath} on CR item ${item}`);
    return null;
  }
}

export function getJsonPathValueStr(item: { jsonData: object }, jsonPath: string): string {
  const value = getJsonPathValue(item, jsonPath);
  // 如果 value 是 {} 类型，转换成字符串
  // if (typeof value === 'object') {
  //   return JSON.stringify(value);
  // }
  return value?.toString() || '';
}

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
  console.log('buildJsonFromPath result', result);

  return result;
}

/**
 * 解析路径段
 * spec.containers[0].securityContext.privileged
 */
function parsePathSegments(
  path: string
): Array<{ type: 'object' | 'array'; key: string; index: number }> {
  const segments: Array<{ type: 'object' | 'array'; key: string; index: number }> = [];
  const parts = path.split(/\.(?![^\[]*\])/g); // 分割路径，但不分割方括号内的点

  console.log('parsePathSegments parts', parts);

  for (const part of parts) {
    // 处理数组索引，例如 [0], [1]
    const arrayMatch = part.match(/^([a-zA-Z0-9_-]+)?\[(\d+)\]$/);
    if (arrayMatch) {
      console.log('parsePathSegments 001 arrayMatch: ', arrayMatch);
      const key = arrayMatch[1];
      const index = parseInt(arrayMatch[2], 10);

      if (key) {
        segments.push({ type: 'object', key, index: -1 });
      }
      segments.push({ type: 'array', key: '', index });
    }
    // 处理对象属性
    else if (part.match(/^[a-zA-Z_-][a-zA-Z0-9_-]*$/)) {
      console.log('parsePathSegments 002 part: ', part);
      segments.push({ type: 'object', key: part, index: -1 });
    }
    // 处理带引号的属性名，例如 ['prop-name'], ["prop.name"]
    else if (part.match(/^['"][^'"]+['"]$/)) {
      console.log('parsePathSegments 003 part: ', part);
      const key = part.substring(1, part.length - 1);
      segments.push({ type: 'object', key, index: -1 });
    }
    // 匹配[开头，]结尾，非全数字的，作为属性名处理
    else if (part.match(/^\[([^\[\]]+)\]$/)) {
      console.log('parsePathSegments 004 part: ', part);
      const key = part.substring(1, part.length - 1);
      segments.push({ type: 'object', key, index: -1 });
    }
  }

  console.log('parsePathSegments segments', segments);

  return segments;
}

/**
 * 合并多个 JSONPath 和值的组合
 * @param items 包含 jsonpath 和 value 的对象数组
 * @returns 合并后的 JSON 对象
 * mergeJsonFromPaths 
6: Object { jsonpath: "$.metadata.annotations.[ovn.kubernetes.io/logical_switch]", value: "test001" }
 */
export function mergeJsonFromPaths(items: Array<{ jsonpath: string; value: any }>): any {
  let result = {};

  console.log('mergeJsonFromPaths', items);

  for (const item of items) {
    const partialJson = buildJsonFromPath(item.jsonpath, item.value);
    result = deepMerge(result, partialJson);
    console.log('mergeJsonFromPaths result', result);
  }

  return result;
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
