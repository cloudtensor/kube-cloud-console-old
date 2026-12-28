import { renderHook } from '@testing-library/react';
import { useJsonAssembly } from '../hooks/useForm';
import type { InputFieldConfig, JsonPostProcessor } from '../types';

describe('useJsonAssembly', () => {
  const mockFields: InputFieldConfig[] = [
    { id: 'name', label: '名称', type: 'text' },
    { id: 'age', label: '年龄', type: 'number' },
    { id: 'enabled', label: '启用', type: 'boolean' },
  ];

  describe('基本类型转换', () => {
    it('应正确转换文本字段为字符串', () => {
      const formValues = { name: 'John Doe', age: 30, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.name).toBe('John Doe');
    });

    it('应正确转换数字字段为数字类型', () => {
      const formValues = { name: 'John', age: 30, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(typeof resultObj.age).toBe('number');
      expect(resultObj.age).toBe(30);
    });

    it('应将空字符串转换为null', () => {
      const formValues = { name: '', age: 0, enabled: false };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.name).toBeUndefined();
    });

    it('应将undefined转换为null', () => {
      const formValues = { name: undefined as any, age: 30, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.name).toBeUndefined();
    });

    it('应正确处理布尔值', () => {
      const formValues = { name: 'John', age: 30, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.enabled).toBe(true);
    });

    it('应处理字符串数字输入', () => {
      const formValues = { name: 'John', age: '30' as any, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(typeof resultObj.age).toBe('number');
    });

    it('应将NaN转换为null', () => {
      const formValues = { name: 'John', age: NaN as any, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.age).toBeNull();
    });
  });

  describe('withValues占位符替换', () => {
    it('应替换$thisValue占位符', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'name',
          label: '名称',
          withValues: { 'metadata.name': '$thisValue' },
        },
      ];
      const formValues = { name: 'test-app' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.metadata.name).toBe('test-app');
    });

    it('应替换值中的{{fieldId}}占位符', () => {
      const fields: InputFieldConfig[] = [
        { id: 'namespace', label: '命名空间' },
        {
          id: 'name',
          label: '名称',
          withValues: { 'metadata.name': '{{namespace}}-app' },
        },
      ];
      const formValues = { namespace: 'production', name: 'test' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.metadata.name).toBe('production-app');
    });

    it('应替换键中的{{fieldId}}占位符', () => {
      const fields: InputFieldConfig[] = [
        { id: 'env', label: '环境' },
        {
          id: 'config',
          label: '配置',
          withValues: { 'labels.{{env}}': 'value' },
        },
      ];
      const formValues = { env: 'dev', config: 'test' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(Object.keys(resultObj.labels)[0]).toBe('dev');
    });

    it('应处理多个占位符', () => {
      const fields: InputFieldConfig[] = [
        { id: 'prefix', label: '前缀' },
        { id: 'suffix', label: '后缀' },
        {
          id: 'name',
          label: '名称',
          withValues: { 'metadata.name': '{{prefix}}-{{suffix}}' },
        },
      ];
      const formValues = { prefix: 'my', suffix: 'app', name: 'test' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.metadata.name).toBe('my-app');
    });

    it('应处理混合$thisValue和{{fieldId}}', () => {
      const fields: InputFieldConfig[] = [
        { id: 'version', label: '版本' },
        {
          id: 'image',
          label: '镜像',
          withValues: { 'spec.image': '$thisValue:{{version}}' },
        },
      ];
      const formValues = { version: 'v1.0', image: 'nginx' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.spec.image).toBe('$thisValue:v1.0');
    });

    it('应删除未赋值字段的withValues键', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'name',
          label: '名称',
          withValues: { 'metadata.name': '$thisValue' },
        },
      ];
      const formValues = { name: '' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect('metadata' in resultObj).toBe(false);
    });
  });

  describe('嵌套JSON路径', () => {
    it('应正确处理简单嵌套路径', () => {
      const fields: InputFieldConfig[] = [
        { id: 'metadata.name', label: '名称' },
        { id: 'metadata.namespace', label: '命名空间' },
      ];
      const formValues = { 'metadata.name': 'test', 'metadata.namespace': 'default' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.metadata.name).toBe('test');
    });

    it('应正确处理深度嵌套路径', () => {
      const fields: InputFieldConfig[] = [
        { id: 'spec.containers[0].image', label: '镜像' },
        { id: 'spec.containers[0].name', label: '容器名' },
      ];
      const formValues = {
        'spec.containers[0].image': 'nginx:latest',
        'spec.containers[0].name': 'nginx',
      };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.spec.containers[0].image).toBe('nginx:latest');
    });

    it('应跳过包含IGNORED_VALUE的路径', () => {
      const fields: InputFieldConfig[] = [
        { id: 'field', label: '字段' },
        { id: '[IGNORED]', label: '忽略' },
      ];
      const formValues = { field: 'value', '[IGNORED]': 'ignored' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect('[IGNORED]' in resultObj).toBe(false);
    });
  });

  describe('多选字段处理', () => {
    it('应以数组格式输出多选值', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'tags',
          label: '标签',
          multiSelect: true,
          multiValueFormat: 'array',
        },
      ];
      const formValues = { tags: ['tag1', 'tag2', 'tag3'] };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(Array.isArray(resultObj.tags)).toBe(true);
    });

    it('应以对象格式输出多选值', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'labels',
          label: '标签',
          multiSelect: true,
          multiValueFormat: 'object',
        },
      ];
      const formValues = { labels: ['tag1', 'tag2', 'tag3'] };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(typeof resultObj.labels).toBe('object');
    });

    it('应处理键值对对象格式', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'env',
          label: '环境变量',
          multiSelect: true,
          multiValueFormat: 'object',
          valueType: 'keyValueObject',
          keyValueObjectConfig: { keyValueSeparator: '=' },
        },
      ];
      const formValues = { env: ['KEY1=value1', 'KEY2=value2'] };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.env.KEY1).toBe('value1');
    });

    it('应处理自定义分隔符的键值对', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'env',
          label: '环境变量',
          multiSelect: true,
          multiValueFormat: 'object',
          valueType: 'keyValueObject',
          keyValueObjectConfig: { keyValueSeparator: ':' },
        },
      ];
      const formValues = { env: ['KEY1:value1', 'KEY2:value2'] };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.env.KEY1).toBe('value1');
    });

    it('应处理无分隔符的键值对', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'labels',
          label: '标签',
          multiSelect: true,
          multiValueFormat: 'object',
          valueType: 'keyValueObject',
          keyValueObjectConfig: { keyValueSeparator: '=' },
        },
      ];
      const formValues = { labels: ['label1', 'label2'] };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.labels.label1).toBe('label1');
    });

    it('应处理空多选数组', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'tags',
          label: '标签',
          multiSelect: true,
          multiValueFormat: 'array',
        },
      ];
      const formValues = { tags: [] };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.tags).toBeUndefined();
    });

    it('应处理多选字段的withValues', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'ports',
          label: '端口',
          multiSelect: true,
          multiValueFormat: 'array',
          withValues: { 'spec.ports': '$thisValue' },
        },
      ];
      const formValues = { ports: ['80', '443'] };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(Array.isArray(resultObj.spec.ports)).toBe(true);
      expect(resultObj.spec.ports[0]).toBe('80');
    });
  });

  describe('单字段键值对象', () => {
    it('应转换单字段为键值对对象', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'label',
          label: '标签',
          valueType: 'keyValueObject',
          keyValueObjectConfig: { keyValueSeparator: '=' },
        },
      ];
      const formValues = { label: 'key=value' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.label.key).toBe('value');
    });

    it('应使用自定义jsonPath', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'input',
          label: '输入',
          valueType: 'keyValueObject',
          keyValueObjectConfig: { keyValueSeparator: '=', jsonPath: 'metadata.labels' },
        },
      ];
      const formValues = { input: 'app=test' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.metadata.labels.app).toBe('test');
    });

    it('应处理无值的键值对', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'label',
          label: '标签',
          valueType: 'keyValueObject',
          keyValueObjectConfig: { keyValueSeparator: '=' },
        },
      ];
      const formValues = { label: 'key' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.label.key).toBe('');
    });

    it('应处理键值对象的withValues', () => {
      const fields: InputFieldConfig[] = [
        {
          id: 'label',
          label: '标签',
          valueType: 'keyValueObject',
          keyValueObjectConfig: { keyValueSeparator: '=' },
          withValues: { 'metadata.name': '$thisValue' },
        },
      ];
      const formValues = { label: 'key=value' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.metadata).toBeUndefined();
    });
  });

  describe('postProcessor', () => {
    it('应在JSON组装后执行后处理函数', () => {
      const postProcessor: JsonPostProcessor = data => {
        data.processed = true;
        return data;
      };
      const formValues = { name: 'test', age: 30, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues, postProcessor));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.processed).toBe(true);
    });

    it('应修改后处理后的数据', () => {
      const postProcessor: JsonPostProcessor = data => {
        data.name = data.name.toUpperCase();
        return data;
      };
      const formValues = { name: 'test', age: 30, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues, postProcessor));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.name).toBe('TEST');
    });

    it('应删除后处理函数中的数据', () => {
      const postProcessor: JsonPostProcessor = data => {
        delete data.age;
        return data;
      };
      const formValues = { name: 'test', age: 30, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues, postProcessor));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect('age' in resultObj).toBe(false);
    });

    it('应无postProcessor时返回原始数据', () => {
      const formValues = { name: 'test', age: 30, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(resultObj.name).toBe('test');
    });
  });

  describe('空值处理', () => {
    it('应跳过所有值为null的字段', () => {
      const formValues = { name: '', age: '', enabled: '' };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect(Object.keys(resultObj).length).toBe(0);
    });

    it('应跳过空数组的字段路径', () => {
      const fields: InputFieldConfig[] = [{ id: 'spec.containers[0].name', label: '容器名' }];
      const formValues = { 'spec.containers[0].name': '' };
      const { result } = renderHook(() => useJsonAssembly(fields, formValues));
      const jsonStr = result.current.assembleJsonData();
      const resultObj = JSON.parse(jsonStr);
      expect('spec' in resultObj).toBe(false);
    });
  });

  describe('JSON格式化', () => {
    it('应返回格式化的JSON字符串', () => {
      const formValues = { name: 'test', age: 30, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues));
      const jsonStr = result.current.assembleJsonData();
      expect(jsonStr.includes('\n')).toBe(true);
    });

    it('应使用2空格缩进', () => {
      const formValues = { name: 'test', age: 30, enabled: true };
      const { result } = renderHook(() => useJsonAssembly(mockFields, formValues));
      const jsonStr = result.current.assembleJsonData();
      expect(jsonStr.includes('  ')).toBe(true);
    });
  });
});
