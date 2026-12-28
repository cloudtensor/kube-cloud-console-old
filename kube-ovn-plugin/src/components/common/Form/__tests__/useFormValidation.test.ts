import { act, renderHook } from '@testing-library/react';
import { useFormValidation } from '../hooks/useForm';
import type { InputFieldConfig, ValidationRules } from '../types';

describe('useFormValidation', () => {
  const mockValidationRules: ValidationRules = {
    required: (value: any) => ({
      isValid: value !== undefined && value !== null && value !== '',
      message: '此字段不能为空',
    }),
    email: (value: string) => ({
      isValid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      message: '请输入有效的邮箱地址',
    }),
    number: (value: any) => ({
      isValid: !isNaN(Number(value)),
      message: '请输入有效的数字',
    }),
    minLength: (min: number) => (value: any) => ({
      isValid: typeof value === 'string' && value.length >= min,
      message: `最小长度为${min}`,
    }),
    maxLength: (max: number) => (value: any) => ({
      isValid: typeof value === 'string' && value.length <= max,
      message: `最大长度为${max}`,
    }),
    ipv4Cidr: (value: string) => ({
      isValid: /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(value),
      message: '请输入有效的IPv4 CIDR',
    }),
    ipv4: (value: string) => ({
      isValid: /^(\d{1,3}\.){3}\d{1,3}$/.test(value),
      message: '请输入有效的IPv4地址',
    }),
    port: (value: string | number) => ({
      isValid: Number(value) >= 1 && Number(value) <= 65535,
      message: '请输入有效的端口号(1-65535)',
    }),
  };

  const mockFields: InputFieldConfig[] = [
    { id: 'name', label: '名称', required: true },
    { id: 'email', label: '邮箱', validation: mockValidationRules.email },
    { id: 'port', label: '端口', type: 'number', validation: mockValidationRules.port },
  ];

  describe('validateField', () => {
    it('应验证必填字段拒绝空值', () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      const error = result.current.validateField('name', '');
      expect(error).toBe('此字段不能为空');
    });

    it('应验证必填字段拒绝undefined', () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      const error = result.current.validateField('name', undefined);
      expect(error).toBe('此字段不能为空');
    });

    it('应验证必填字段拒绝null', () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      const error = result.current.validateField('name', null as any);
      expect(error).toBe('此字段不能为空');
    });

    it('应接受非空值通过必填验证', () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      const error = result.current.validateField('name', 'test');
      expect(error).toBeNull();
    });

    it('应验证邮箱格式', () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      const validError = result.current.validateField('email', 'test@example.com');
      const invalidError = result.current.validateField('email', 'invalid');
      expect(validError).toBeNull();
      expect(invalidError).toBe('请输入有效的邮箱地址');
    });

    it('应执行自定义验证规则', () => {
      const customFields: InputFieldConfig[] = [
        {
          id: 'custom',
          label: '自定义',
          validation: value => ({
            isValid: value === 'expected',
            message: '必须是expected',
          }),
        },
      ];
      const { result } = renderHook(() => useFormValidation(customFields, mockValidationRules));
      const validError = result.current.validateField('custom', 'expected');
      const invalidError = result.current.validateField('custom', 'other');
      expect(validError).toBeNull();
      expect(invalidError).toBe('必须是expected');
    });

    it('应支持带formValues上下文的验证', () => {
      const contextFields: InputFieldConfig[] = [
        {
          id: 'confirm',
          label: '确认密码',
          validation: (value, { formValues }) => ({
            isValid: value === formValues?.password,
            message: '两次密码不一致',
          }),
        },
      ];
      const { result } = renderHook(() => useFormValidation(contextFields, mockValidationRules));
      const error = result.current.validateField('confirm', '123', { password: '123' });
      expect(error).toBeNull();
    });

    it('应验证多选字段必填拒绝空数组', () => {
      const multiSelectFields: InputFieldConfig[] = [
        { id: 'tags', label: '标签', multiSelect: true, required: true },
      ];
      const { result } = renderHook(() =>
        useFormValidation(multiSelectFields, mockValidationRules)
      );
      const error = result.current.validateField('tags', []);
      expect(error).toBe('此字段不能为空');
    });

    it('应验证多选字段必填拒绝undefined', () => {
      const multiSelectFields: InputFieldConfig[] = [
        { id: 'tags', label: '标签', multiSelect: true, required: true },
      ];
      const { result } = renderHook(() =>
        useFormValidation(multiSelectFields, mockValidationRules)
      );
      const error = result.current.validateField('tags', undefined);
      expect(error).toBe('此字段不能为空');
    });

    it('应接受多选字段非空数组', () => {
      const multiSelectFields: InputFieldConfig[] = [
        { id: 'tags', label: '标签', multiSelect: true, required: true },
      ];
      const { result } = renderHook(() =>
        useFormValidation(multiSelectFields, mockValidationRules)
      );
      const error = result.current.validateField('tags', ['tag1', 'tag2']);
      expect(error).toBeNull();
    });

    it('应跳过多选字段的自定义验证', () => {
      const multiSelectFields: InputFieldConfig[] = [
        {
          id: 'tags',
          label: '标签',
          multiSelect: true,
          validation: () => ({ isValid: false, message: '不应执行' }),
        },
      ];
      const { result } = renderHook(() =>
        useFormValidation(multiSelectFields, mockValidationRules)
      );
      const error = result.current.validateField('tags', ['tag1']);
      expect(error).toBeNull();
    });

    it('应处理无效的字段ID返回null', () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      const error = result.current.validateField('nonexistent', 'value');
      expect(error).toBeNull();
    });

    it('应验证端口范围', () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      const validError = result.current.validateField('port', 8080);
      const invalidError1 = result.current.validateField('port', 0);
      const invalidError2 = result.current.validateField('port', 70000);
      expect(validError).toBeNull();
      expect(invalidError1).toBeTruthy();
      expect(invalidError2).toBeTruthy();
    });

    it('应验证IPv4地址格式', () => {
      const ipv4Fields: InputFieldConfig[] = [
        { id: 'ip', label: 'IP', validation: mockValidationRules.ipv4 },
      ];
      const { result } = renderHook(() => useFormValidation(ipv4Fields, mockValidationRules));
      const validError = result.current.validateField('ip', '192.168.1.1');
      const invalidError = result.current.validateField('ip', '256.1.1.1');
      expect(validError).toBeNull();
      expect(invalidError).toBeTruthy();
    });

    it('应验证IPv4 CIDR格式', () => {
      const cidrFields: InputFieldConfig[] = [
        { id: 'cidr', label: 'CIDR', validation: mockValidationRules.ipv4Cidr },
      ];
      const { result } = renderHook(() => useFormValidation(cidrFields, mockValidationRules));
      const validError = result.current.validateField('cidr', '192.168.1.0/24');
      const invalidError = result.current.validateField('cidr', '192.168.1.0/33');
      expect(validError).toBeNull();
      expect(invalidError).toBeTruthy();
    });
  });

  describe('validateForm', () => {
    it('应验证所有必填字段', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      await act(async () => {
        result.current.validateForm({ name: '', email: 'test@example.com', port: 8080 });
      });
      expect(result.current.isFormValid).toBe(false);
    });

    it('应返回有效的表单验证状态', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      await act(async () => {
        result.current.validateForm({ name: 'test', email: 'test@example.com', port: 8080 });
      });
      expect(result.current.isFormValid).toBe(true);
    });

    it('应返回所有字段的错误信息', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      await act(async () => {
        result.current.validateForm({ name: '', email: 'invalid', port: 0 });
      });
      expect(result.current.errors.name).toBeTruthy();
      expect(result.current.errors.email).toBeTruthy();
      expect(result.current.errors.port).toBeTruthy();
    });

    it('应处理多选字段', async () => {
      const multiSelectFields: InputFieldConfig[] = [
        { id: 'tags', label: '标签', multiSelect: true, required: true },
      ];
      const { result } = renderHook(() =>
        useFormValidation(multiSelectFields, mockValidationRules)
      );
      await act(async () => {
        result.current.validateForm({ tags: [] });
      });
      expect(result.current.isFormValid).toBe(false);
      await act(async () => {
        result.current.validateForm({ tags: ['tag1'] });
      });
      expect(result.current.isFormValid).toBe(true);
    });

    it('应处理undefined字段值', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      await act(async () => {
        result.current.validateForm({ name: undefined, email: 'test@example.com', port: 8080 });
      });
      expect(result.current.isFormValid).toBe(false);
    });
  });

  describe('errors状态管理', () => {
    it('应更新errors状态', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      await act(async () => {
        result.current.setErrors({ name: 'error message' });
      });
      expect(result.current.errors.name).toBe('error message');
    });

    it('应通过validateForm清除字段错误', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      await act(async () => {
        result.current.setErrors({ name: 'error message' });
      });
      expect(result.current.errors.name).toBe('error message');
      await act(async () => {
        result.current.validateForm({ name: 'test', email: 'test@example.com', port: 8080 });
      });
      expect(result.current.errors.name).toBeNull();
    });
  });

  describe('touched状态管理', () => {
    it('应设置字段为已触摸', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      await act(async () => {
        result.current.setTouched({ name: true });
      });
      expect(result.current.touched.name).toBe(true);
    });

    it('应清除字段触摸状态', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      await act(async () => {
        result.current.setTouched({ name: false });
      });
      expect(result.current.touched.name).toBe(false);
    });
  });

  describe('isFormValid状态', () => {
    it('应在验证失败时设置isFormValid为false', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      await act(async () => {
        result.current.validateForm({ name: '', email: '', port: 0 });
      });
      expect(result.current.isFormValid).toBe(false);
    });

    it('应在验证通过时设置isFormValid为true', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      await act(async () => {
        result.current.validateForm({ name: 'test', email: 'test@example.com', port: 8080 });
      });
      expect(result.current.isFormValid).toBe(true);
    });
  });

  describe('hasTouched状态', () => {
    it('应在任意字段被触摸时为true', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      expect(result.current.hasTouched).toBe(false);
      await act(async () => {
        result.current.setTouched({ name: true });
      });
      expect(result.current.hasTouched).toBe(true);
    });

    it('应在所有字段未被触摸时为false', async () => {
      const { result } = renderHook(() => useFormValidation(mockFields, mockValidationRules));
      expect(result.current.hasTouched).toBe(false);
      expect(Object.values(result.current.touched).every(t => !t)).toBe(true);
    });
  });

  describe('onValidationChange回调', () => {
    it('应在验证状态改变时调用回调', async () => {
      let callbackResult: boolean | undefined;
      const mockCallback = (result: boolean) => {
        callbackResult = result;
      };
      const { result } = renderHook(() =>
        useFormValidation(mockFields, mockValidationRules, mockCallback)
      );
      await act(async () => {
        result.current.validateForm({ name: 'test', email: 'test@example.com', port: 8080 });
      });
      expect(callbackResult).toBe(true);
    });

    it('应传递正确的验证状态', async () => {
      let callbackResult: boolean | undefined;
      const mockCallback = (result: boolean) => {
        callbackResult = result;
      };
      const { result } = renderHook(() =>
        useFormValidation(mockFields, mockValidationRules, mockCallback)
      );
      await act(async () => {
        result.current.validateForm({ name: '', email: 'test@example.com', port: 8080 });
      });
      expect(callbackResult).toBe(false);
    });
  });
});
